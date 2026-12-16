import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-client-terrain.json');

export const GAYAX_CLIENT_TERRAIN = fs.existsSync(metadataPath)
  ? JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
  : { schema: 1, format: {}, evidence: {}, zones: [], samples: {} };

export function listClientTerrain() {
  return GAYAX_CLIENT_TERRAIN.zones.map((zone) => ({ ...zone }));
}

function publicAtlas(atlas) {
  return {
    ...atlas,
    profiles: atlas.profiles.map((profile) => ({
      ...profile,
      asset: {
        ...profile.asset,
        url: `/api/client-terrain/assets/${profile.asset.key}.png`,
      },
    })),
  };
}

export function getClientTerrainSamples() {
  const samples = GAYAX_CLIENT_TERRAIN.samples || {};
  return Object.fromEntries(
    Object.entries(samples).map(([key, sample]) => [
      key,
      sample.atlas ? { ...sample, atlas: publicAtlas(sample.atlas) } : { ...sample },
    ]),
  );
}

export function getClientTerrainZone(zoneId) {
  return GAYAX_CLIENT_TERRAIN.zones.find(
    (zone) => String(zone.id) === String(zoneId),
  ) || null;
}

export function getAlignedClientTerrain(playableZoneId) {
  const zone = getClientTerrainZone(playableZoneId);
  return zone?.worldAlignment?.playableZoneId === String(playableZoneId)
    ? zone
    : null;
}

export function clientTerrainAlignmentSummary(clientTerrain) {
  if (!clientTerrain?.worldAlignment) return null;
  const alignment = clientTerrain.worldAlignment;
  return {
    sourceZoneId: String(clientTerrain.id),
    playableZoneId: alignment.playableZoneId,
    status: alignment.status,
    evidenceLevel: alignment.evidenceLevel,
    sourcePackage: clientTerrain.sourcePackage,
    coordinateMapping: alignment.coordinateMapping,
    heightComparison: alignment.heightComparison,
    tMaskComparison: alignment.tMaskComparison,
    collisionPolicy: alignment.collisionPolicy,
    grass: clientTerrain.grass
      ? {
          presentBlocks: clientTerrain.grass.presentBlocks,
          totalBlocks: clientTerrain.grass.totalBlocks,
          records: clientTerrain.grass.stats.records,
        }
      : null,
  };
}

export function getClientGrassAtlasAsset(key) {
  const profiles = GAYAX_CLIENT_TERRAIN.samples?.grass?.atlas?.profiles || [];
  const profile = profiles.find((candidate) => candidate.asset?.key === key);
  if (!profile) return null;
  const assetRoot = path.resolve(projectRoot, 'imports', 'gayax-client', 'grass-atlas');
  const filePath = path.resolve(projectRoot, profile.asset.path);
  if (!filePath.startsWith(`${assetRoot}${path.sep}`)) return null;
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null;
  return {
    filePath,
    bytes: fs.statSync(filePath).size,
  };
}
