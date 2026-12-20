import {
  resolveClientMapOwnerLayerIndex,
  resolveClientMapOwnerLayerIndices,
} from '../public/world-renderer.js';

export const ZONE_299_OWNER_POLICY = 'exact-atomic-zone-owner';
export const LEGACY_WEIGHTED_POLICY = 'weighted-neighbor-blend';

export const ZONE_299_LAYER_SPECS = Object.freeze([
  Object.freeze({
    sourceZoneId: '200',
    rect: Object.freeze({
      minX: 0,
      minY: 4500,
      maxX: 5000,
      maxY: 9500,
    }),
  }),
  Object.freeze({
    sourceZoneId: '201',
    rect: Object.freeze({
      minX: 15000,
      minY: 7000,
      maxX: 20000,
      maxY: 12000,
    }),
  }),
  Object.freeze({
    sourceZoneId: '202',
    rect: Object.freeze({
      minX: 15000,
      minY: 2000,
      maxX: 20000,
      maxY: 7000,
    }),
  }),
  Object.freeze({
    sourceZoneId: '203',
    rect: Object.freeze({
      minX: 10000,
      minY: 0,
      maxX: 15000,
      maxY: 5000,
    }),
  }),
  Object.freeze({
    sourceZoneId: '204',
    rect: Object.freeze({
      minX: 5000,
      minY: 2000,
      maxX: 10000,
      maxY: 7000,
    }),
  }),
]);

const INTERIOR_OWNER_SAMPLES = Object.freeze([
  { x: 2500, y: 6000, expectedOwner: '200' },
  { x: 17000, y: 9500, expectedOwner: '201' },
  { x: 17000, y: 3500, expectedOwner: '202' },
  { x: 12500, y: 2500, expectedOwner: '203' },
  { x: 7500, y: 4000, expectedOwner: '204' },
]);

const GAP_SAMPLES = Object.freeze([
  { x: -1, y: 6000 },
  { x: 2500, y: 4499 },
  { x: 12000, y: 6000 },
  { x: 20001, y: 6000 },
  { x: 12500, y: -1 },
  { x: 17500, y: 12001 },
]);

const PATCH_SAMPLES = Object.freeze([
  {
    bounds: { minX: 14500, maxX: 15000, minZ: 2500, maxZ: 3000 },
    expectedOwners: ['202', '203'],
  },
  {
    bounds: { minX: 15001, maxX: 15500, minZ: 2500, maxZ: 3000 },
    expectedOwners: ['202'],
  },
  {
    bounds: { minX: -200, maxX: -100, minZ: 5500, maxZ: 6000 },
    expectedOwners: [],
  },
]);

function rectCopy(rect) {
  return {
    minX: Number(rect?.minX),
    minY: Number(rect?.minY),
    maxX: Number(rect?.maxX),
    maxY: Number(rect?.maxY),
  };
}

function ownerIdAt(layers, position) {
  const index = resolveClientMapOwnerLayerIndex(
    position,
    layers.map((layer) => layer.rect),
  );
  return index >= 0 ? layers[index].sourceZoneId : null;
}

function sameRect(left, right) {
  return (
    Math.abs(left.minX - right.minX) < 1e-6
    && Math.abs(left.minY - right.minY) < 1e-6
    && Math.abs(left.maxX - right.maxX) < 1e-6
    && Math.abs(left.maxY - right.maxY) < 1e-6
  );
}

function interiorOverlap(left, right) {
  const width = Math.min(left.maxX, right.maxX)
    - Math.max(left.minX, right.minX);
  const height = Math.min(left.maxY, right.maxY)
    - Math.max(left.minY, right.minY);
  return width > 1e-6 && height > 1e-6
    ? { width, height }
    : null;
}

function sampledOwnerAtBoundary(boundary, offset, fraction) {
  const along = boundary.from
    + ((boundary.to - boundary.from) * fraction);
  return boundary.axis === 'x'
    ? { x: boundary.value + offset, y: along }
    : { x: along, y: boundary.value + offset };
}

function rectContainsPosition(rect, position) {
  return (
    position.x >= rect.minX
    && position.x <= rect.maxX
    && position.y >= rect.minY
    && position.y <= rect.maxY
  );
}

export function inspectZone299OwnerBoundary(
  world,
  leftLayer,
  rightLayer,
  boundary,
) {
  const failures = [];
  const samples = [];
  const leftIndex = world.layers.findIndex(
    (layer) => layer.sourceZoneId === leftLayer.sourceZoneId,
  );
  const rightIndex = world.layers.findIndex(
    (layer) => layer.sourceZoneId === rightLayer.sourceZoneId,
  );
  const boundaryWinnerIndex = Math.min(leftIndex, rightIndex);
  const boundaryWinner = world.layers[boundaryWinnerIndex]?.sourceZoneId ?? null;

  for (const fraction of [0.2, 0.5, 0.8]) {
    const before = sampledOwnerAtBoundary(boundary, -1, fraction);
    const at = sampledOwnerAtBoundary(boundary, 0, fraction);
    const after = sampledOwnerAtBoundary(boundary, 1, fraction);
    const expectedBefore = rectContainsPosition(leftLayer.rect, before)
      ? leftLayer.sourceZoneId
      : rightLayer.sourceZoneId;
    const expectedAfter = rectContainsPosition(leftLayer.rect, after)
      ? leftLayer.sourceZoneId
      : rightLayer.sourceZoneId;
    const sample = {
      fraction,
      before: {
        position: before,
        owner: ownerIdAt(world.layers, before),
        expectedOwner: expectedBefore,
      },
      at: {
        position: at,
        owner: ownerIdAt(world.layers, at),
        expectedOwner: boundaryWinner,
      },
      after: {
        position: after,
        owner: ownerIdAt(world.layers, after),
        expectedOwner: expectedAfter,
      },
    };
    samples.push(sample);
    for (const [phase, entry] of Object.entries(sample)) {
      if (phase === 'fraction') continue;
      if (entry.owner !== entry.expectedOwner) {
        failures.push({
          code: 'OWNER_BOUNDARY_MISMATCH',
          fraction,
          phase,
          expectedOwner: entry.expectedOwner,
          actualOwner: entry.owner,
          position: entry.position,
        });
      }
    }
  }

  return {
    worldZoneId: world.worldZoneId,
    layers: [leftLayer.sourceZoneId, rightLayer.sourceZoneId],
    axis: boundary.axis,
    coordinate: boundary.value,
    segment: [boundary.from, boundary.to],
    mode: ZONE_299_OWNER_POLICY,
    blendWidth: 0,
    boundaryWinner,
    samples,
    failures,
  };
}

