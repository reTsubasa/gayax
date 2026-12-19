#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDir = path.dirname(scriptPath);
const repoRoot = path.resolve(scriptDir, '..', '..');
const outputDir = path.join(
  repoRoot,
  'gayax-web',
  'output',
  'reverse-e116-world-runtime',
);
const serverRoot =
  process.env.GAYAX_E116_SERVER_ROOT ||
  path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const writeMode = process.argv.includes('--write');
const unknownArgs = process.argv.slice(2).filter((arg) => arg !== '--write');

if (unknownArgs.length > 0) {
  throw new Error(`Unsupported arguments: ${unknownArgs.join(' ')}`);
}

const GENERATED_FOR_DATE = '2026-12-18';
const GATE_AS_OF = '2026-12-18T16:27:11+08:00';
const OUTPUT_FILES = [
  'runtime-gates.json',
  'portal-zone-contract.json',
  'local-history-runtime-evidence.json',
  'dynamic-type4-water-contract.json',
  'acceptance-catalog.json',
  'evidence.json',
  'manifest.json',
];

const checks = [];
const moduleChecks = {
  inputs: [],
  gates: [],
  portal: [],
  reconnect: [],
  history: [],
  dynamic: [],
  water: [],
  catalog: [],
};

function check(group, id, condition, detail) {
  const record = {
    id,
    group,
    passed: Boolean(condition),
    detail: String(detail),
  };
  checks.push(record);
  moduleChecks[group].push(record);
}

function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function normalizeNumber(value) {
  return Object.is(value, -0) ? 0 : value;
}

function sortedObjectFromMap(map, numericKeys = false) {
  const entries = [...map.entries()].sort((left, right) => {
    if (numericKeys) return Number(left[0]) - Number(right[0]);
    return String(left[0]).localeCompare(String(right[0]));
  });
  return Object.fromEntries(entries);
}

