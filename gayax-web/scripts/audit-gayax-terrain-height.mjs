import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  GAYAX_PLAYABLE_ZONE_IDS,
  listSpawnGroups,
} from '../src/game-data.js';
import {
  GAYAX_TERRAIN,
  getTerrain,
} from '../src/terrain.js';
import {
  auditSpawnTerrainAlignment,
  terrainHeightCapability,
} from '../src/terrain-height.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(
  projectRoot,
  'output',
  'terrain-height-authority-audit.json',
);

const zones = GAYAX_PLAYABLE_ZONE_IDS.map((zoneId) => {
  const terrain = getTerrain(zoneId);
  const groups = listSpawnGroups(zoneId);
  const capability = terrainHeightCapability(terrain);
  return {
    zoneId: String(zoneId),
    capability,
    spawnAlignment: capability.supported
      ? auditSpawnTerrainAlignment({
        terrain,
        spawnGroups: groups,
        zoneId,
      })
      : {
        zoneId: String(zoneId),
        terrainAvailable: false,
        terrainCollisionAvailable: false,
        groups: groups.length,
        groupsWithMobs: groups.filter((group) => (
          Array.isArray(group.mobs) && group.mobs.length > 0
        )).length,
        compared: 0,
        reason: capability.reason,
      },
  };
});

const report = {
  schema: 1,
  generatedAt: new Date().toISOString(),
  source: {
    terrainMetadata: 'imports/gayax-terrain.json',
    terrainZones: GAYAX_TERRAIN.zones.length,
    playableZones: GAYAX_PLAYABLE_ZONE_IDS.length,
    note:
      'Center-only spawn alignment audit. Large deltas must not be overwritten '
      + 'until relocate_spawn_on_tinfo and water-height rules are recovered.',
  },
  summary: {
    terrainZones: zones.filter((zone) => zone.spawnAlignment.terrainAvailable).length,
    missingTerrainZones: zones
      .filter((zone) => !zone.spawnAlignment.terrainAvailable)
      .map((zone) => zone.zoneId),
    comparedSpawnGroups: zones.reduce(
      (total, zone) => total + (zone.spawnAlignment.compared ?? 0),
      0,
    ),
    within1: zones.reduce(
      (total, zone) => total + (zone.spawnAlignment.within1 ?? 0),
      0,
    ),
    over100: zones.reduce(
      (total, zone) => total + (zone.spawnAlignment.overOutlierThreshold ?? 0),
      0,
    ),
  },
  zones,
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(`${outputPath}\n`);