export function inspectZone299OwnerPolicy(world) {
  const failures = [];
  const layers = world?.layers ?? [];
  const layerIds = layers.map((layer) => layer.sourceZoneId);
  const expectedIds = ZONE_299_LAYER_SPECS.map((layer) => layer.sourceZoneId);
  if (JSON.stringify(layerIds) !== JSON.stringify(expectedIds)) {
    failures.push({
      code: 'ZONE299_LAYER_SET_MISMATCH',
      expectedIds,
      actualIds: layerIds,
    });
  }

  ZONE_299_LAYER_SPECS.forEach((spec, index) => {
    const actual = layers[index]?.rect;
    if (!actual || !sameRect(rectCopy(actual), spec.rect)) {
      failures.push({
        code: 'ZONE299_LAYER_RECT_MISMATCH',
        layerId: spec.sourceZoneId,
        expected: spec.rect,
        actual: actual ? rectCopy(actual) : null,
      });
    }
  });

  for (let left = 0; left < layers.length; left += 1) {
    for (let right = left + 1; right < layers.length; right += 1) {
      const overlap = interiorOverlap(layers[left].rect, layers[right].rect);
      if (overlap) {
        failures.push({
          code: 'ZONE299_LAYER_INTERIOR_OVERLAP',
          layers: [
            layers[left].sourceZoneId,
            layers[right].sourceZoneId,
          ],
          overlap,
        });
      }
    }
  }

  const interiors = INTERIOR_OWNER_SAMPLES.map((sample) => {
    const owner = ownerIdAt(layers, sample);
    if (owner !== sample.expectedOwner) {
      failures.push({
        code: 'ZONE299_INTERIOR_OWNER_MISMATCH',
        ...sample,
        actualOwner: owner,
      });
    }
    return { ...sample, owner };
  });

  const gaps = GAP_SAMPLES.map((position) => {
    const owner = ownerIdAt(layers, position);
    if (owner !== null) {
      failures.push({
        code: 'ZONE299_GAP_FALSELY_OWNED',
        ...position,
        actualOwner: owner,
      });
    }
    return { ...position, owner };
  });

  const patches = PATCH_SAMPLES.map((sample) => {
    const activeIndexes = resolveClientMapOwnerLayerIndices(
      sample.bounds,
      layers.map((layer) => layer.rect),
    );
    const activeOwners = activeIndexes.map(
      (index) => layers[index].sourceZoneId,
    );
    if (
      JSON.stringify(activeOwners) !== JSON.stringify(sample.expectedOwners)
    ) {
      failures.push({
        code: 'ZONE299_PATCH_ACTIVATION_MISMATCH',
        bounds: sample.bounds,
        expectedOwners: sample.expectedOwners,
        actualOwners: activeOwners,
      });
    }
    return {
      bounds: sample.bounds,
      expectedOwners: sample.expectedOwners,
      activeOwners,
    };
  });

  return {
    worldZoneId: '299',
    policy: ZONE_299_OWNER_POLICY,
    layerIds,
    interiors,
    gaps,
    patches,
    failures,
  };
}

export function inspectMapOwnerShaderContract(rendererSource) {
  const shader = String(rendererSource ?? '').match(
    /const TERRAIN_FRAGMENT_SHADER = `([\s\S]*?)`;/,
  )?.[1] ?? '';
  const requirements = [
    ['owner-uniform', shader.includes('uniform int uBaseMapOwnerOnly')],
    [
      'owner-branch',
      /if \(uBaseMapOwnerOnly != 0\)/.test(shader),
    ],
    [
      'owner-single-winner',
      /layerWeight = ownsPosition && !ownerSelected \? 1\.0 : 0\.0/.test(
        shader,
      )
      && /if \(layerWeight > 0\.00001\) ownerSelected = true/.test(shader),
    ],
    [
      'owner-uniform-wired',
      rendererSource.includes("'uBaseMapOwnerOnly'"),
    ],
    [
      'owner-policy-wired',
      rendererSource.includes(
        "=== 'exact-atomic-zone-owner'",
      ),
    ],
    [
      'owner-patch-resolver-wired',
      rendererSource.includes('resolveClientMapOwnerLayerIndices('),
    ],
  ];
  return requirements.map(([code, passed]) => ({ code, passed }));
}
