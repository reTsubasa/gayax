import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archivePath = path.join(projectRoot, 'imports', 'gayax-patrol-nodes.json');

const EMPTY_ARCHIVE = {
  schemaVersion: 1,
  source: {
    database: null,
    table: 'PatrolNode',
    transport: null,
    descriptor: null,
    partition: null,
    files: {},
  },
  counts: {
    rows: 0,
    paths: 0,
    zones: 0,
  },
  references: {
    source: null,
    sourceSha256: null,
    spawnGroupReferences: 0,
    uniquePathKeys: 0,
    matchedSpawnGroups: 0,
    matchedPathKeys: 0,
    unmatchedPathKeys: [],
    unusedPaths: 0,
  },
  zones: [],
  paths: [],
};

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  Object.freeze(value);
  for (const child of Object.values(value)) {
    deepFreeze(child);
  }
  return value;
}

export const GAYAX_PATROL_NODES = deepFreeze(
  fs.existsSync(archivePath)
    ? JSON.parse(fs.readFileSync(archivePath, 'utf8'))
    : structuredClone(EMPTY_ARCHIVE),
);

function patrolKey(zoneId, patrolPathId) {
  const zone = Number(zoneId);
  const patrolPath = Number(patrolPathId);
  if (!Number.isSafeInteger(zone) || !Number.isSafeInteger(patrolPath)) {
    return null;
  }
  return `${zone}:${patrolPath}`;
}

const patrolPathByKey = new Map(
  GAYAX_PATROL_NODES.paths.map((entry) => [
    patrolKey(entry.zoneId, entry.patrolPathId),
    entry,
  ]),
);

export function listPatrolNodes(zoneId, patrolPathId) {
  const key = patrolKey(zoneId, patrolPathId);
  if (!key) {
    return [];
  }
  const pathEntry = patrolPathByKey.get(key);
  return pathEntry ? structuredClone(pathEntry.nodes) : [];
}

export function patrolSummary() {
  return structuredClone({
    schemaVersion: GAYAX_PATROL_NODES.schemaVersion,
    source: GAYAX_PATROL_NODES.source,
    counts: GAYAX_PATROL_NODES.counts,
    references: GAYAX_PATROL_NODES.references,
    zones: GAYAX_PATROL_NODES.zones,
  });
}