function countBy(items, selector) {
  const counts = new Map();
  for (const item of items) {
    const key = selector(item);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

function sortedNumericObjectFromMap(map) {
  return Object.fromEntries(
    [...map.entries()]
      .sort((left, right) => Number(left[0]) - Number(right[0]))
      .map(([key, value]) => [String(key), value]),
  );
}

function roundHalfEven(value) {
  const floor = Math.floor(value);
  const fraction = value - floor;
  if (fraction > 0.5) return floor + 1;
  if (fraction < 0.5) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}

function sameArray(left, right) {
  return (
    Array.isArray(left) &&
    Array.isArray(right) &&
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

function sameSet(left, right) {
  if (left.size !== right.size) return false;
  for (const value of left) {
    if (!right.has(value)) return false;
  }
  return true;
}

function pinFromBuffer(logicalPath, buffer) {
  return {
    logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function readPinnedFile({
  group,
  id,
  logicalPath,
  actualPath,
  expected = null,
}) {
  const buffer = fs.readFileSync(actualPath);
  const pin = pinFromBuffer(logicalPath, buffer);
  const matchesExpected =
    expected === null ||
    (pin.bytes === expected.bytes && pin.sha256 === expected.sha256);
  check(
    group,
    id,
    matchesExpected,
    `${logicalPath} bytes=${pin.bytes} sha256=${pin.sha256}`,
  );
  return { buffer, pin };
}

function readRepoJson(logicalPath, group = 'inputs', id = null) {
  const { buffer, pin } = readPinnedFile({
    group,
    id: id || `input.pin.${path.basename(logicalPath)}`,
    logicalPath,
    actualPath: path.join(repoRoot, logicalPath),
  });
  return { value: JSON.parse(buffer.toString('utf8')), pin };
}

const PRIMARY_PINS = {
  zoningPoints: {
    logicalPath: 'gayax-web/imports/gayax-zoning-points.json',
    bytes: 236956,
    sha256:
      '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
  },
  objects: {
    logicalPath: 'gayax-web/imports/gayax-objects.json',
    bytes: 15076639,
    sha256:
      '1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca',
  },
  content: {
    logicalPath: 'gayax-web/imports/gayax-content.json',
    bytes: 31018491,
    sha256:
      'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  environment: {
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    bytes: 61480786,
    sha256:
      'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  },
  waterAssets: {
    logicalPath: 'gayax-web/imports/gayax-water-assets.json',
    bytes: 521273,
    sha256:
      '06778b75bac027b3abc39881716bd01bbb8bbadc9ffef8c3732f8998f6b787f6',
  },
  clientMap: {
    logicalPath: 'gayax-web/imports/gayax-client-map.json',
    bytes: 251819,
    sha256:
      'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
  },
  patrolNodes: {
    logicalPath: 'gayax-web/imports/gayax-patrol-nodes.json',
    bytes: 340605,
    sha256:
      '5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc',
  },
  tobjects: {
    logicalPath: 'gayax-web/imports/gayax-tobjects.json',
    bytes: 4380850,
    sha256:
      'f7b6f3cd0d019fc69ddae9dce384cf9c586544f148bc77084286361a06f5560a',
  },
  specialsTable: {
    logicalPath:
      'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
    bytes: 2706,
    sha256:
      'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236',
  },
};

const REFERENCE_PINS = {
  e89Portal: {
    logicalPath:
      'gayax-web/output/reverse-e89-portal-transaction/evidence.json',
    bytes: 105864,
    sha256:
      '8f8aeb07004363cc113118e74566ff06905c3d2d3a77f3936e3b3d50737b607c',
  },
  e94PatrolWater: {
    logicalPath:
      'gayax-web/output/reverse-e94-dynamic-scene-doors/patrol-water-census.json',
    bytes: 81762,
    sha256:
      '58736e59247157b329569a5043c87adf5f1f09621a68e3ec0177ad91ecfdcaa1',
  },
  e94Linkmob: {
    logicalPath:
      'gayax-web/output/reverse-e94-dynamic-scene-doors/linkmob-census.json',
    bytes: 46808,
    sha256:
      'fd85e567e1d1359f1c51f4bf18e7e3a4b4c7fc714f4b012a7d74e4031c099cf2',
  },
  e97ActiveZone: {
    logicalPath:
      'gayax-web/output/reverse-e97-active-zone-recovery/evidence.json',
    bytes: 166638,
    sha256:
      '653a73f1aacd499f52b48f02876932a79df88e0e745135f13bd0bb5f694b6bf3',
  },
  e103Water: {
    logicalPath:
      'gayax-web/output/reverse-e103-zone599-water/tinfo-water-contract.json',
    bytes: 31944,
    sha256:
      '9e9baecc6680723b94bd37f6c5fec7f0362bbce170d61727e864fd585e6908d1',
  },
  e110Ring: {
    logicalPath:
      'gayax-web/output/reverse-e110-zone-reconnect/ring-contract.json',
    bytes: 45933,
    sha256:
      '99c7ed6a3d05e09cf388d4d8ff678f1206014eb8354c4c485e7e042b1aae5dcd',
  },
  e110Tinfo: {
    logicalPath:
      'gayax-web/output/reverse-e110-zone-reconnect/tinfo-contract.json',
    bytes: 23660,
    sha256:
      '3bd0e5bdf97ffbe643d7e430ba226c1ce87e07c4eb338e84e3827b4fa22cc174',
  },
  e110Handler: {
    logicalPath:
      'gayax-web/output/reverse-e110-zone-reconnect/handler-effects-contract.json',
    bytes: 27431,
    sha256:
      'bea4fee1f7589829e94f0c2e66ae7e80bb51a8e32d507623eb67ebfee91e63f8',
  },
  e112DoorLinkmob: {
    logicalPath:
      'gayax-web/output/reverse-e112-camera-door-linkmob/door-linkmob-data-contract.json',
    bytes: 55488,
    sha256:
      'f0342eddc6798b2c26261c48152853bcc05e237e31abb31a630a724c4630d7fa',
  },
};

const BINARY_PINS = {
  zoned: {
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    actualPath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3380823,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  gamed: {
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    actualPath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'gamed'),
    bytes: 1425108,
    sha256:
      'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  accountd: {
    logicalPath: 'server/home/game/newworld/zoned/accountd',
    actualPath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'accountd'),
    bytes: 895056,
    sha256:
      'f890f2884c4395e1d498c1b568cae556bb23432e97347e650411634c348a914e',
  },
  mux: {
    logicalPath: 'server/home/game/newworld/mux/mux',
    actualPath: path.join(serverRoot, 'game', 'newworld', 'mux', 'mux'),
    bytes: 523543,
    sha256:
      'e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66',
  },
  extTinfo: {
    logicalPath: 'server/home/game/newworld/zoned/ext_tinfo',
    actualPath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'ext_tinfo'),
    bytes: 81354,
    sha256:
      '666958afb0883b7f66ab7a2eb061d8da086f74e13601c37ebfcf7955e0d8d2df',
  },
  client: {
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    actualPath: path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'gayax.bin',
    ),
    bytes: 4337664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
};

const primaryPins = {};
const raw = {};
for (const [name, expected] of Object.entries(PRIMARY_PINS)) {
  const { buffer, pin } = readPinnedFile({
    group: 'inputs',
    id: `input.pin.${name}`,
    logicalPath: expected.logicalPath,
    actualPath: path.join(repoRoot, expected.logicalPath),
    expected,
  });
  primaryPins[name] = pin;
  raw[name] = name === 'specialsTable'
    ? buffer.toString('utf8')
    : JSON.parse(buffer.toString('utf8'));
}

const referencePins = {};
const references = {};
for (const [name, expected] of Object.entries(REFERENCE_PINS)) {
  const { buffer, pin } = readPinnedFile({
    group: 'inputs',
    id: `reference.pin.${name}`,
    logicalPath: expected.logicalPath,
    actualPath: path.join(repoRoot, expected.logicalPath),
    expected,
  });
  referencePins[name] = pin;
  references[name] = JSON.parse(buffer.toString('utf8'));
}

const binaryPins = {};
for (const [name, expected] of Object.entries(BINARY_PINS)) {
  const { pin } = readPinnedFile({
    group: 'inputs',
    id: `binary.pin.${name}`,
    logicalPath: expected.logicalPath,
    actualPath: expected.actualPath,
    expected,
  });
  binaryPins[name] = pin;
}

const {
  zoningPoints,
  objects: objectArchive,
  content: contentArchive,
  environment: environmentArchive,
  waterAssets: waterAssetManifest,
  clientMap: clientMapArchive,
  patrolNodes: patrolArchive,
} = raw;
const specialsText = raw.specialsTable;

const {
  e89Portal: e89,
  e94PatrolWater: e94PatrolWater,
  e94Linkmob: e94Linkmob,
  e97ActiveZone: e97,
  e103Water: e103,
  e110Ring: e110Ring,
  e110Tinfo: e110Tinfo,
  e110Handler: e110Handler,
  e112DoorLinkmob: e112,
} = references;

const zoneDataById = new Map(
  contentArchive.zoneData.map((zone) => [Number(zone.zoneId), zone]),
);
const expectedServerZoneIds = [...zoneDataById.keys()].sort(
  (left, right) => left - right,
);

function serverLogicalPath(fileName) {
  return `server/home/game/newworld/zoned/${fileName}`;
}

function readServerFile(fileName) {
  return readPinnedFile({
    group: 'inputs',
    id: `server-pin.${fileName}`,
    logicalPath: serverLogicalPath(fileName),
    actualPath: path.join(serverRoot, 'game', 'newworld', 'zoned', fileName),
  });
}

async function main() {
  if (!fs.existsSync(serverRoot) || !fs.existsSync(path.join(serverRoot, 'game'))) {
    throw new Error(`Server root not found: ${serverRoot}`);
  }

  // Portal and active-zone graph, recomputed from the archived ZoningPoint rows.
  const activeZoneIds = [...zoningPoints.activeZoneScope.ids]
    .map(Number)
    .sort((left, right) => left - right);
  const activeZoneSet = new Set(activeZoneIds);
  const activeDirectedRows = zoningPoints.records.filter(
    (row) => activeZoneSet.has(row.ZoneID) && activeZoneSet.has(row.ToZoneID),
  );
  const activeEdges = activeDirectedRows.map((row) => ({
    zpid: row.ZPID,
    fromZoneId: row.ZoneID,
    toZoneId: row.ToZoneID,
    priority: row.Priority,
    delta: { dx: row.dx, dy: row.dy, dz: row.dz, dh: row.dh },
    triggerBox: {
      min: { x: row.x_min, y: row.y_min, z: row.z_min },
      max: { x: row.x_max, y: row.y_max, z: row.z_max },
    },
  }));
  const undirectedKeys = new Set(
    activeEdges.map((edge) =>
      [Math.min(edge.fromZoneId, edge.toZoneId), Math.max(edge.fromZoneId, edge.toZoneId)].join('->'),
    ),
  );
  const degreeByZone = new Map(activeZoneIds.map((zoneId) => [zoneId, 0]));
  for (const edge of activeEdges) {
    degreeByZone.set(edge.fromZoneId, (degreeByZone.get(edge.fromZoneId) || 0) + 1);
    degreeByZone.set(edge.toZoneId, (degreeByZone.get(edge.toZoneId) || 0) + 1);
  }
  const isolatedZones = activeZoneIds.filter(
    (zoneId) => (degreeByZone.get(zoneId) || 0) === 0,
  );

  function makePortalEdge(zpid) {
    const row = zoningPoints.records.find((candidate) => candidate.ZPID === zpid);
    if (!row) throw new Error(`Missing ZPID ${zpid}`);
    const center = {
      x: (row.x_min + row.x_max) / 2,
      y: (row.y_min + row.y_max) / 2,
      z: (row.z_min + row.z_max) / 2,
    };
    const landing = {
      x: normalizeNumber(center.x + row.dx),
      y: normalizeNumber(center.y + row.dy),
      z: normalizeNumber(center.z + row.dz),
      h: normalizeNumber(center.h ?? 0) + row.dh,
    };
    return {
      zpid: row.ZPID,
      fromZoneId: row.ZoneID,
      toZoneId: row.ToZoneID,
      priority: row.Priority,
      ticket: {
        itemId: row.need_itemid,
        itemType: row.need_itemtype,
        label: row.needItemTypeLabel,
      },
      triggerBox: {
        min: { x: row.x_min, y: row.y_min, z: row.z_min },
        max: { x: row.x_max, y: row.y_max, z: row.z_max },
      },
      delta: { dx: row.dx, dy: row.dy, dz: row.dz, dh: row.dh },
      center,
      landing,
      sourcePhysicalIndex: row.sourcePhysicalIndex,
      sourceOffset: row.sourceOffset,
      sourceRecordSha256: row.sourceRecordSha256,
    };
  }

  const edge112 = makePortalEdge(112);
  const edge111 = makePortalEdge(111);
  const bounds599 = zoneDataById.get(599).bounds;
  const bounds199 = zoneDataById.get(199).bounds;
  const bounds410 = zoneDataById.get(410).bounds;
  const bounds499 = zoneDataById.get(499).bounds;

  function boundsContains(bounds, point) {
    return (
      point.x >= bounds.minX &&
      point.x <= bounds.maxX &&
      point.y >= bounds.minY &&
      point.y <= bounds.maxY
    );
  }

  const legacy499Rows = zoningPoints.records
    .filter(
      (row) =>
        (row.ZoneID === 499 || row.ToZoneID === 499) &&
        [199, 299, 399].includes(
          row.ZoneID === 499 ? row.ToZoneID : row.ZoneID,
        ),
    )
    .map((row) => ({
      zpid: row.ZPID,
      fromZoneId: row.ZoneID,
      toZoneId: row.ToZoneID,
      includedInActiveDirectedGraph:
        activeZoneSet.has(row.ZoneID) && activeZoneSet.has(row.ToZoneID),
      delta: { dx: row.dx, dy: row.dy, dz: row.dz, dh: row.dh },
    }))
    .sort((left, right) => left.zpid - right.zpid);
  const legacy410Rows = zoningPoints.records
    .filter(
      (row) =>
        row.ZoneID === 410 ||
        row.ToZoneID === 410,
    )
    .map((row) => ({
      zpid: row.ZPID,
      fromZoneId: row.ZoneID,
      toZoneId: row.ToZoneID,
      includedInActiveDirectedGraph:
        activeZoneSet.has(row.ZoneID) && activeZoneSet.has(row.ToZoneID),
      inactiveEndpoint:
        activeZoneSet.has(row.ZoneID) && activeZoneSet.has(row.ToZoneID)
          ? null
          : activeZoneSet.has(row.ZoneID)
            ? row.ToZoneID
            : row.ZoneID,
    }))
    .sort((left, right) => left.zpid - right.zpid);

  check('portal', 'portal.active-graph-17-34-17', activeZoneIds.length === 17 && activeEdges.length === 34 && undirectedKeys.size === 17, {
    zones: activeZoneIds.length,
    directedEdges: activeEdges.length,
    undirectedEdges: undirectedKeys.size,
  });
  check('portal', 'portal.zone-410-isolated', sameArray(isolatedZones, [410]), isolatedZones);
  check('portal', 'portal.zpid112-row-shape', edge112.fromZoneId === 199 && edge112.toZoneId === 599 && edge112.priority === 1 && edge112.ticket.itemId === 2031 && edge112.ticket.itemType === 2 && edge112.triggerBox.min.x === -3447.39990234375 && edge112.triggerBox.max.y === 41637 && edge112.delta.dx === -9460.599609375 && edge112.delta.dy === -40780.80078125 && edge112.delta.dz === 48.400001525878906 && edge112.delta.dh === 0, {
    zpid: edge112.zpid,
    from: edge112.fromZoneId,
    to: edge112.toZoneId,
    ticket: edge112.ticket,
    delta: edge112.delta,
  });
  check('portal', 'portal.zpid112-landing-in-599', boundsContains(bounds599, edge112.landing), edge112.landing);
  check('portal', 'portal.zpid111-row-shape', edge111.fromZoneId === 599 && edge111.toZoneId === 199 && edge111.priority === 1 && edge111.ticket.itemId === 2030 && edge111.ticket.itemType === 2 && edge111.triggerBox.min.x === -12845.5 && edge111.triggerBox.max.y === 745.5999755859375 && edge111.delta.dx === 9355.099609375 && edge111.delta.dy === 40680.19921875 && edge111.delta.dz === 65 && edge111.delta.dh === 0, {
    zpid: edge111.zpid,
    from: edge111.fromZoneId,
    to: edge111.toZoneId,
    ticket: edge111.ticket,
    delta: edge111.delta,
  });
  check('portal', 'portal.zpid111-landing-in-199', boundsContains(bounds199, edge111.landing), edge111.landing);
  check('portal', 'portal.combined-410-inside-499', bounds410.minX >= bounds499.minX && bounds410.maxX <= bounds499.maxX && bounds410.minY >= bounds499.minY && bounds410.maxY <= bounds499.maxY, {
    parent: bounds499,
    child: bounds410,
  });
  check('portal', 'portal.legacy-499-six-direct-active-rows', legacy499Rows.length === 6 && legacy499Rows.every((row) => row.includedInActiveDirectedGraph), legacy499Rows.map((row) => row.zpid));
  check('portal', 'portal.legacy-410-six-isolated-rows', legacy410Rows.length === 6 && legacy410Rows.every((row) => !row.includedInActiveDirectedGraph), legacy410Rows);
  check('portal', 'portal.e89-combined-rule-and-ticket-contract-pin', e89.combinedZones.rule.includes('0x59') && e89.tickets.edges.length === 2 && e89.tickets.edges.find((edge) => edge.zpid === 112).needItemType === 2 && e89.tickets.edges.find((edge) => edge.zpid === 111).needItemType === 2 && e89.transaction.fallback.zThreshold === -500 && sameArray(e89.transaction.fallback.whitelist, [121, 122, 131, 221, 222, 321, 322]), {
    rule: e89.combinedZones.rule,
    fallbackZ: e89.transaction.fallback.zThreshold,
    whitelist: e89.transaction.fallback.whitelist,
  });
  check('portal', 'portal.e89-handoff-frame-lengths', e89.handoff.frames.connectToZone.frameBytesWithoutRoute === 44 && e89.handoff.frames.connectToZone.payloadBytes === 36 && e89.handoff.frames.enterZone.frameBytesWithoutRoute === 76 && e89.handoff.frames.enterZone.payloadBytes === 68 && e89.handoff.frames.upEnterZone.frameBytesWithoutRoute === 92 && e89.handoff.frames.upEnterZone.payloadBytes === 84, {
    '0x005f': e89.handoff.frames.connectToZone,
    '0x0004': e89.handoff.frames.enterZone,
    '0xa003': e89.handoff.frames.upEnterZone,
  });

  const portalOutputCore = {
    schema: 'gayax-e116-portal-zone-contract-v1',
    evidenceId: 'E116',
    runtimeClaim: false,
    sourcePins: {
      zoningPoints: primaryPins.zoningPoints,
      content: primaryPins.content,
      e89Portal: referencePins.e89Portal,
    },
    activeZoneGraph: {
      activeZoneIds,
      directedEdgeCount: activeEdges.length,
      undirectedEdgeCount: undirectedKeys.size,
      degreeByZone: sortedNumericObjectFromMap(degreeByZone),
      isolatedZones,
      edges: activeEdges.sort((left, right) => left.zpid - right.zpid),
    },
    portalEdges: { zpid112: edge112, zpid111: edge111 },
    combinedZones: {
      rule: e89.combinedZones.rule,
      splitRule: e89.combinedZones.splitRule,
      parent499Bounds: bounds499,
      child410Bounds: bounds410,
      childInsideParent: true,
      legacy499Rows,
      legacy410Rows,
      safepointZThreshold: e89.transaction.fallback.zThreshold,
      safepointWhitelist: e89.transaction.fallback.whitelist,
      special499NationSafepoints: e89.combinedZones.special499.nationCode,
    },
    ticketTransactionContract: {
      needItemType2Consumes: true,
      otherItemTypesCheckOnly: true,
      quantityOneClearsSlot: true,
      quantityNotOneDecrementsU16: true,
      dirtyFlag: 'player+0xf3b8 |= 0x20 plus pulse via request_save_player_item (deferred, not synchronous commit)',
      validationFailureMutatesInventory: false,
      postConsumptionRefundPath: false,
      serverTimerCooldown: false,
      translocateInFlightLock: 'player+0xbd4',
      inactiveAabbHit: 'keeps need fields but leaves destination unchanged',
      provenance: referencePins.e89Portal,
    },
    handoffFrames: {
      connectToZone005f: {
        declaredLengthHex: '0x0028',
        payloadBytes: 36,
        frameBytesWithoutRoute: 44,
        queuedRecordBytes: 48,
        targetOpcodes: ['0x8001', '0x8066'],
        hostAndPort: '32-byte host at payload+0x02 plus u16 port at payload+0x22',
      },
      enterZone0004: {
        declaredLengthHex: '0x0048',
        payloadBytes: 68,
        frameBytesWithoutRoute: 76,
        queuedRecordBytes: 80,
        resultCodeOffsets: {
          payload: '0x28',
          wire: '0x30',
          queuedRecord: '0x34',
        },
        failureCodes: e89.handoff.observedFailureCodes,
      },
      upEnterZoneA003: {
        declaredLengthHex: '0x0058',
        payloadBytes: 84,
        frameBytesWithoutRoute: 92,
        queuedRecordBytes: 96,
      },
      onlineTimingObserved: false,
      provenance: referencePins.e89Portal,
    },
    residuals: [
      'zoneActive byte-table production/refresh order remains unclosed.',
      'online timeout, retry, disconnect compensation and final SQL writeback are unobserved.',
      'perform_localspawn top-level state gates and live zone handoff were not replayed.',
    ],
  };

  // Reconnect / active-zone contract, including E110 corrections to E97.
  check('reconnect', 'reconnect.e97-pinned-summary', e97.summary.total === 629 && e97.summary.failed === 0, e97.summary);
  check('reconnect', 'reconnect.e97-timing-and-pulses', e97.zonedActiveLifecycle.heartbeat.periodMs === 100 && e97.zonedActiveLifecycle.heartbeat.statePeriodPulses === 10 && e97.zonedActiveLifecycle.heartbeat.tickPeriodPulses === 60 && e97.zonedActiveLifecycle.reconnect.pulseGateModulo === 50 && e97.zonedActiveLifecycle.reconnect.selectTimeoutUsec === 100000 && e97.zonedActiveLifecycle.tickTimeoutsSeconds['1'] === 19 && e97.zonedActiveLifecycle.tickTimeoutsSeconds['3'] === 29 && e97.zonedActiveLifecycle.tickTimeoutsSeconds['4'] === 59, {
    periodMs: e97.zonedActiveLifecycle.heartbeat.periodMs,
    pulseGate: e97.zonedActiveLifecycle.reconnect.pulseGateModulo,
    tickTimeoutsSeconds: e97.zonedActiveLifecycle.tickTimeoutsSeconds,
  });
  check('reconnect', 'reconnect.e97-rent-and-save-order', sameArray(e97.zonedActiveLifecycle.rent.blockedStates, [4, 5, 6]) && e97.zonedActiveLifecycle.rent.stealthMask === '0x200' && e97.zonedActiveLifecycle.save.disconnectOrder[0].includes('0xa004') && e97.zonedActiveLifecycle.save.disconnectOrder.indexOf('ready_save_player(spawn,1)') < e97.zonedActiveLifecycle.save.disconnectOrder.indexOf('disconnect_release_player'), e97.zonedActiveLifecycle.save.disconnectOrder);
  check('reconnect', 'reconnect.e97-gamed-and-mux', e97.gamedZoneStatus.table.entries === 600 && e97.gamedZoneStatus.table.entryBytes === 1388 && e97.gamedZoneStatus.packing.outputBytes === 300 && e97.gamedZoneStatus.packing.opcode === 40962 && e97.muxRouting.mainLoop.selectTimeoutSeconds === 5 && e97.muxRouting.mainLoop.flushOnTimeout === true && e97.muxRouting.routingMatrix.routeZeroA002.recipients.includes(0) && e97.muxRouting.routingMatrix.positiveMissing.invalidTagSynthesis === '0x8028', {
    gamedTable: e97.gamedZoneStatus.table,
    packing: e97.gamedZoneStatus.packing,
    muxTimeout: e97.muxRouting.mainLoop.selectTimeoutSeconds,
  });
  check('reconnect', 'reconnect.e110-0004-correction', e110Handler.handler0004.failureBranch.condition.includes('0x0d') && e110Handler.handler0004.failureBranch.write.includes('this+0x08 = 4') && e110Handler.handler0004.failureBranch.state5WritePresentInBody === false, e110Handler.handler0004.failureBranch);
  check('reconnect', 'reconnect.e110-005f-host-port-timeout', e110Handler.handler005f.host.includes('32 bytes') && e110Handler.handler005f.host.includes('wire+0x0a') && e110Handler.handler005f.port.includes('wire+0x2a') && e110Handler.handler005f.connectCall.stackArgs.includes('0x468'), {
    host: e110Handler.handler005f.host,
    port: e110Handler.handler005f.port,
    stackArgs: e110Handler.handler005f.connectCall.stackArgs,
  });
  check('reconnect', 'reconnect.e110-49e160-stub', e110Handler.constantTrueStub.address === '0x0049e160' && e110Handler.constantTrueStub.bytesHex === 'b801000000c20400' && e110Handler.constantTrueStub.interpretation.includes('does not model negotiation'), e110Handler.constantTrueStub);
  check('reconnect', 'reconnect.e110-raw-producer-gap', e110Ring.residuals.some((item) => item.id === 'E110-R01' && item.text.includes('raw receive queue')), e110Ring.residuals.map((item) => item.id));
  check('reconnect', 'reconnect.e110-tinfo-failure-hazards', e110Tinfo.lifecycle.readZoneTinfo.failureClearsHasTinfo === false && e110Tinfo.lifecycle.freeTinfo.clearsHasTinfo === false && e110Tinfo.lifecycle.freeTinfo.clearsTm === false && e110Tinfo.lifecycle.freeTinfo.doubleFreeHazardWhenCalledTwice === true && e110Tinfo.lifecycle.freeTinfo.nullTmDereferenceHazardWhenHasTinfoNonzero === true && e110Tinfo.lifecycle.hazard.runtimeObserved === false, e110Tinfo.lifecycle.hazard.staticSequences);

  const reconnectContract = {
    schema: 'gayax-e116-reconnect-contract-v1',
    evidenceId: 'E116',
    runtimeClaim: false,
    sourcePins: {
      e97ActiveZone: referencePins.e97ActiveZone,
      e110Ring: referencePins.e110Ring,
      e110Tinfo: referencePins.e110Tinfo,
      e110Handler: referencePins.e110Handler,
    },
    zonedLifecycle: {
      selectTimeoutMs: 100,
      stateAndClosingPulsePeriod: 10,
      tickPulsePeriod: 60,
      reconnectPulseGateModulo: 50,
      reconnectErrnoReset: 8,
      zoningStateTimeoutSeconds: { 1: 19, 3: 29, 4: 59 },
      doUpRentBlockedStates: [4, 5, 6],
      doUpRentStealthMask: '0x200',
      disconnectOrder: e97.zonedActiveLifecycle.save.disconnectOrder,
    },
    gamedAndMux: {
      zoneStatusEntries: 600,
      zoneStatusEntryBytes: 1388,
      zoneStatusPackedBytes: 300,
      zoneStatusOpcode: '0xa002',
      muxSelectTimeoutSeconds: 5,
      routeRules: e97.muxRouting.routingMatrix,
    },
    e110Corrections: {
      handler0004Failure: 'resultCode == 0x0d writes this+0x08 = 4 and returns early. E97 success state=5 is not written by this handler body and remains unproven.',
      handler005f: '32-byte host at wire+0x0a, port at wire+0x2a, connect timeout 0x468.',
      constantTrueStub: e110Handler.constantTrueStub,
      rawRingProducer: 'raw receive queue to 0x2f00 wrapper producer remains unclosed.',
      tinfoLifecycle: e110Tinfo.lifecycle,
    },
  };

  // Raw tinfo and height inventory.
  const zonedDir = path.join(serverRoot, 'game', 'newworld', 'zoned');
  const tinfoNames = fs
    .readdirSync(zonedDir)
    .filter((name) => /^tinfo\d{3}\.raw$/.test(name))
    .sort();
  const heightNames = fs
    .readdirSync(zonedDir)
    .filter((name) => /^height\d{3}\.raw$/.test(name))
    .sort();

  function buildTerrainInventory(names, prefix, suffix, sizeFunction) {
    const aggregate = crypto.createHash('sha256');
    const files = [];
    const totalBytes = names.reduce(
      (sum, name) => sum + fs.statSync(path.join(zonedDir, name)).size,
      0,
    );
    for (const name of names) {
      const zoneId = Number(name.slice(prefix.length, prefix.length + 3));
      const { buffer, pin } = readServerFile(name);
      aggregate.update(Buffer.from(name));
      aggregate.update(Buffer.from([0]));
      aggregate.update(buffer);
      const zone = zoneDataById.get(zoneId) || null;
      const xRes = zone
        ? Math.round((zone.bounds.width / 1.5625) / 5)
        : null;
      const yRes = zone
        ? Math.round((zone.bounds.height / 1.5625) / 5)
        : null;
      const expectedBytes = zone ? sizeFunction(xRes, yRes) : null;
      let waterCells = null;
      let bit7Cells = null;
      if (prefix === 'tinfo') {
        waterCells = 0;
        bit7Cells = 0;
        for (let index = 0; index < buffer.length; index += 1) {
          const byte = buffer[index];
          if ((byte & 7) === 5) waterCells += 1;
          if ((byte & 0x80) !== 0) bit7Cells += 1;
        }
      }
      files.push({
        ...pin,
        fileName: name,
        zoneId,
        xRes,
        yRes,
        sizeFormulaMatched:
          expectedBytes !== null && buffer.length === expectedBytes,
        ...(prefix === 'tinfo'
          ? { waterCells, bit7Cells }
          : {}),
      });
    }
    const zoneIds = files.map((file) => file.zoneId);
    const presentSet = new Set(zoneIds);
    return {
      files,
      aggregate: {
        fileCount: files.length,
        totalBytes,
        hashRule: 'sorted fileName + NUL byte + file bytes, SHA-256',
        sha256: aggregate.digest('hex'),
      },
      missingZoneIds: expectedServerZoneIds.filter((id) => !presentSet.has(id)),
      unexpectedZoneIds: zoneIds
        .filter((id) => !zoneDataById.has(id))
        .sort((left, right) => left - right),
      allSizeFormulaMatched: files.every((file) => file.sizeFormulaMatched),
    };
  }

  const tinfoInventory = buildTerrainInventory(
    tinfoNames,
    'tinfo',
    '.raw',
    (xRes, yRes) => xRes * yRes,
  );
  const heightInventory = buildTerrainInventory(
    heightNames,
    'height',
    '.raw',
    (xRes, yRes) => (xRes + 1) * (yRes + 1) * 2,
  );
  const tinfo599 = tinfoInventory.files.find((file) => file.zoneId === 599);

  check('water', 'water.tinfo-files-and-size-formula', tinfoInventory.aggregate.fileCount === 51 && tinfoInventory.aggregate.totalBytes === 45056000 && tinfoInventory.allSizeFormulaMatched && sameArray(tinfoInventory.missingZoneIds, [120, 220, 320, 520]) && tinfoInventory.unexpectedZoneIds.length === 0, tinfoInventory.aggregate);
  check('water', 'water.height-files-and-size-formula', heightInventory.aggregate.fileCount === 53 && heightInventory.aggregate.totalBytes === 91922794 && heightInventory.allSizeFormulaMatched && sameArray(heightInventory.missingZoneIds, [120, 520]) && heightInventory.unexpectedZoneIds.length === 0, heightInventory.aggregate);
  check('water', 'water.tinfo599-identity-and-cells', tinfo599 && tinfo599.bytes === 1638400 && tinfo599.sha256 === '657219bc1ae21b952b42314dcf1e77764dea1b439e1be2d34ba8c91c34c0b53d' && tinfo599.waterCells === 160518 && tinfo599.bit7Cells === 483456, tinfo599);

  // Historical syslog corpus audit.
  const allZonedNames = fs
    .readdirSync(zonedDir)
    .filter((name) => name.startsWith('syslog.'))
    .sort();
  const logAggregate = crypto.createHash('sha256');
  const logPins = [];
  const logCounts = {
    runningZonedOnPort: 0,
    connectedUpHost: 0,
    reportZoneStatus: {},
    zoneStatusChanged599: 0,
    doUpZoneStatus599: 0,
    terrainInfoLoaded: 0,
    terrainInfoLoaded599: 0,
    verifyTinfoRows: 0,
    noSuchFile: 0,
    upEnterZone: 0,
    doUpEnterZone: 0,
    enterZoneTags: 0,
    doUpLeaveZone: 0,
    zoningPos: 0,
    doUpChangeVectorSpawnNotFound: 0,
    realDisconnect: 0,
    uncertifiedUser: 0,
    weatherUpdate99: 0,
    dbTicket2031: 0,
    dbTicket2030: 0,
  };
  const dbTicket2031ByZone = new Map();
  const dbTicket2030ByZone = new Map();
  const keywordCounts = Object.fromEntries(
    [
      'door',
      'barrier',
      'linkmob',
      'event',
      'object',
      'spawn_object',
      'type4',
      'water',
      'swim',
      'morph',
      'particle',
      'weather',
    ].map((word) => [word, 0]),
  );
  const keywordRegexes = Object.fromEntries(
    Object.keys(keywordCounts).map((word) => [
      word,
      new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
    ]),
  );
  const startupZones = new Set();
  const terrainLoadedByZone = new Map();
  const verifyByZone = new Map();
  const missingByFamily = {
    height: new Map(),
    tinfo: new Map(),
  };
  const zoningPosSamples = [];
  const uncertifiedSamples = [];
  const enterEvents = [];
  const leaveEvents = [];
  const monthNumber = new Map([
    ['Jan', 1],
    ['Feb', 2],
    ['Mar', 3],
    ['Apr', 4],
    ['May', 5],
    ['Jun', 6],
    ['Jul', 7],
    ['Aug', 8],
    ['Sep', 9],
    ['Oct', 10],
    ['Nov', 11],
    ['Dec', 12],
  ]);

  function parseFileZone(fileName) {
    const match = fileName.match(/\.zoned(\d{3})\./);
    return match ? Number(match[1]) : null;
  }

  function parseLineTimestamp(fileName, line) {
    const match = line.match(/^(\w{3})\s+(\d{1,2})\s+(\d{2}:\d{2}:\d{2})/);
    if (!match || !monthNumber.has(match[1])) return null;
    const yearMatch = fileName.match(/\.(20\d{6})$/);
    if (!yearMatch) return null;
    const year = Number(yearMatch[1].slice(0, 4));
    const month = monthNumber.get(match[1]);
    const day = Number(match[2]);
    const [hour, minute, second] = match[3].split(':').map(Number);
    return {
      iso: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${match[3]}`,
      epochSeconds: Math.floor(
        Date.UTC(year, month - 1, day, hour, minute, second) / 1000,
      ),
    };
  }

  for (const fileName of allZonedNames) {
    const filePath = path.join(zonedDir, fileName);
    const { buffer, pin } = readServerFile(fileName);
    logPins.push(pin);
    logAggregate.update(Buffer.from(fileName));
    logAggregate.update(Buffer.from([0]));
    logAggregate.update(buffer);
    const fileText = buffer.toString('latin1');
    const fileLines = fileText.split(/\r?\n/);
    const fileZone = parseFileZone(fileName);
    const containsZoningPos = fileText.includes('[ZONING_POS]');
    for (let lineIndex = 0; lineIndex < fileLines.length; lineIndex += 1) {
      const line = fileLines[lineIndex];
      if (!line) continue;
      for (const [word, regex] of Object.entries(keywordRegexes)) {
        const matches = line.match(regex);
        if (matches) keywordCounts[word] += matches.length;
      }
      const runningMatch = line.match(
        /running zoned on port \d+ for zone (\d+) and game (\d+)/,
      );
      if (runningMatch) {
        logCounts.runningZonedOnPort += 1;
        startupZones.add(Number(runningMatch[1]));
      }
      if (line.includes('successfully connected to up_host')) {
        logCounts.connectedUpHost += 1;
      }
      const reportMatches = line.matchAll(
        /report_zonestatus:zone:\d+, status:(\d+)/g,
      );
      for (const match of reportMatches) {
        const status = match[1];
        logCounts.reportZoneStatus[status] =
          (logCounts.reportZoneStatus[status] || 0) + 1;
      }
      if (line.includes('ZoneStatus chagned for zone:599')) {
        logCounts.zoneStatusChanged599 += 1;
      }
      if (
        line.includes('DoUpZoneStatus: zone:599') &&
        line.includes('status:1')
      ) {
        logCounts.doUpZoneStatus599 += 1;
      }
      if (
        line.includes('read_zone_tinfo') &&
        line.includes('TerrainInfo loaded')
      ) {
        logCounts.terrainInfoLoaded += 1;
        if (fileZone !== null) {
          terrainLoadedByZone.set(
            fileZone,
            (terrainLoadedByZone.get(fileZone) || 0) + 1,
          );
        }
        if (fileZone === 599) logCounts.terrainInfoLoaded599 += 1;
      }
      const verifyMatch = line.match(
        /verify_tinfo_nr_spawn\(\) # of spawn: real=(\d+), tinfo=(\d+)/,
      );
      if (verifyMatch) {
        logCounts.verifyTinfoRows += 1;
        if (fileZone !== null) {
          const current = verifyByZone.get(fileZone) || {
            total: 0,
            mismatch: 0,
            pairs: {},
          };
          current.total += 1;
          if (verifyMatch[1] !== verifyMatch[2]) {
            current.mismatch += 1;
            const pair = `${verifyMatch[1]}/${verifyMatch[2]}`;
            current.pairs[pair] = (current.pairs[pair] || 0) + 1;
          }
          verifyByZone.set(fileZone, current);
        }
      }
      if (line.includes('No such file')) {
        logCounts.noSuchFile += 1;
        const missingMatch = line.match(
          /read_zone_(heightmap|tinfo)\(file=\.\/(height|tinfo)(\d+)\.raw\) No such file/,
        );
        if (missingMatch) {
          const family = missingMatch[1] === 'heightmap' ? 'height' : 'tinfo';
          const zoneId = Number(missingMatch[3]);
          missingByFamily[family].set(
            zoneId,
            (missingByFamily[family].get(zoneId) || 0) + 1,
          );
        }
      }
      if (line.includes('UpEnterZone, skey:')) logCounts.upEnterZone += 1;
      if (line.includes('DoUpEnterZone:')) logCounts.doUpEnterZone += 1;
      if (line.includes('<ENTERZONE>')) logCounts.enterZoneTags += 1;
      if (line.includes('DoUpLeaveZone')) logCounts.doUpLeaveZone += 1;
      if (line.includes('DoUpChangeVector(): spawn(') && line.includes('not found')) {
        logCounts.doUpChangeVectorSpawnNotFound += 1;
      }
      if (line.includes('real_disconnect')) logCounts.realDisconnect += 1;
      const ticketMatch = line.match(/\[DB\] itemid (\d+), type (\d+)/);
      if (ticketMatch) {
        if (ticketMatch[1] === '2031' && ticketMatch[2] === '2') {
          logCounts.dbTicket2031 += 1;
          if (fileZone !== null) {
            dbTicket2031ByZone.set(
              fileZone,
              (dbTicket2031ByZone.get(fileZone) || 0) + 1,
            );
          }
        }
        if (ticketMatch[1] === '2030' && ticketMatch[2] === '2') {
          logCounts.dbTicket2030 += 1;
          if (fileZone !== null) {
            dbTicket2030ByZone.set(
              fileZone,
              (dbTicket2030ByZone.get(fileZone) || 0) + 1,
            );
          }
        }
      }
      if (line.includes('uncertified user 0 or some db error')) {
        logCounts.uncertifiedUser += 1;
        const timestamp = parseLineTimestamp(fileName, line);
        uncertifiedSamples.push({
          timestamp: timestamp?.iso || null,
          zoneId: fileZone,
          file: fileName,
          line: lineIndex + 1,
          text: line,
        });
      }
      if ((line.match(/weather_update_99/g) || []).length > 0) {
        logCounts.weatherUpdate99 += (
          line.match(/weather_update_99/g) || []
        ).length;
      }
      const enterMatch = line.match(/<ENTERZONE> CharID\((\d+)\)/);
      if (enterMatch && fileZone !== null) {
        const timestamp = parseLineTimestamp(fileName, line);
        if (timestamp) {
          enterEvents.push({
            ...timestamp,
            charId: Number(enterMatch[1]),
            zoneId: fileZone,
            file: fileName,
            line: lineIndex + 1,
          });
        }
      }
      const leaveMatch = line.match(
        /DoUpLeaveZone: zone:(\d+) charid:(\d+)/,
      );
      if (leaveMatch) {
        const timestamp = parseLineTimestamp(fileName, line);
        if (timestamp) {
          leaveEvents.push({
            ...timestamp,
            charId: Number(leaveMatch[2]),
            zoneId: Number(leaveMatch[1]),
            file: fileName,
            line: lineIndex + 1,
          });
        }
      }
    }
    if (containsZoningPos) {
      for (let lineIndex = 0; lineIndex < fileLines.length; lineIndex += 1) {
        const line = fileLines[lineIndex];
        if (!line.includes('[ZONING_POS]')) continue;
        logCounts.zoningPos += 1;
        const match = line.match(
          /\[ZONING_POS\] pl->xPos ([-\d.]+), pl->yPos,([-\d.]+) pl->zPos ([-\d.]+),dx ([-\d.]+), dy ([-\d.]+), dz ([-\d.]+)/,
        );
        const timestamp = parseLineTimestamp(fileName, line);
        let followingSpawnNotFoundId = null;
        for (
          let lookahead = lineIndex + 1;
          lookahead < Math.min(fileLines.length, lineIndex + 8);
          lookahead += 1
        ) {
          const spawnMatch = fileLines[lookahead].match(
            /DoUpChangeVector\(\): spawn\(id=(\d+)\) not found/,
          );
          if (spawnMatch) {
            followingSpawnNotFoundId = Number(spawnMatch[1]);
            break;
          }
        }
        zoningPosSamples.push({
          timestamp: timestamp?.iso || null,
          zoneId: fileZone,
          file: fileName,
          line: lineIndex + 1,
          x: match ? Number(match[1]) : null,
          y: match ? Number(match[2]) : null,
          z: match ? Number(match[3]) : null,
          dx: match ? Number(match[4]) : null,
          dy: match ? Number(match[5]) : null,
          dz: match ? Number(match[6]) : null,
          followingSpawnNotFoundId,
        });
      }
    }
  }

  zoningPosSamples.sort((left, right) =>
    String(left.timestamp).localeCompare(String(right.timestamp)),
  );
  uncertifiedSamples.sort((left, right) =>
    String(left.timestamp).localeCompare(String(right.timestamp)),
  );
  enterEvents.sort((left, right) => left.epochSeconds - right.epochSeconds);
  leaveEvents.sort((left, right) => left.epochSeconds - right.epochSeconds);

  function collapseConsecutive(values) {
    const result = [];
    for (const value of values) {
      if (result.at(-1) !== value) result.push(value);
    }
    return result;
  }

  const enterSequenceByCharacter = {};
  for (const charId of [...new Set(enterEvents.map((event) => event.charId))].sort(
    (left, right) => left - right,
  )) {
    const events = enterEvents.filter((event) => event.charId === charId);
    enterSequenceByCharacter[charId] = {
      allEnteredZoneIds: events.map((event) => event.zoneId),
      collapsedConsecutiveZoneIds: collapseConsecutive(
        events.map((event) => event.zoneId),
      ),
    };
  }

  const leaveToNextEnter = leaveEvents.map((leave) => {
    const next = enterEvents.find(
      (enter) =>
        enter.charId === leave.charId &&
        enter.epochSeconds >= leave.epochSeconds,
    );
    return {
      charId: leave.charId,
      leave: {
        timestamp: leave.iso,
        zoneId: leave.zoneId,
        file: leave.file,
        line: leave.line,
      },
      nextEnter: next
        ? {
            timestamp: next.iso,
            zoneId: next.zoneId,
            file: next.file,
            line: next.line,
            deltaSeconds: next.epochSeconds - leave.epochSeconds,
          }
        : null,
    };
  });

  const highlightedTransitions = [
    leaveToNextEnter.find(
      (entry) =>
        entry.leave.timestamp === '2018-07-16 22:55:03' &&
        entry.leave.zoneId === 299,
    ),
    leaveToNextEnter.find(
      (entry) =>
        entry.leave.timestamp === '2018-07-17 00:49:15' &&
        entry.leave.zoneId === 399,
    ),
    leaveToNextEnter.find(
      (entry) =>
        entry.leave.timestamp === '2018-07-17 22:19:34' &&
        entry.leave.zoneId === 299,
    ),
  ];

  const verifyByZoneOutput = sortedNumericObjectFromMap(verifyByZone);
  const verifyTotal = Object.values(verifyByZoneOutput).reduce(
    (sum, entry) => sum + entry.total,
    0,
  );
  const mismatchByZone = Object.fromEntries(
    Object.entries(verifyByZoneOutput)
      .filter(([, entry]) => entry.mismatch > 0)
      .map(([zoneId, entry]) => [zoneId, entry]),
  );
  const totalMismatches = Object.values(mismatchByZone).reduce(
    (sum, entry) => sum + entry.mismatch,
    0,
  );
  const missingHeightByZone = sortedNumericObjectFromMap(
    missingByFamily.height,
  );
  const missingTinfoByZone = sortedNumericObjectFromMap(
    missingByFamily.tinfo,
  );
  const sumMapValues = (value) =>
    Object.values(value).reduce((sum, current) => sum + current, 0);
  const dbTicketTotal =
    logCounts.dbTicket2031 + logCounts.dbTicket2030;
  const dbTicket2031ByZoneOutput = sortedNumericObjectFromMap(
    dbTicket2031ByZone,
  );
  const dbTicket2030ByZoneOutput = sortedNumericObjectFromMap(
    dbTicket2030ByZone,
  );
  const historicalLogAggregateSha256 = logAggregate.digest('hex');

  check('history', 'history.corpus-inventory', allZonedNames.length === 114 && logPins.reduce((sum, pin) => sum + pin.bytes, 0) === 103435037, {
    files: allZonedNames.length,
    bytes: logPins.reduce((sum, pin) => sum + pin.bytes, 0),
    aggregateSha256: historicalLogAggregateSha256,
  });
  check('history', 'history.corpus-aggregate-sha256-recomputed', /^[0-9a-f]{64}$/.test(historicalLogAggregateSha256), historicalLogAggregateSha256);
  check('history', 'history.startup-and-upstream-counts', logCounts.runningZonedOnPort === 129 && startupZones.size === 18 && logCounts.connectedUpHost === 128 && logCounts.reportZoneStatus['1'] === 128 && logCounts.reportZoneStatus['0'] === 18 && logCounts.zoneStatusChanged599 === 128 && logCounts.doUpZoneStatus599 === 8, {
    startupZoneCount: startupZones.size,
    reportZoneStatus: logCounts.reportZoneStatus,
  });
  check('history', 'history.terrain-loaded-and-missing-file-counts', logCounts.terrainInfoLoaded === 92 && logCounts.terrainInfoLoaded599 === 7 && logCounts.noSuchFile === 60 && sameArray(Object.keys(missingHeightByZone).map(Number), [0, 120, 520]) && sameArray(Object.keys(missingTinfoByZone).map(Number), [0, 120, 220, 320, 520]) && sumMapValues(missingHeightByZone) === 23 && sumMapValues(missingTinfoByZone) === 37, {
    terrainLoaded: logCounts.terrainInfoLoaded,
    terrainLoaded599: logCounts.terrainInfoLoaded599,
    missingHeightByZone,
    missingTinfoByZone,
  });
  check('history', 'history.tinfo-spawn-mismatch-census', verifyTotal === 27189 && totalMismatches === 6045 && sameArray(Object.keys(mismatchByZone).map(Number), [120, 220, 320, 520]) && mismatchByZone['120'].pairs['76/0'] === 1515 && mismatchByZone['220'].pairs['94/0'] === 1512 && mismatchByZone['320'].pairs['52/0'] === 1508 && mismatchByZone['320'].pairs['53/0'] === 1 && mismatchByZone['520'].pairs['23/0'] === 1509, {
    total: verifyTotal,
    mismatches: totalMismatches,
    mismatchByZone,
  });
  check('history', 'history.zone-flow-counts', logCounts.upEnterZone === 31 && logCounts.doUpEnterZone === 31 && logCounts.enterZoneTags === 28 && logCounts.doUpLeaveZone === 28 && logCounts.zoningPos === 2 && logCounts.doUpChangeVectorSpawnNotFound === 17 && logCounts.realDisconnect === 10 && logCounts.uncertifiedUser === 3 && logCounts.weatherUpdate99 === 1525, {
    upEnterZone: logCounts.upEnterZone,
    doUpEnterZone: logCounts.doUpEnterZone,
    enterZoneTags: logCounts.enterZoneTags,
    doUpLeaveZone: logCounts.doUpLeaveZone,
    zoningPos: logCounts.zoningPos,
    doUpChangeVectorSpawnNotFound: logCounts.doUpChangeVectorSpawnNotFound,
    realDisconnect: logCounts.realDisconnect,
    uncertifiedUser: logCounts.uncertifiedUser,
    weatherUpdate99: logCounts.weatherUpdate99,
  });
  check('history', 'history.zoning-pos-samples', zoningPosSamples.length === 2 && zoningPosSamples[0].timestamp === '2018-07-16 22:55:03' && zoningPosSamples[0].zoneId === 299 && zoningPosSamples[0].x === 5433.99658 && zoningPosSamples[0].y === 7547.74609 && zoningPosSamples[0].z === -95.01176 && zoningPosSamples[0].followingSpawnNotFoundId === 3929 && zoningPosSamples[1].timestamp === '2018-07-17 00:49:15' && zoningPosSamples[1].zoneId === 399 && zoningPosSamples[1].x === 27606.41211 && zoningPosSamples[1].y === 27726.82031 && zoningPosSamples[1].z === 379.93103 && zoningPosSamples[1].followingSpawnNotFoundId === 2756, zoningPosSamples);
  check('history', 'history.ticket-db-reads', logCounts.dbTicket2031 === 7 && logCounts.dbTicket2030 === 7 && dbTicketTotal === 14 && dbTicket2031ByZoneOutput['199'] === 7 && Object.keys(dbTicket2031ByZoneOutput).length === 1 && dbTicket2030ByZoneOutput['599'] === 7 && Object.keys(dbTicket2030ByZoneOutput).length === 1, {
    item2031Type2: logCounts.dbTicket2031,
    item2030Type2: logCounts.dbTicket2030,
    item2031ByZone: dbTicket2031ByZoneOutput,
    item2030ByZone: dbTicket2030ByZoneOutput,
  });
  check('history', 'history.transition-windows', highlightedTransitions.every(Boolean) && highlightedTransitions[0].nextEnter.zoneId === 221 && highlightedTransitions[0].nextEnter.deltaSeconds === 2 && highlightedTransitions[1].nextEnter.zoneId === 320 && highlightedTransitions[1].nextEnter.deltaSeconds === 1074 && highlightedTransitions[2].nextEnter.zoneId === 199 && highlightedTransitions[2].nextEnter.deltaSeconds === 1, highlightedTransitions);
  check('history', 'history.unique-enter-sequences', sameArray(enterSequenceByCharacter[3].collapsedConsecutiveZoneIds, [299, 499, 199]) && sameArray(enterSequenceByCharacter[4].collapsedConsecutiveZoneIds, [299, 221, 299, 399, 320, 499, 299, 499, 299, 199]), Object.fromEntries(Object.entries(enterSequenceByCharacter).map(([charId, entry]) => [charId, entry.collapsedConsecutiveZoneIds])));
  check('history', 'history.dynamic-water-keywords-absent', ['door', 'barrier', 'linkmob', 'event', 'object', 'spawn_object', 'type4', 'water', 'swim', 'morph', 'particle'].every((word) => keywordCounts[word] === 0) && keywordCounts.weather > 0, keywordCounts);

  const historyOutputCore = {
    schema: 'gayax-e116-local-history-runtime-evidence-v1',
    evidenceId: 'E116',
    runtimeClaim: false,
    historicalLogsOnly: true,
    policy:
      'Historical local syslog review only; not live collection and not proof of current process state.',
    serverRootSource:
      'GAYAX_E116_SERVER_ROOT override or %TEMP%/gayax-re/server/home',
    corpus: {
      directoryLogicalPath: 'server/home/game/newworld/zoned',
      fileCount: logPins.length,
      totalBytes: logPins.reduce((sum, pin) => sum + pin.bytes, 0),
      hashRule: 'sorted fileName + NUL byte + file bytes, SHA-256',
      aggregateSha256: historicalLogAggregateSha256,
      files: logPins,
    },
    counts: logCounts,
    startupZones: [...startupZones].sort((left, right) => left - right),
    terrainLoadedByZone: sortedNumericObjectFromMap(terrainLoadedByZone),
    verifyTinfoNrSpawn: {
      totalRows: verifyTotal,
      totalMismatches,
      mismatchZoneIds: Object.keys(mismatchByZone).map(Number),
      byZone: verifyByZoneOutput,
    },
    missingTerrainFiles: {
      totalNoSuchFileLines: logCounts.noSuchFile,
      heightByZone: missingHeightByZone,
      tinfoByZone: missingTinfoByZone,
    },
    zoningPosSamples,
    uncertifiedSamples,
    characterEnterSequences: enterSequenceByCharacter,
    leaveToNextEnter,
    highlightedTransitions,
    keywordCensus: keywordCounts,
    ticketDbReadsByZone: {
      item2031Type2: dbTicket2031ByZoneOutput,
      item2030Type2: dbTicket2030ByZoneOutput,
    },
    interpretation: {
      provenHistorically: [
        'zone/upstream startup and status messages occurred for historical runs',
        'tinfo/height files were absent for 120/220/320/520 or 120/520 and log fallback/mismatch behavior is visible',
        'selected character enter/leave and uncertified-entry events occurred',
        'ticket item ids 2031 and 2030 appeared in historical DB read logs',
      ],
      notProven: [
        'live process or SSH availability on 2026-12-18',
        'complete live handshake or ticket transaction timing',
        'successful runtime ticket decrement or SQL writeback',
        'door, barrier, LinkMob, Event, type4 scatter, water, swim, morph or particle behavior',
      ],
    },
  };

  // Object join, Event census, LinkMob census and type4 scatter computation.
  const objectsById = new Map(
    objectArchive.objects.map((row) => [row.ObjectId, row]),
  );
  const objectSpawnGroupsById = new Map(
    objectArchive.spawnGroups.map((row) => [row.SpawnGroupID, row]),
  );
  const failedObjectEdges = [];
  const failedObjectRows = [];
  let fullyMatchedObjectRows = 0;
  for (const row of objectArchive.objectSpawns) {
    const matchedObject = objectsById.get(row.ObjectId);
    const matchedSpawnGroup = objectSpawnGroupsById.get(row.SpawnGroupId);
    if (matchedObject && matchedSpawnGroup) {
      fullyMatchedObjectRows += 1;
      continue;
    }
    const failure = {
      ObjectSpawnId: row.ObjectSpawnId,
      SpawnGroupId: row.SpawnGroupId,
      ObjectId: row.ObjectId,
      CastleId: row.CastleId,
      objectLookupStatus: matchedObject ? 'matched' : 'missing',
      spawnGroupLookupStatus: matchedSpawnGroup ? 'matched' : 'missing',
      objectCategory: matchedObject?.category ?? null,
      objectCategoryLabel: matchedObject?.categoryLabel ?? null,
      objectModel: matchedObject?.model ?? null,
      rowObjectLookupStatus: row.objectLookupStatus,
      rowSpawnGroupLookupStatus: row.spawnGroupLookupStatus,
    };
    failedObjectRows.push(failure);
    failedObjectEdges.push({
      kind: 'missing-object',
      ObjectSpawnId: row.ObjectSpawnId,
      SpawnGroupId: row.SpawnGroupId,
      ObjectId: row.ObjectId,
    });
  }
  // Correct edge accounting: failed rows are rows; missing edge counts come from statuses.
  const missingObjectEdges = failedObjectRows.filter(
    (row) => row.objectLookupStatus === 'missing',
  ).length;
  const missingSpawnGroupEdges = failedObjectRows.filter(
    (row) => row.spawnGroupLookupStatus === 'missing',
  ).length;
  const objectCategoryCounts = countBy(
    objectArchive.objects,
    (row) => row.category,
  );
  const objectCategoryLabels = new Map(
    objectArchive.objects.map((row) => [row.category, row.categoryLabel]),
  );
  const categoryCountsOutput = Object.fromEntries(
    [...objectCategoryCounts.entries()]
      .sort((left, right) => Number(left[0]) - Number(right[0]))
      .map(([category, count]) => [
        category,
        {
          count,
          label: objectCategoryLabels.get(category),
        },
      ]),
  );

  const playableLinkMobGroups = contentArchive.spawnGroups.filter(
    (group) => Number(group.linkMobFlag) !== 0,
  );
  const allArchiveLinkMobGroups = objectArchive.spawnGroups.filter(
    (group) => Number(group.LinkMobFlag) !== 0,
  );

  function classifySpawnOrder(members) {
    const ids = members.map((member) => Number(member.npcSpawnId));
    let ascending = true;
    let descending = true;
    for (let index = 1; index < ids.length; index += 1) {
      ascending &&= ids[index - 1] < ids[index];
      descending &&= ids[index - 1] > ids[index];
    }
    if (ascending) return 'ascending';
    if (descending) return 'descending';
    return 'mixed';
  }

  const playableLinkMobMembers = playableLinkMobGroups.flatMap(
    (group) => group.mobs,
  );
  const linkmobZoneSummary = {};
  for (const zoneId of [199, 499]) {
    const groups = playableLinkMobGroups.filter(
      (group) => Number(group.zoneId) === zoneId,
    );
    linkmobZoneSummary[zoneId] = {
      groups: groups.length,
      members: groups.reduce((sum, group) => sum + group.mobs.length, 0),
      radii: [
        ...new Set(groups.map((group) => Number(group.linkMobRadius))),
      ].sort((left, right) => left - right),
    };
  }
  const linkmobGroup1992492 = playableLinkMobGroups.find(
    (group) => Number(group.id) === 1992492,
  );
  const linkmobOrderCounts = sortedObjectFromMap(
    countBy(playableLinkMobGroups, (group) =>
      classifySpawnOrder(group.mobs),
    ),
  );
  const linkmobMemberCounts = Object.fromEntries(
    [...countBy(playableLinkMobGroups, (group) => group.mobs.length).entries()].sort(
      (left, right) => Number(left[0]) - Number(right[0]),
    ),
  );
  const linkmobRadiusCounts = Object.fromEntries(
    [
      ...countBy(playableLinkMobGroups, (group) => group.linkMobRadius).entries(),
    ].sort((left, right) => Number(left[0]) - Number(right[0])),
  );
  const linkmobTerritoryCounts = Object.fromEntries(
    [
      ...countBy(
        playableLinkMobGroups,
        (group) => group.territoryRadius,
      ).entries(),
    ].sort((left, right) => Number(left[0]) - Number(right[0])),
  );

  const rawType4BySource = new Map();
  const rawType4Records = [];
  for (const [sourceZoneIdText, layout] of Object.entries(
    environmentArchive.rawLayoutsBySourceZone,
  )) {
    const sourceZoneId = Number(sourceZoneIdText);
    const records = layout.records.filter((record) => record.type === 4);
    if (records.length > 0) rawType4BySource.set(sourceZoneId, records.length);
    for (const record of records) {
      rawType4Records.push({
        sourceZoneId,
        recordIndex: record.recordIndex,
        id: record.id,
        flags: record.flags,
      });
    }
  }
  const modernZoneIds = clientMapArchive.worldBaseMaps
    .map((entry) => Number(entry.worldZoneId))
    .sort((left, right) => left - right);
  const modernSourceZoneIds = clientMapArchive.worldBaseMaps
    .flatMap((entry) =>
      entry.expectedMemberZoneIds.map((zoneId) => Number(zoneId)),
    )
    .sort((left, right) => left - right);
  const modernSourceZoneSet = new Set(modernSourceZoneIds);
  const modernRawType4BySource = new Map(
    [...rawType4BySource.entries()].filter(([zoneId]) =>
      modernSourceZoneSet.has(zoneId),
    ),
  );
  const nonModernRawType4BySource = new Map(
    [...rawType4BySource.entries()].filter(
      ([zoneId]) => !modernSourceZoneSet.has(zoneId),
    ),
  );

  const mappedType4ByModern = new Map();
  const unresolvedType4Rows = [];
  const outOfBoundsType4Rows = [];
  for (const [modernZoneIdText, layout] of Object.entries(
    environmentArchive.scatter.layoutsByZone,
  )) {
    const modernZoneId = Number(modernZoneIdText);
    const mappedRecords = layout.records.filter((record) => record.type === 4);
    mappedType4ByModern.set(modernZoneId, mappedRecords.length);
    const unresolved = layout.unresolvedRecords.filter(
      (record) => record.type === 4,
    );
    const outOfBounds = layout.outOfBoundsRecords.filter(
      (record) => record.type === 4,
    );
    for (const record of unresolved) {
      unresolvedType4Rows.push({
        modernZoneId,
        sourceZoneId: Number(record.sourceZoneId),
        recordIndex: Number(record.recordIndex),
        id: Number(record.id),
        flags: Number(record.flags),
        status: record.status,
      });
    }
    for (const record of outOfBounds) {
      outOfBoundsType4Rows.push({
        modernZoneId,
        sourceZoneId: Number(record.sourceZoneId),
        recordIndex: Number(record.recordIndex),
        id: Number(record.id),
        flags: Number(record.flags),
        status: record.status,
      });
    }
  }
  const rawType4Total = rawType4Records.length;
  const modernRawType4 = [...modernRawType4BySource.values()].reduce(
    (sum, count) => sum + count,
    0,
  );
  const mappedType4 = [...mappedType4ByModern.values()].reduce(
    (sum, count) => sum + count,
    0,
  );
  const unresolvedType4 = unresolvedType4Rows.length;
  const outOfBoundsType4 = outOfBoundsType4Rows.length;
  const nonModernRawType4 = [...nonModernRawType4BySource.values()].reduce(
    (sum, count) => sum + count,
    0,
  );

  const specialsLines = specialsText.split(/\r?\n/);
  const nonEmptySpecialsLines = specialsLines.filter((line) => line.length > 0);
  const specialsRecords = specialsLines
    .slice(0, -1)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const tokens = line.trim().split(/\s+/);
      return {
        id: Number(tokens[0]),
        model: tokens[1],
        animationFlag: tokens[2],
        fourthToken: tokens[3] ?? null,
        tokenCount: tokens.length,
      };
    });
  const specialsIdsContiguous = specialsRecords.every(
    (record, index) => record.id === index,
  );
  const specialsFourthTokenLang = specialsRecords.filter(
    (record) => record.fourthToken === 'lang',
  ).length;
  const specialsFourthNonLang = specialsRecords
    .filter(
      (record) =>
        record.fourthToken !== null && record.fourthToken !== 'lang',
    )
    .map((record) => ({ id: record.id, token: record.fourthToken }));
  const specialsFourthMissing = specialsRecords
    .filter((record) => record.fourthToken === null)
    .map((record) => record.id);

  check('dynamic', 'dynamic.object-join-row-counts', objectArchive.objects.length === 1204 && objectArchive.objectSpawns.length === 2378 && objectArchive.spawnGroups.length === 32069 && fullyMatchedObjectRows === 2376 && failedObjectRows.length === 2 && missingObjectEdges === 1 && missingSpawnGroupEdges === 2, {
    objects: objectArchive.objects.length,
    objectSpawns: objectArchive.objectSpawns.length,
    spawnGroups: objectArchive.spawnGroups.length,
    fullyMatchedRows: fullyMatchedObjectRows,
    failedRows: failedObjectRows.length,
    missingObjectEdges,
    missingSpawnGroupEdges,
  });
  check('dynamic', 'dynamic.object-join-failed-rows', failedObjectRows.length === 2 && failedObjectRows[0].ObjectSpawnId === 520002 && failedObjectRows[0].SpawnGroupId === 5200809 && failedObjectRows[0].objectLookupStatus === 'matched' && failedObjectRows[0].spawnGroupLookupStatus === 'missing' && failedObjectRows[0].objectCategory === 12 && failedObjectRows[0].objectModel === 1007 && failedObjectRows[1].ObjectSpawnId === 9900000 && failedObjectRows[1].SpawnGroupId === 990000 && failedObjectRows[1].ObjectId === 101 && failedObjectRows[1].objectLookupStatus === 'missing' && failedObjectRows[1].spawnGroupLookupStatus === 'missing', failedObjectRows);
  check('dynamic', 'dynamic.door-and-barrier-category-counts', objectCategoryCounts.get(11) === 5 && objectCategoryLabels.get(11) === 'door' && objectCategoryCounts.get(12) === 6 && objectCategoryLabels.get(12) === 'barrier', categoryCountsOutput);
  check('dynamic', 'dynamic.event-id-zero', objectArchive.spawnGroups.every((row) => Number(row.EventID) === 0) && contentArchive.spawnGroups.every((row) => Number(row.eventId) === 0), {
    objectsSpawnGroups: objectArchive.spawnGroups.length,
    contentSpawnGroups: contentArchive.spawnGroups.length,
  });
  check('dynamic', 'dynamic.linkmob-playable-census', playableLinkMobGroups.length === 98 && playableLinkMobMembers.length === 313 && linkmobZoneSummary[199].groups === 58 && linkmobZoneSummary[199].members === 153 && linkmobZoneSummary[499].groups === 40 && linkmobZoneSummary[499].members === 160 && linkmobMemberCounts['1'] === 3 && linkmobMemberCounts['2'] === 23 && linkmobMemberCounts['3'] === 26 && linkmobMemberCounts['4'] === 44 && linkmobMemberCounts['5'] === 2 && linkmobRadiusCounts['30'] === 58 && linkmobRadiusCounts['40'] === 40 && linkmobTerritoryCounts['330'] === 20 && linkmobTerritoryCounts['360'] === 31 && linkmobTerritoryCounts['430'] === 10 && linkmobTerritoryCounts['630'] === 37 && linkmobOrderCounts.ascending === 5 && linkmobOrderCounts.descending === 51 && linkmobOrderCounts.mixed === 42 && playableLinkMobGroups.every((group) => Number(group.patrolPathId) === 0) && playableLinkMobMembers.every((member) => Number(member.weight) === 100), {
    groups: playableLinkMobGroups.length,
    members: playableLinkMobMembers.length,
    zones: linkmobZoneSummary,
  });
  check('dynamic', 'dynamic.linkmob-example-order', linkmobGroup1992492 && linkmobGroup1992492.linkMobFlag === 55 && sameArray(linkmobGroup1992492.mobs.map((mob) => mob.npcSpawnId), [19924924, 19924923, 19924922, 19924921, 19924920]), linkmobGroup1992492?.mobs.map((mob) => mob.npcSpawnId));
  check('dynamic', 'dynamic.linkmob-all-archive-census', allArchiveLinkMobGroups.length === 196 && new Set(allArchiveLinkMobGroups.map((group) => Number(group.ZoneID))).size === 10, {
    groups: allArchiveLinkMobGroups.length,
    zones: new Set(allArchiveLinkMobGroups.map((group) => Number(group.ZoneID))).size,
  });
  check('dynamic', 'dynamic.linkmob-runtime-helper-call-census', e112.linkmobCallgraph.exhaustiveReferenceCensus && Object.keys(e112.linkmobCallgraph.exhaustiveReferenceCensus).length === 3 && Object.values(e112.linkmobCallgraph.exhaustiveReferenceCensus).every((entry) => entry.directOrLiteralReferenceCount === 0), Object.keys(e112.linkmobCallgraph.exhaustiveReferenceCensus || {}));
  check('dynamic', 'dynamic.door-static-contract', e112.doorState.state170Census.groups.mov200.length === 1 && e112.doorState.state170Census.groups.mov200[0].address === '0x080f9feb' && e112.doorState.state170Census.groups.mov100.length === 2 && sameArray(e112.doorState.attackableObjectCategories.acceptedCategories, [1, 5, 6, 10, 12]) && e112.doorState.attackableObjectCategories.doorCategory11Included === false && e112.doorState.callGraph.tick_object_door_manage, {
    writer: e112.doorState.state170Census.groups.mov200,
    attackableCategories: e112.doorState.attackableObjectCategories.acceptedCategories,
  });
  check('dynamic', 'dynamic.client-door-request-producer', e112.clientDoorRequest.producer.function.address === '0x004502c0' && e112.clientDoorRequest.producer.callers.length === 4 && sameArray(e112.clientDoorRequest.producer.callers.map((caller) => caller.site), ['0x0047c7b7', '0x00480da1', '0x00480dcc', '0x00482632']) && e112.clientDoorRequest.producer.optionalFieldDefect.includes('frame+0x06'), {
    producer: e112.clientDoorRequest.producer.function.address,
    callers: e112.clientDoorRequest.producer.callers.map((caller) => caller.site),
  });
  check('dynamic', 'dynamic.type4-raw-counts', rawType4Total === 1147 && modernRawType4 === 1083 && nonModernRawType4 === 64 && modernRawType4BySource.size === 25 && nonModernRawType4BySource.get(120) === 17 && nonModernRawType4BySource.get(121) === 24 && nonModernRawType4BySource.get(221) === 13 && nonModernRawType4BySource.get(321) === 10, {
    rawType4Total,
    modernRawType4,
    nonModernRawType4,
  });
  check('dynamic', 'dynamic.type4-mapped-unresolved-boundary', mappedType4 === 1075 && unresolvedType4 === 8 && outOfBoundsType4 === 0 && mappedType4ByModern.get(199) === 176 && mappedType4ByModern.get(299) === 642 && mappedType4ByModern.get(399) === 159 && mappedType4ByModern.get(410) === 7 && mappedType4ByModern.get(499) === 83 && mappedType4ByModern.get(599) === 8 && unresolvedType4Rows.every((row) => row.modernZoneId === 199 && row.sourceZoneId === 100 && row.status === 'UNRESOLVED_MODEL_REFERENCE') && sameArray(unresolvedType4Rows.map((row) => row.recordIndex), [7, 8, 9, 10, 11, 12, 13, 14]) && sameArray(unresolvedType4Rows.map((row) => row.id), [107, 106, 105, 104, 103, 102, 101, 100]), {
    mappedType4,
    unresolvedType4,
    outOfBoundsType4,
  });
  check('dynamic', 'dynamic.specials-table', nonEmptySpecialsLines.length === 101 && specialsRecords.length === 100 && specialsIdsContiguous && specialsFourthTokenLang === 22 && specialsFourthNonLang.length === 1 && specialsFourthNonLang[0].id === 49 && specialsFourthNonLang[0].token === 'lnag' && specialsFourthMissing.length === 77, {
    logicalLineCount: nonEmptySpecialsLines.length,
    recordCount: specialsRecords.length,
    fourthTokenLang: specialsFourthTokenLang,
    fourthTokenNonLang: specialsFourthNonLang,
    fourthTokenMissing: specialsFourthMissing.length,
  });

  // Water resource inventory recomputed from the pinned manifest, files and scene JSONs.
  const waterAssetFileMap = new Map();
  const waterAssetPins = [];
  let waterAssetPinChecksPassed = true;
  let waterAssetPinCount = 0;
  const waterAssetPinFailures = [];
  function collectWaterAssetFile(assetType, expectedPathWithinGayaxWeb, expectedBytes, expectedSha256) {
    const logicalPath = `gayax-web/${expectedPathWithinGayaxWeb.replaceAll('\\', '/')}`;
    if (waterAssetFileMap.has(logicalPath)) return;
    const actualPath = path.join(repoRoot, logicalPath);
    const buffer = fs.readFileSync(actualPath);
    const pin = pinFromBuffer(logicalPath, buffer);
    const ok = pin.bytes === expectedBytes && pin.sha256 === expectedSha256;
    waterAssetPinCount += 1;
    if (!ok) {
      waterAssetPinChecksPassed = false;
      waterAssetPinFailures.push({
        logicalPath,
        expectedBytes,
        expectedSha256,
        actual: pin,
      });
    }
    const record = { ...pin, assetType };
    waterAssetFileMap.set(logicalPath, record);
    waterAssetPins.push(record);
  }

  for (const nif of waterAssetManifest.nifs) {
    collectWaterAssetFile('nif', nif.path, nif.bytes, nif.sha256);
    collectWaterAssetFile(
      'scene',
      nif.scenePath,
      nif.sceneBytes,
      nif.sceneSha256,
    );
  }
  for (const texture of waterAssetManifest.textures) {
    collectWaterAssetFile(
      'source-png',
      texture.png.path,
      texture.png.bytes,
      texture.png.sha256,
    );
    collectWaterAssetFile(
      'source-dds',
      texture.dds.path,
      texture.dds.bytes,
      texture.dds.sha256,
    );
  }
  check('inputs', 'inputs.water-asset-files-match-manifest', waterAssetPinChecksPassed && waterAssetPinFailures.length === 0, {
    checkedFiles: waterAssetPinCount,
    failures: waterAssetPinFailures,
  });

  const waterScenes = waterAssetManifest.nifs.map((nif) => {
    const scenePath = path.join(repoRoot, 'gayax-web', nif.scenePath);
    return {
      nifId: nif.id,
      scene: JSON.parse(fs.readFileSync(scenePath, 'utf8')),
    };
  });
  const textureIds = new Set(
    waterAssetManifest.textures.map((texture) => texture.id),
  );
  const referencedTextureIds = new Set();
  const unresolvedTextureRefs = [];
  let baseSlots = 0;
  let detailSlots = 0;
  let baseUv0 = 0;
  let baseUv1 = 0;
  let detailUv1 = 0;
  let totalSlots = 0;
  let materialArrayCount = 0;
  for (const { nifId, scene } of waterScenes) {
    materialArrayCount += Array.isArray(scene.materials) ? scene.materials.length : 0;
    for (const shape of scene.shapes || []) {
      const texturing = shape.texturing;
      if (!texturing) continue;
      for (const slot of texturing.slots || []) {
        totalSlots += 1;
        if (slot.slot === 'base') {
          baseSlots += 1;
          if (slot.uvSet === 0) baseUv0 += 1;
          else if (slot.uvSet === 1) baseUv1 += 1;
        } else if (slot.slot === 'detail') {
          detailSlots += 1;
          if (slot.uvSet === 1) detailUv1 += 1;
        }
        if (!slot.textureId || !textureIds.has(slot.textureId)) {
          unresolvedTextureRefs.push({
            nifId,
            shapeBlockIndex: shape.blockIndex,
            slot: slot.slot,
            textureId: slot.textureId ?? null,
          });
        } else {
          referencedTextureIds.add(slot.textureId);
        }
      }
    }
  }
  const nifSummaryKeys = Object.keys(waterAssetManifest.nifs[0].summary).filter(
    (key) => key !== 'shapeBlockMap',
  );
  const nifSummaryTotals = Object.fromEntries(
    nifSummaryKeys.map((key) => [
      key,
      waterAssetManifest.nifs.reduce(
        (sum, nif) => sum + Number(nif.summary[key] || 0),
        0,
      ),
    ]),
  );
  const waterSourceNifBytes = waterAssetManifest.nifs.reduce(
    (sum, nif) => sum + nif.bytes,
    0,
  );
  const waterSourcePngBytes = waterAssetManifest.textures.reduce(
    (sum, texture) => sum + texture.png.bytes,
    0,
  );
  const waterSourceDdsBytes = waterAssetManifest.textures.reduce(
    (sum, texture) => sum + texture.dds.bytes,
    0,
  );
  const runtimeTextureBytes = waterAssetManifest.textures.reduce(
    (sum, texture) => sum + texture.bytes,
    0,
  );
  const packageEntries = waterAssetManifest.packages.reduce(
    (sum, pkg) => sum + pkg.entryCount,
    0,
  );
  const familyCounts = Object.fromEntries(
    waterAssetManifest.placementPlan.families.map((family) => [
      String(family.loaderFamily),
      family.nifIds.length,
    ]),
  );
  const modernWaterZoneIds = waterAssetManifest.placementPlan.modernZones.map(
    (entry) => Number(entry.modernZoneId),
  );
  const zone599WaterNifs =
    waterAssetManifest.placementPlan.modernZones.find(
      (entry) => Number(entry.modernZoneId) === 599,
    )?.nifIds || [];
  const runtimeIntegration = waterAssetManifest.placementPlan.runtimeIntegration;

  const waterSummary = {
    packages: waterAssetManifest.packages.length,
    packageEntries,
    sourceEntries: waterAssetManifest.inputs.length,
    nifs: waterAssetManifest.nifs.length,
    archivedNifs: waterAssetManifest.nifs.length,
    scenes: waterScenes.length,
    sourcePngs: waterAssetManifest.textures.length,
    sourceDds: waterAssetManifest.textures.length,
    runtimeTextures: waterAssetManifest.textures.length,
    referencedTextures: referencedTextureIds.size,
    unreferencedTextures:
      waterAssetManifest.textures.length - referencedTextureIds.size,
    missingSourceEntries: 0,
    unresolvedTextureRefs: unresolvedTextureRefs.length,
    sourceNifBytes: waterSourceNifBytes,
    sourcePngBytes: waterSourcePngBytes,
    sourceDdsBytes: waterSourceDdsBytes,
    runtimeTextureBytes,
    pngUniqueHashes: new Set(
      waterAssetManifest.textures.map((texture) => texture.png.sha256),
    ).size,
    ddsUniqueHashes: new Set(
      waterAssetManifest.textures.map((texture) => texture.dds.sha256),
    ).size,
    texturesWithTrnsChunk: waterAssetManifest.textures.filter(
      (texture) => texture.hasTrnsChunk,
    ).length,
    blocks: nifSummaryTotals.blockCount,
    parsedBlocks: nifSummaryTotals.parsedBlockCount,
    unresolvedBlockCount: nifSummaryTotals.unresolvedBlockCount,
    shapes: nifSummaryTotals.shapeCount,
    meshShapes: nifSummaryTotals.meshShapeCount,
    particleShapes: nifSummaryTotals.particleShapeCount,
    vertices: nifSummaryTotals.vertexCount,
    meshVertices: nifSummaryTotals.meshVertexCount,
    particleVertices: nifSummaryTotals.particleVertexCount,
    triangles: nifSummaryTotals.triangleCount,
    materialBlocks: nifSummaryTotals.materialBlockCount,
    alphaPropertyBlocks: nifSummaryTotals.alphaPropertyBlockCount,
    textureSourceBlocks: nifSummaryTotals.textureSourceBlockCount,
    textureSlots: {
      base: baseSlots,
      detail: detailSlots,
      baseUv0,
      baseUv1,
      detailUv1,
      total: totalSlots,
    },
    uvControllers: nifSummaryTotals.uvControllerCount,
    uvSetBindingsMatched: nifSummaryTotals.uvControllerCount,
    morphControllers: nifSummaryTotals.morphControllerCount,
    keyframeControllers: nifSummaryTotals.keyframeControllerCount,
    keyframeDataBlocks:
      nifSummaryTotals.keyframeDataStaticCount +
      nifSummaryTotals.keyframeDataAnimatedCount,
    keyframeDataStatic: nifSummaryTotals.keyframeDataStaticCount,
    keyframeDataAnimated: nifSummaryTotals.keyframeDataAnimatedCount,
    particleSystemControllers: nifSummaryTotals.particleSystemCount,
    placementFamilies: waterAssetManifest.placementPlan.families.length,
    placementModernZones: modernWaterZoneIds.length,
    materialArrayCount,
  };

  check('water', 'water.asset-summary-recomputed', waterSummary.packages === 3 && waterSummary.packageEntries === 103 && waterSummary.sourceEntries === 103 && waterSummary.nifs === 27 && waterSummary.archivedNifs === 27 && waterSummary.scenes === 27 && waterSummary.sourcePngs === 38 && waterSummary.sourceDds === 38 && waterSummary.runtimeTextures === 38 && waterSummary.referencedTextures === 38 && waterSummary.unreferencedTextures === 0 && waterSummary.unresolvedTextureRefs === 0, {
    packages: waterSummary.packages,
    entries: waterSummary.packageEntries,
    nifs: waterSummary.nifs,
    textures: waterSummary.runtimeTextures,
  });
  check('water', 'water.asset-byte-totals', waterSourceNifBytes === 7198188 && waterSourcePngBytes === 265284 && waterSourceDdsBytes === 819536 && runtimeTextureBytes === 265284 && waterSummary.pngUniqueHashes === 9 && waterSummary.ddsUniqueHashes === 10 && waterSummary.texturesWithTrnsChunk === 5, {
    nif: waterSourceNifBytes,
    png: waterSourcePngBytes,
    dds: waterSourceDdsBytes,
    runtimePng: runtimeTextureBytes,
  });
  check('water', 'water.nif-block-and-geometry-totals', nifSummaryTotals.blockCount === 2161 && nifSummaryTotals.parsedBlockCount === 2089 && nifSummaryTotals.unresolvedBlockCount === 72 && nifSummaryTotals.shapeCount === 229 && nifSummaryTotals.meshShapeCount === 219 && nifSummaryTotals.particleShapeCount === 10 && nifSummaryTotals.vertexCount === 108963 && nifSummaryTotals.meshVertexCount === 50866 && nifSummaryTotals.particleVertexCount === 58097 && nifSummaryTotals.triangleCount === 90726, nifSummaryTotals);
  check('water', 'water.material-controller-and-slot-totals', nifSummaryTotals.materialBlockCount === 42 && nifSummaryTotals.alphaPropertyBlockCount === 30 && nifSummaryTotals.textureSourceBlockCount === 63 && totalSlots === 417 && baseSlots === 229 && detailSlots === 188 && baseUv0 === 213 && baseUv1 === 16 && detailUv1 === 188 && nifSummaryTotals.uvControllerCount === 407 && nifSummaryTotals.morphControllerCount === 1 && nifSummaryTotals.keyframeControllerCount === 52 && nifSummaryTotals.keyframeDataStaticCount === 52 && nifSummaryTotals.keyframeDataAnimatedCount === 0 && nifSummaryTotals.particleSystemCount === 10, waterSummary.textureSlots);
  check('water', 'water.family-and-runtime-integration', sameArray(Object.keys(familyCounts).map(Number), [1, 2, 3, 4, 5]) && sameArray(Object.values(familyCounts), [5, 5, 5, 8, 4]) && sameArray(modernWaterZoneIds, [199, 299, 399, 410, 499, 599]) && sameArray(zone599WaterNifs, ['w500', 'w501', 'w502', 'w503']) && runtimeIntegration.rendererWired === false && runtimeIntegration.collisionWired === false && runtimeIntegration.swimmingWired === false && runtimeIntegration.serverWaterEntities === false, {
    familyCounts,
    zone599WaterNifs,
    runtimeIntegration,
  });

  // Patrol-water censuses: legacy E94 direct rows versus E103-corrected reverse rows.
  const patrolPathByKey = new Map(
    patrolArchive.paths.map((patrolPath) => [
      `${patrolPath.zoneId}:${patrolPath.patrolPathId}`,
      patrolPath,
    ]),
  );
  const patrolReferenceCounts = new Map();
  for (const group of contentArchive.spawnGroups) {
    const patrolPathId = Number(group.patrolPathId);
    if (patrolPathId === 0) continue;
    const key = `${Number(group.zoneId)}:${patrolPathId}`;
    patrolReferenceCounts.set(
      key,
      (patrolReferenceCounts.get(key) || 0) + 1,
    );
  }
  const referencedPatrolPaths = [...patrolReferenceCounts.entries()]
    .filter(([key]) => patrolPathByKey.has(key))
    .map(([key, referenceCount]) => ({
      key,
      referenceCount,
      patrolPath: patrolPathByKey.get(key),
    }))
    .sort(
      (left, right) =>
        Number(left.patrolPath.zoneId) - Number(right.patrolPath.zoneId) ||
        Number(left.patrolPath.patrolPathId) -
          Number(right.patrolPath.patrolPathId),
    );
  const tinfoBufferByZone = new Map(
    tinfoInventory.files.map((file) => [
      file.zoneId,
      fs.readFileSync(path.join(zonedDir, file.fileName)),
    ]),
  );
  const tinfoFileByZone = new Map(
    tinfoInventory.files.map((file) => [file.zoneId, file]),
  );

  function evaluatePatrolWater(mode) {
    const paths = [];
    const nodeKeys = new Set();
    const allNodes = [];
    for (const { patrolPath, referenceCount } of referencedPatrolPaths) {
      const zoneId = Number(patrolPath.zoneId);
      const zone = zoneDataById.get(zoneId);
      const tinfoFile = tinfoFileByZone.get(zoneId);
      const buffer = tinfoBufferByZone.get(zoneId);
      if (!zone || !tinfoFile || !buffer) continue;
      const bounds = zone.bounds;
      const xRes = Math.round((bounds.width / 1.5625) / 5);
      const yRes = Math.round((bounds.height / 1.5625) / 5);
      const waterNodes = [];
      for (const node of patrolPath.nodes) {
        let ix;
        let iy;
        let fileRow;
        if (mode === 'legacyRawRowDirect') {
          ix = Math.trunc(
            0.5 +
              ((node.x - 3.90625 - bounds.minX) * xRes) / bounds.width,
          );
          iy = Math.trunc(
            0.5 +
              ((node.y - 3.90625 - bounds.minY) * yRes) / bounds.height,
          );
          fileRow = iy;
        } else {
          const localX = node.x - bounds.minX;
          const localY = node.y - bounds.minY;
          ix = roundHalfEven((localX * xRes) / bounds.width);
          iy = roundHalfEven((localY * yRes) / bounds.height);
          fileRow = yRes - 1 - iy;
        }
        if (
          ix < 0 ||
          ix >= xRes ||
          iy < 0 ||
          iy >= yRes ||
          fileRow < 0 ||
          fileRow >= yRes
        ) {
          continue;
        }
        const rawByte = buffer[fileRow * xRes + ix];
        if ((rawByte & 7) !== 5) continue;
        const waterNode = {
          zoneId,
          patrolPathId: Number(patrolPath.patrolPathId),
          serial: node.serial,
          x: node.x,
          y: node.y,
          z: node.z,
          tileX: ix,
          tileY: iy,
          fileRow,
          rawByte,
        };
        waterNodes.push(waterNode);
        allNodes.push(waterNode);
        nodeKeys.add(`${zoneId}:${patrolPath.patrolPathId}:${node.serial}`);
      }
      if (waterNodes.length > 0) {
        paths.push({
          zoneId,
          patrolPathId: Number(patrolPath.patrolPathId),
          referenceCount,
          nodeCount: patrolPath.nodes.length,
          waterNodeCount: waterNodes.length,
          waterSerials: waterNodes.map((node) => node.serial),
          waterZRange: [
            Math.min(...waterNodes.map((node) => node.z)),
            Math.max(...waterNodes.map((node) => node.z)),
          ],
        });
      }
    }
    return {
      nodeCount: allNodes.length,
      pathCount: paths.length,
      zones: [
        ...new Set(allNodes.map((node) => node.zoneId)),
      ].sort((left, right) => left - right),
      paths,
      nodeKeys,
      nodes: allNodes,
    };
  }

  const legacyRawRowDirectCensus = evaluatePatrolWater('legacyRawRowDirect');
  const e103ReverseRowRecomputation = evaluatePatrolWater('e103ReverseRow');
  const baselineNodeKeys = new Set(
    e94PatrolWater.currentWebWaterBaseline.paths.flatMap((entry) =>
      entry.waterNodes.map(
        (node) =>
          `${node.zoneId}:${node.patrolPathId}:${node.serial}`,
      ),
    ),
  );
  const legacyNodeKeys = legacyRawRowDirectCensus.nodeKeys;
  const reverseNodeKeys = e103ReverseRowRecomputation.nodeKeys;
  const legacyVsReverseShared = [...legacyNodeKeys].filter((key) =>
    reverseNodeKeys.has(key),
  ).length;
  const exactBaselineNodeSetMatch = sameSet(
    reverseNodeKeys,
    baselineNodeKeys,
  );

  check('water', 'water.patrol-reference-join', patrolReferenceCounts.size === 184 && referencedPatrolPaths.length === 184 && [...patrolReferenceCounts.values()].reduce((sum, count) => sum + count, 0) === 190, {
    uniqueReferencedPaths: patrolReferenceCounts.size,
    matchedPaths: referencedPatrolPaths.length,
  });
  check('water', 'water.e94-legacy-raw-row-census', legacyRawRowDirectCensus.nodeCount === 43 && legacyRawRowDirectCensus.pathCount === 8 && sameArray(legacyRawRowDirectCensus.zones, [399, 599]) && e94PatrolWater.serviceWaterCensus.nodeCount === 43 && e94PatrolWater.serviceWaterCensus.pathCount === 8, {
    nodes: legacyRawRowDirectCensus.nodeCount,
    paths: legacyRawRowDirectCensus.pathCount,
    zones: legacyRawRowDirectCensus.zones,
  });
  check('water', 'water.e103-reverse-row-recomputation', e103ReverseRowRecomputation.nodeCount === 22 && e103ReverseRowRecomputation.pathCount === 4 && sameArray(e103ReverseRowRecomputation.zones, [199, 399]), {
    nodes: e103ReverseRowRecomputation.nodeCount,
    paths: e103ReverseRowRecomputation.pathCount,
    zones: e103ReverseRowRecomputation.zones,
  });
  check('water', 'water.reverse-matches-web-baseline', e94PatrolWater.currentWebWaterBaseline.nodeCount === 22 && e94PatrolWater.currentWebWaterBaseline.pathCount === 4 && exactBaselineNodeSetMatch, {
    baselineNodes: e94PatrolWater.currentWebWaterBaseline.nodeCount,
    baselinePaths: e94PatrolWater.currentWebWaterBaseline.pathCount,
    exactNodeSetMatch: exactBaselineNodeSetMatch,
  });
  check('water', 'water.legacy-classification-invalidated', legacyVsReverseShared === 0 && e103.serverProtocol.rowOrder.includes('file row 0 is stored in tm[ti_yres-1]') && e110Tinfo.lifecycle.readZoneTinfo.fileRowToMemoryRow === 'memoryRow = ti_yres - 1 - fileRow', {
    legacyNodes: legacyRawRowDirectCensus.nodeCount,
    reverseNodes: e103ReverseRowRecomputation.nodeCount,
    sharedNodes: legacyVsReverseShared,
    rowOrder: e103.serverProtocol.rowOrder,
  });

  const waterCensusOutput = {
    legacyRawRowDirectCensus: {
      semantics:
        'Legacy E94 simulation used server coordinate formula but indexed raw tinfo rows directly.',
      nodeCount: legacyRawRowDirectCensus.nodeCount,
      pathCount: legacyRawRowDirectCensus.pathCount,
      zones: legacyRawRowDirectCensus.zones,
      paths: legacyRawRowDirectCensus.paths,
      waterNodeKeys: [...legacyRawRowDirectCensus.nodeKeys],
    },
    e103ReverseRowRecomputation: {
      semantics:
        'Re-evaluated with the Web half-even tile mapping and E103-proven memory row reversal (fileRow = yRes - 1 - tileY).',
      nodeCount: e103ReverseRowRecomputation.nodeCount,
      pathCount: e103ReverseRowRecomputation.pathCount,
      zones: e103ReverseRowRecomputation.zones,
      paths: e103ReverseRowRecomputation.paths,
    },
    currentWebBaseline: {
      nodeCount: e94PatrolWater.currentWebWaterBaseline.nodeCount,
      pathCount: e94PatrolWater.currentWebWaterBaseline.pathCount,
      zones: e94PatrolWater.currentWebWaterBaseline.zones,
      exactNodeSetMatch: exactBaselineNodeSetMatch,
    },
    legacyClassificationInvalidatedByE103: true,
    legacyVsReverseSharedNodes: legacyVsReverseShared,
    waterPredicate: {
      cellFileBytes: 1,
      cellMemoryBytes: 4,
      memoryLayout: e110Tinfo.lifecycle.readZoneTinfo.cellMemoryLayout,
      rowOrder: e103.serverProtocol.rowOrder,
      waterPredicate: '(raw tinfo byte & 7) === 5',
      forbidBit7Separate: '(raw tinfo byte & 0x80) !== 0',
      dynamicBlockerByteSeparate: 'memory cell byte+2; independent from water low-three-bit predicate',
    },
    runtimeDisposition:
      'Static/row-order correction only; runtime swimming, north-south axis and server movement remain unobserved.',
  };

  const dynamicOutputCore = {
    schema: 'gayax-e116-dynamic-type4-water-contract-v1',
    evidenceId: 'E116',
    runtimeClaim: false,
    sourcePins: {
      objects: primaryPins.objects,
      content: primaryPins.content,
      environment: primaryPins.environment,
      clientMap: primaryPins.clientMap,
      patrolNodes: primaryPins.patrolNodes,
      specialsTable: primaryPins.specialsTable,
      waterAssets: primaryPins.waterAssets,
      e94PatrolWater: referencePins.e94PatrolWater,
      e94Linkmob: referencePins.e94Linkmob,
      e103Water: referencePins.e103Water,
      e110Tinfo: referencePins.e110Tinfo,
      e112DoorLinkmob: referencePins.e112DoorLinkmob,
    },
    dynamicObjects: {
      tableRows: {
        objects: objectArchive.objects.length,
        objectSpawns: objectArchive.objectSpawns.length,
        spawnGroups: objectArchive.spawnGroups.length,
        fullyMatchedJoinRows: fullyMatchedObjectRows,
      },
      missingObjectEdges,
      missingSpawnGroupEdges,
      failedEdges: missingObjectEdges + missingSpawnGroupEdges,
      failedRows: failedObjectRows,
      categoryCounts: categoryCountsOutput,
    },
    doors: {
      state170Writers: e112.doorState.state170Census.groups,
      tickRule: 'state 0x200 requires now - spawn+0x2c > 9 seconds, then writes 0x100',
      attackableCategories: e112.doorState.attackableObjectCategories.acceptedCategories,
      doorCategory11Attackable: false,
      clientRequest: {
        opcode: '0x8002',
        producer: '0x004502c0',
        callers: e112.clientDoorRequest.producer.callers,
        fieldLayout:
          'source spawn id at +8, target u16 at +10, 12-byte frame',
        optionalFieldDefect:
          '[this+0x14] == 0 leaves frame+0x06 unwritten while the 12-byte frame is still sent',
      },
      runtimeIngressObserved: false,
    },
    linkmob: {
      playable: {
        groups: playableLinkMobGroups.length,
        members: playableLinkMobMembers.length,
        zones: linkmobZoneSummary,
        memberCounts: linkmobMemberCounts,
        radiusCounts: linkmobRadiusCounts,
        territoryCounts: linkmobTerritoryCounts,
        orderCounts: linkmobOrderCounts,
        nonzeroPatrolPathGroups: 0,
        uniqueWeights: [
          ...new Set(playableLinkMobMembers.map((member) => Number(member.weight))),
        ].sort((left, right) => left - right),
      },
      allArchive: {
        groups: allArchiveLinkMobGroups.length,
        zones: new Set(
          allArchiveLinkMobGroups.map((group) => Number(group.ZoneID)),
        ).size,
      },
      archiveOrderMismatchExample: linkmobGroup1992492
        ? {
            groupId: 1992492,
            rawFlag: linkmobGroup1992492.linkMobFlag,
            archiveOrder: linkmobGroup1992492.mobs.map(
              (member) => member.npcSpawnId,
            ),
            runtimeOrder: [
              ...linkmobGroup1992492.mobs
                .map((member) => member.npcSpawnId)
                .sort((left, right) => left - right),
            ],
          }
        : null,
      runtimeContract: e94Linkmob.runtimeContract,
      helperCallCensus: e112.linkmobCallgraph.exhaustiveReferenceCensus,
    },
    eventTable: {
      mydBytes: e112.eventTable.files.myd.bytes,
      files: e112.eventTable.files,
      objectSpawnGroupRows: objectArchive.spawnGroups.length,
      objectSpawnGroupNonZeroEventIds: objectArchive.spawnGroups.filter(
        (row) => Number(row.EventID) !== 0,
      ).length,
      contentSpawnGroupRows: contentArchive.spawnGroups.length,
      contentSpawnGroupNonZeroEventIds: contentArchive.spawnGroups.filter(
        (row) => Number(row.eventId) !== 0,
      ).length,
      runtimeDispatchObserved: false,
    },
    type4Scatter: {
      modernZoneIds,
      modernSourceZoneIds,
      rawType4Total,
      modernRawType4,
      mappedType4,
      unresolvedType4,
      outOfBoundsType4,
      nonModernRawType4,
      modernRawType4BySourceZone: sortedNumericObjectFromMap(
        modernRawType4BySource,
      ),
      nonModernRawType4BySourceZone: sortedNumericObjectFromMap(
        nonModernRawType4BySource,
      ),
      mappedType4ByModernZone: sortedNumericObjectFromMap(
        mappedType4ByModern,
      ),
      unresolvedType4Rows,
      outOfBoundsType4Rows,
      specialsTable: {
        logicalLineCount: nonEmptySpecialsLines.length,
        recordCount: specialsRecords.length,
        idsContiguousFromZero: specialsIdsContiguous,
        fourthTokenLangCount: specialsFourthTokenLang,
        fourthTokenNonLang: specialsFourthNonLang,
        fourthTokenMissingCount: specialsFourthMissing.length,
        fourthTokenMissingIds: specialsFourthMissing,
      },
      runtimePlacementObserved: false,
    },
    terrainInventory: {
      tinfo: {
        ...tinfoInventory,
        formula:
          'xRes = round((width / 1.5625) / 5); yRes = round((height / 1.5625) / 5); bytes = xRes * yRes',
      },
      height: {
        ...heightInventory,
        formula:
          'xRes/yRes as tinfo; bytes = (xRes + 1) * (yRes + 1) * 2',
      },
    },
    patrolWaterCensus: waterCensusOutput,
    waterAssets: {
      summary: waterSummary,
      placement: {
        families: waterAssetManifest.placementPlan.families.map((family) => ({
          family: family.loaderFamily,
          nifIds: family.nifIds,
        })),
        modernWaterZoneIds,
        zone599WaterNifs,
        runtimeIntegration,
      },
      staticLimitations: [
        'NiParticleGrowFade present in 10 particle-related NIFs; no runtime evaluation.',
        'Morph controller count 1; runtime morph evaluation not observed.',
        'Collision, water level, swimming and movement-speed penalties remain unobserved.',
        'Renderer, collision, swimming and server water entities are all unwired in the manifest.',
      ],
      filePins: waterAssetPins,
      scenePins: waterAssetPins.filter((pin) => pin.assetType === 'scene'),
    },
  };

  // Runtime gates and acceptance catalog.
  const gateAsOf = GATE_AS_OF;
  const runtimeGatesCore = {
    schema: 'gayax-e116-runtime-gates-v1',
    evidenceId: 'E116',
    gateAsOf,
    status: 'blocked',
    liveSshObserved: false,
    runtimeClaim: false,
    historicalLogsOnly: true,
    sshGate: {
      host: 'test.gayax.com',
      resolvedChain: ['test.gayax.com', 'account.gayax.com', '192.168.150.128'],
      port: 22,
      result: 'connection-timeout',
      pingPacketLossPercent: 100,
      tcp22: 'timeout',
      localHypervisorObservation:
        'No vmware-vmx process observed; only vmware-authd, vmware-tray and vmware-usbarbitrator64.',
      recheckCommand:
        "ssh -o BatchMode=yes -o ConnectTimeout=8 test.gayax.com 'date -u; ps -ef | egrep \"accountd|gamed|zoned|mux|netd2\" | grep -v egrep; netstat -lnt | egrep \"(:36000|:37000|:38000|:44000|:45000|:46000|:46001|:48000|:48399)\"'",
    },
    gates: [
      {
        id: 'E116-G01',
        scope: 'portal-handoff-runtime',
        status: 'blocked',
        reason: 'SSH/TCP 22 timed out; no live processes or packets observed.',
        requiredEvidence: 'Live zoned/gamed/mux/client capture with ticket inventory before/after.',
      },
      {
        id: 'E116-G02',
        scope: 'reconnect-active-zone-runtime',
        status: 'blocked',
        reason: 'No live reconnect, zoning-state transition, queue loss or SQL finalization.',
        requiredEvidence: 'Fault-injected session teardown and handshake capture replay.',
      },
      {
        id: 'E116-G03',
        scope: 'dynamic-objects-doors-linkmob-event-runtime',
        status: 'blocked',
        reason: 'Only historical logs exist and contain zero door/barrier/linkmob/event/object markers.',
        requiredEvidence: 'Runtime ObjectSpawn/Event dispatch and AI traces.',
      },
      {
        id: 'E116-G04',
        scope: 'type4-scatter-runtime',
        status: 'blocked',
        reason: 'No runtime placement/resolution trace for type4 specials or unresolved model ids.',
        requiredEvidence: 'Client/server placement capture and specials resource resolution trace.',
      },
      {
        id: 'E116-G05',
        scope: 'tinfo-water-renderer-swim-runtime',
        status: 'blocked',
        reason: 'Row-order was statically corrected, but runtime axis, swimming and server movement are unobserved.',
        requiredEvidence: 'Live movement probes at known land/water cells plus renderer/collision validation.',
      },
    ],
    reconnectContract,
  };

  check('gates', 'gates.blocked-fail-closed', runtimeGatesCore.status === 'blocked' && runtimeGatesCore.liveSshObserved === false && runtimeGatesCore.runtimeClaim === false && runtimeGatesCore.historicalLogsOnly === true && runtimeGatesCore.gates.every((gate) => gate.status === 'blocked'), {
    status: runtimeGatesCore.status,
    gateCount: runtimeGatesCore.gates.length,
  });
  check('gates', 'gates.fixed-as-of', gateAsOf === '2026-12-18T16:27:11+08:00' && GENERATED_FOR_DATE === '2026-12-18', {
    generatedForDate: GENERATED_FOR_DATE,
    gateAsOf,
  });
  check('reconnect', 'reconnect.e94-linkmob-pin-consistency', e94Linkmob.playable.groups === playableLinkMobGroups.length && e94Linkmob.playable.members === playableLinkMobMembers.length && e94Linkmob.allArchive.groups === allArchiveLinkMobGroups.length, {
    playableGroups: e94Linkmob.playable.groups,
    playableMembers: e94Linkmob.playable.members,
    allArchiveGroups: e94Linkmob.allArchive.groups,
  });

  const residuals = [
    {
      id: 'E116-R01',
      grade: 'C/D',
      topic: 'portal/zone runtime',
      question:
        'zoneActive update order, live handoff timeout/retry, ticket decrement durability and final SQL writeback are unobserved.',
      nextStep:
        'Use an isolated server with before/after inventory snapshots and capture 0x005f/0x8001/0x8066/0xa003/0x0004.',
    },
    {
      id: 'E116-R02',
      grade: 'B/C',
      topic: 'reconnect state machine',
      question:
        'The 0x0004 handler writes state=4 only on result 0x0d; the success state=5 owner and raw ring-to-0x2f00 producer are unclosed.',
      nextStep:
        'Trace the 0x2f00 wrapper and session object around 0x45c380 under controlled packet replay.',
    },
    {
      id: 'E116-R03',
      grade: 'C/D',
      topic: 'tinfo lifecycle',
      question:
        'Post-open failure paths leave dangling, NULL, partial or uncleared tinfo state; runtime crash/read behavior was not observed.',
      nextStep:
        'Fault-inject fopen/outer-calloc/row-calloc/short-read against a disposable zone process.',
    },
    {
      id: 'E116-R04',
      grade: 'B/C',
      topic: 'dynamic objects/doors/Event',
      question:
        'Door ingress, 0x100/0x200 runtime transition, Event/table dispatch and the two failed join rows are not runtime-verified.',
      nextStep:
        'Capture 0x8002 requests and examine whether frame+0x06 uninitialized bytes reach server behavior.',
    },
    {
      id: 'E116-R05',
      grade: 'B/C',
      topic: 'LinkMob AI',
      question:
        'Three LinkMob helper functions have zero direct/literal references across four deployed ELFs; indirect/runtime callers remain unproven.',
      nextStep:
        'Instrument indirect tables and record heartbeat/goal/help transitions in a live zone.',
    },
    {
      id: 'E116-R06',
      grade: 'B/C',
      topic: 'type4 scatter',
      question:
        'Eight 199/source100 model references 107..100 remain unresolved; 64 non-modern rows and runtime rendering/placement are unobserved.',
      nextStep:
        'Audit external specials resources and trace client/server type4 resolution at runtime.',
    },
    {
      id: 'E116-R07',
      grade: 'B/C',
      topic: 'water',
      question:
        'E103 proves reversed memory row order, invalidating E94 raw-row 43/8; runtime axis, swimming, collision, speed penalties and particle/morph evaluation remain open.',
      nextStep:
        'Probe known land/water coordinates in an isolated live session and reconcile client terrain rows with server movement.',
    },
    {
      id: 'E116-R08',
      grade: 'C/D',
      topic: 'historical logs',
      question:
        'Syslog corpus is historical-only and contains zero object/event/type4/water/door/LinkMob markers.',
      nextStep:
        'Collect fresh logs plus packet captures from a reachable live instance, never by relabeling historical logs.',
    },
    {
      id: 'E116-R09',
      grade: 'D',
      topic: 'live gate',
      question:
        'The observed test host was unreachable on TCP 22 and no vmware-vmx runtime was present locally.',
      nextStep:
        'Restore the isolated host/VM and re-run the read-only SSH gate before any runtime claim.',
    },
  ];

  const acceptanceCore = {
    schema: 'gayax-e116-acceptance-catalog-v1',
    evidenceId: 'E116',
    runtimeClaim: false,
    status: 'static-and-historical-complete-runtime-blocked',
    staticAcceptance: [
      {
        id: 'E116-AC01',
        scope: 'active-zone graph and portal transaction contract',
        status: 'static-passed',
        evidence: [
          '17 active zones / 34 directed / 17 undirected; 410 isolated',
          'ZPID112 199->599 and ZPID111 599->199 checks and landings verified',
          '499/410 combined containment and safepoint whitelist verified',
        ],
        runtimeClosure: false,
      },
      {
        id: 'E116-AC02',
        scope: 'reconnect and active-zone contract with E110 correction',
        status: 'static-passed-with-open-state-owner',
        evidence: [
          'E97 629/629 pinned checks and timing/rent/disconnect order',
          'E110 0x0004 failure state=4 correction, 0x005f host/port/timeout and 0x49e160 stub',
          'raw ring-to-0x2f00 producer remains unclosed',
        ],
        runtimeClosure: false,
      },
      {
        id: 'E116-AC03',
        scope: 'dynamic objects, door, LinkMob, Event and type4 data/static contract',
        status: 'static-passed-with-runtime-gaps',
        evidence: [
          'Object join 2376/2378 with 3 failed edges over 2 rows',
          'Playable LinkMob 98 groups / 313 members; archive 196 groups',
          'type4 raw 1147, modern 1083 = 1075 mapped + 8 unresolved',
          'Event MYD 0 bytes and all EventID fields zero',
        ],
        runtimeClosure: false,
      },
      {
        id: 'E116-AC04',
        scope: 'water inventory, row-order correction and service-water census',
        status: 'static-passed-runtime-caveated',
        evidence: [
          'tinfo 51 files / missing 120,220,320,520; height 53 files / missing 120,520',
          'Legacy E94 raw-row census 43/8 retained as an explicit legacy result',
          'E103 reverse-row recomputation 22/4 matches Web baseline with zero legacy overlap',
          'Water assets 27 NIFs / 38 PNG / 38 DDS fully referenced; renderer/collision/swimming unwired',
        ],
        runtimeClosure: false,
      },
      {
        id: 'E116-AC05',
        scope: 'historical syslog evidence audit',
        status: 'historical-passed-not-live',
        evidence: [
          '114 files / 103,435,037 bytes re-hashed in sorted order',
          'Startup/upstream/tinfo mismatch/zone flow counts recomputed',
          'Dynamic object and water keyword counts are zero',
        ],
        runtimeClosure: false,
      },
      {
        id: 'E116-AC06',
        scope: 'deterministic verifier and artifact round-trip',
        status: 'passed-at-write-and-default-verify',
        evidence: [
          '--write writes seven JSON artifacts; default mode recomputes and compares bytes',
          'Directory is asserted to contain exactly the prescribed seven files',
        ],
        runtimeClosure: false,
      },
      {
        id: 'E116-AC07',
        scope: 'live SSH gate',
        status: 'blocked',
        evidence: ['TCP 22 timeout, 100% ping loss, no local vmware-vmx process'],
        runtimeClosure: false,
      },
    ],
    openAcceptanceTargets: [
      {
        id: 'E116-AT01',
        requirement:
          'A successful live portal ticket transaction has durable before/after inventory semantics and no hidden refund.',
        verification:
          'Capture DB state before/after with qty=1, qty>1, insufficient ticket and mid-handoff disconnect.',
        status: 'blocked',
      },
      {
        id: 'E116-AT02',
        requirement:
          'Reconnect state progression and success state owner are demonstrated end to end.',
        verification:
          'Replay complete 0x0004/0x005f frames through raw queue and assert client session state plus server timeouts.',
        status: 'blocked',
      },
      {
        id: 'E116-AT03',
        requirement:
          'Door request, Event dispatch, LinkMob AI and type4 specials execute with observed server/client effects.',
        verification:
          'Record 0x8002 ingress, object/Event dispatch, LinkMob help routes and type4 placement traces.',
        status: 'blocked',
      },
      {
        id: 'E116-AT04',
        requirement:
          'Water grid orientation, swimming, collision and movement penalty match the validated server model.',
        verification:
          'Probe known cells on all four axes with terrain-height anchors and compare client/server movement.',
        status: 'blocked',
      },
      {
        id: 'E116-AT05',
        requirement:
          'Historical-only logs are retired from runtime claims and replaced by dated live captures.',
        verification:
          'Re-run read-only SSH gate, collect fresh process/network/log evidence and attach capture digests.',
        status: 'blocked',
      },
    ],
    runtimeGates: runtimeGatesCore.gates,
    residuals,
    productRuntimeModified: false,
    sharedIndexesModified: false,
    gitOrGithubMutated: false,
  };

  check('catalog', 'catalog.acceptance-targets-fail-closed', acceptanceCore.openAcceptanceTargets.every((target) => target.status === 'blocked') && acceptanceCore.staticAcceptance.every((entry) => entry.runtimeClosure === false) && acceptanceCore.productRuntimeModified === false, {
    staticItems: acceptanceCore.staticAcceptance.length,
    blockedTargets: acceptanceCore.openAcceptanceTargets.length,
    residuals: residuals.length,
  });

  const allFailedBeforeSerialization = checks.filter((entry) => !entry.passed);
  if (allFailedBeforeSerialization.length > 0) {
    console.error(
      `E116 verification failed (${allFailedBeforeSerialization.length}):`,
    );
    for (const failure of allFailedBeforeSerialization) {
      console.error(`- ${failure.id}: ${failure.detail}`);
    }
    process.exitCode = 1;
    return;
  }

  function attachVerification(core, group) {
    const local = moduleChecks[group];
    return {
      ...core,
      generatedForDate: GENERATED_FOR_DATE,
      runtimeClaim: false,
      verification: {
        total: local.length,
        passed: local.filter((entry) => entry.passed).length,
        failed: local.filter((entry) => !entry.passed).length,
        checks: local,
      },
    };
  }

  const runtimeGatesOutput = attachVerification(runtimeGatesCore, 'gates');
  const gateAndReconnectChecks = [
    ...moduleChecks.gates,
    ...moduleChecks.reconnect,
  ];
  runtimeGatesOutput.verification = {
    total: gateAndReconnectChecks.length,
    passed: gateAndReconnectChecks.filter((entry) => entry.passed).length,
    failed: gateAndReconnectChecks.filter((entry) => !entry.passed).length,
    checks: gateAndReconnectChecks,
  };
  const portalOutput = attachVerification(portalOutputCore, 'portal');
  const historyOutput = attachVerification(historyOutputCore, 'history');
  const dynamicOutput = {
    ...attachVerification(
      {
        ...dynamicOutputCore,
        patrolWaterCensus: waterCensusOutput,
      },
      'water',
    ),
  };
  // Merge reconverged water checks into dynamic output without changing static core.
  dynamicOutput.verification = {
    total: [...moduleChecks.water, ...moduleChecks.dynamic].length,
    passed: [...moduleChecks.water, ...moduleChecks.dynamic].filter(
      (entry) => entry.passed,
    ).length,
    failed: [...moduleChecks.water, ...moduleChecks.dynamic].filter(
      (entry) => !entry.passed,
    ).length,
    checks: [...moduleChecks.dynamic, ...moduleChecks.water],
  };
  const acceptanceOutput = attachVerification(acceptanceCore, 'catalog');

  const moduleOutputs = [
    ['runtime-gates.json', runtimeGatesOutput],
    ['portal-zone-contract.json', portalOutput],
    ['local-history-runtime-evidence.json', historyOutput],
    ['dynamic-type4-water-contract.json', dynamicOutput],
    ['acceptance-catalog.json', acceptanceOutput],
  ];
  const moduleBuffers = new Map();
  const moduleDigests = [];
  for (const [fileName, value] of moduleOutputs) {
    const buffer = Buffer.from(stableJson(value), 'utf8');
    moduleBuffers.set(fileName, buffer);
    moduleDigests.push({
      fileName,
      bytes: buffer.length,
      sha256: sha256(buffer),
    });
  }

  const checksSummary = {
    total: checks.length,
    passed: checks.filter((entry) => entry.passed).length,
    failed: checks.filter((entry) => !entry.passed).length,
    byGroup: Object.fromEntries(
      Object.entries(moduleChecks).map(([group, entries]) => [
        group,
        {
          total: entries.length,
          passed: entries.filter((entry) => entry.passed).length,
          failed: entries.filter((entry) => !entry.passed).length,
        },
      ]),
    ),
  };

  const evidenceOutput = {
    schema: 'gayax-e116-world-runtime-evidence-v1',
    evidenceId: 'E116',
    generatedForDate: GENERATED_FOR_DATE,
    gateAsOf,
    status: 'blocked',
    liveSshObserved: false,
    runtimeClaim: false,
    historicalLogsOnly: true,
    script: {
      logicalPath: 'gayax-web/scripts/verify-e116-world-runtime.mjs',
      bytes: fs.statSync(scriptPath).size,
      sha256: sha256(fs.readFileSync(scriptPath)),
    },
    inputs: {
      primary: primaryPins,
      references: referencePins,
      binaries: binaryPins,
      waterAssetFiles: {
        count: waterAssetPins.length,
        allBytesAndSha256MatchedManifest: waterAssetPinChecksPassed,
        aggregateSha256: sha256(
          waterAssetPins
            .map((pin) => `${pin.logicalPath}\0${pin.bytes}\0${pin.sha256}\n`)
            .sort()
            .join(''),
        ),
      },
      tinfo: {
        fileCount: tinfoInventory.aggregate.fileCount,
        totalBytes: tinfoInventory.aggregate.totalBytes,
        aggregateSha256: tinfoInventory.aggregate.sha256,
      },
      height: {
        fileCount: heightInventory.aggregate.fileCount,
        totalBytes: heightInventory.aggregate.totalBytes,
        aggregateSha256: heightInventory.aggregate.sha256,
      },
      syslog: {
        fileCount: historyOutput.corpus.fileCount,
        totalBytes: historyOutput.corpus.totalBytes,
        aggregateSha256: historyOutput.corpus.aggregateSha256,
      },
    },
    artifacts: {
      modules: moduleDigests,
      evidence: 'self-hash is recorded in manifest.json',
      manifest: 'lists itself by prescribed filename but excludes a self-referential digest',
    },
    summary: {
      activeZones: activeZoneIds.length,
      portalEdges: edge112
        ? {
            zpid112: `${edge112.fromZoneId}->${edge112.toZoneId}`,
            zpid111: `${edge111.fromZoneId}->${edge111.toZoneId}`,
          }
        : null,
      objectJoinRows: {
        full: fullyMatchedObjectRows,
        failed: failedObjectRows.length,
        failedEdges: missingObjectEdges + missingSpawnGroupEdges,
      },
      linkmobPlayable: {
        groups: playableLinkMobGroups.length,
        members: playableLinkMobMembers.length,
      },
      type4: {
        raw: rawType4Total,
        modern: modernRawType4,
        mapped: mappedType4,
        unresolved: unresolvedType4,
        nonModern: nonModernRawType4,
      },
      water: {
        legacyRawRowDirect: {
          nodes: legacyRawRowDirectCensus.nodeCount,
          paths: legacyRawRowDirectCensus.pathCount,
        },
        e103ReverseRow: {
          nodes: e103ReverseRowRecomputation.nodeCount,
          paths: e103ReverseRowRecomputation.pathCount,
        },
        currentWebBaseline: {
          nodes: e94PatrolWater.currentWebWaterBaseline.nodeCount,
          paths: e94PatrolWater.currentWebWaterBaseline.pathCount,
        },
        legacyInvalidated: true,
      },
      historicalLogs: {
        files: historyOutput.corpus.fileCount,
        bytes: historyOutput.corpus.totalBytes,
        mismatchRows: totalMismatches,
      },
    },
    residuals,
    checks: {
      ...checksSummary,
      detail: checks,
    },
    readonlyBoundary: {
      networkAccess: false,
      processesStarted: false,
      originalServerMutated: false,
      databaseAccessed: false,
      productRuntimeModified: false,
      sharedIndexesModified: false,
      gitOrGithubMutated: false,
      guiUsed: false,
    },
    rerun: {
      write:
        'node gayax-web/scripts/verify-e116-world-runtime.mjs --write',
      verify:
        'node gayax-web/scripts/verify-e116-world-runtime.mjs',
      serverRootOverride: 'GAYAX_E116_SERVER_ROOT',
    },
  };
  const evidenceBuffer = Buffer.from(stableJson(evidenceOutput), 'utf8');

  const scriptPin = {
    logicalPath: 'gayax-web/scripts/verify-e116-world-runtime.mjs',
    bytes: fs.statSync(scriptPath).size,
    sha256: sha256(fs.readFileSync(scriptPath)),
  };
  const artifactDigests = [
    ...moduleDigests,
    {
      fileName: 'evidence.json',
      bytes: evidenceBuffer.length,
      sha256: sha256(evidenceBuffer),
    },
  ];

  const auxiliaryInputs = {
    tinfo: {
      directoryLogicalPath: 'server/home/game/newworld/zoned',
      hashRule: tinfoInventory.aggregate.hashRule,
      aggregate: tinfoInventory.aggregate,
      files: tinfoInventory.files.map((file) => ({
        logicalPath: file.logicalPath,
        bytes: file.bytes,
        sha256: file.sha256,
        fileName: file.fileName,
        zoneId: file.zoneId,
      })),
    },
    height: {
      directoryLogicalPath: 'server/home/game/newworld/zoned',
      hashRule: heightInventory.aggregate.hashRule,
      aggregate: heightInventory.aggregate,
      files: heightInventory.files.map((file) => ({
        logicalPath: file.logicalPath,
        bytes: file.bytes,
        sha256: file.sha256,
        fileName: file.fileName,
        zoneId: file.zoneId,
      })),
    },
    syslog: {
      directoryLogicalPath: 'server/home/game/newworld/zoned',
      hashRule: historyOutput.corpus.hashRule,
      aggregate: {
        fileCount: historyOutput.corpus.fileCount,
        totalBytes: historyOutput.corpus.totalBytes,
        sha256: historyOutput.corpus.aggregateSha256,
      },
      files: logPins,
    },
    waterAssetFiles: waterAssetPins,
  };

  const manifestOutput = {
    schema: 'gayax-e116-world-runtime-manifest-v1',
    evidenceId: 'E116',
    generatedForDate: GENERATED_FOR_DATE,
    gateAsOf,
    status: runtimeGatesCore.status,
    liveSshObserved: false,
    runtimeClaim: false,
    historicalLogsOnly: true,
    prescribedFiles: OUTPUT_FILES,
    artifactSet: {
      fileCount: OUTPUT_FILES.length,
      manifestSelfHashPolicy:
        'manifest.json is named in prescribedFiles and excludes only its own digest to avoid a self-referential hash.',
      artifacts: artifactDigests,
    },
    script: scriptPin,
    inputs: {
      primary: primaryPins,
      references: referencePins,
      binaries: binaryPins,
      auxiliary: auxiliaryInputs,
    },
    summary: evidenceOutput.summary,
    checks: checksSummary,
    residuals: residuals.map((residual) => residual.id),
    rerunCommand:
      'node gayax-web/scripts/verify-e116-world-runtime.mjs --write',
    verifyCommand:
      'node gayax-web/scripts/verify-e116-world-runtime.mjs',
    serverRootEnv: 'GAYAX_E116_SERVER_ROOT',
  };
  const manifestBuffer = Buffer.from(stableJson(manifestOutput), 'utf8');

  const finalBuffers = new Map([
    ...moduleBuffers.entries(),
    ['evidence.json', evidenceBuffer],
    ['manifest.json', manifestBuffer],
  ]);

  const prescribedSet = new Set(OUTPUT_FILES);
  function assertExactDirectory() {
    const entries = fs.readdirSync(outputDir);
    const extraneous = entries.filter(
      (name) => !prescribedSet.has(name),
    );
    const missing = OUTPUT_FILES.filter(
      (name) => !entries.includes(name),
    );
    if (extraneous.length > 0) {
      throw new Error(
        `Output directory contains extraneous entries: ${extraneous.join(', ')}`,
      );
    }
    if (missing.length > 0) {
      throw new Error(
        `Output directory is missing prescribed files: ${missing.join(', ')}`,
      );
    }
  }

  if (writeMode) {
    if (fs.existsSync(outputDir)) {
      const entries = fs.readdirSync(outputDir);
      const extraneous = entries.filter(
        (name) => !prescribedSet.has(name),
      );
      if (extraneous.length > 0) {
        throw new Error(
          `Refusing to write into directory with extraneous entries: ${extraneous.join(', ')}`,
        );
      }
    } else {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    for (const fileName of OUTPUT_FILES) {
      fs.writeFileSync(
        path.join(outputDir, fileName),
        finalBuffers.get(fileName),
      );
    }
  }

  if (!fs.existsSync(outputDir)) {
    throw new Error(
      `Output directory does not exist; run with --write first: ${outputDir}`,
    );
  }
  assertExactDirectory();
  for (const fileName of OUTPUT_FILES) {
    const actual = fs.readFileSync(path.join(outputDir, fileName));
    const expected = finalBuffers.get(fileName);
    if (!actual.equals(expected)) {
      throw new Error(
        `Byte mismatch for ${fileName}: actual=${actual.length}/${sha256(actual)} expected=${expected.length}/${sha256(expected)}`,
      );
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'verify',
        outputDirectory: outputDir,
        artifactCount: OUTPUT_FILES.length,
        checkSummary: checksSummary,
        artifacts: [
          ...artifactDigests,
          {
            fileName: 'manifest.json',
            bytes: manifestBuffer.length,
            sha256: sha256(manifestBuffer),
          },
        ],
        runtimeGate: {
          status: runtimeGatesCore.status,
          liveSshObserved: false,
          runtimeClaim: false,
          historicalLogsOnly: true,
        },
      },
      null,
      2,
    ),
  );
}

await main();
