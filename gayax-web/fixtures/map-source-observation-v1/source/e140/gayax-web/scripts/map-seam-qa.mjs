import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_MAP_LAYER_BLEND_WIDTH,
  resolveClientMapActiveLayerIndices,
  resolveClientMapLayerWeights,
} from '../public/world-renderer.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const archivePath = path.join(
  projectRoot,
  'imports',
  'gayax-client-map.json',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const reportPath = path.join(outputDir, 'map-seam-qa-report.json');
const EDGE_TOLERANCE = 0.5;
const MAX_ONE_UNIT_WEIGHT_STEP = 0.01;
const SCREENSHOT_SAMPLES = Object.freeze([
  { x: 15002, y: 2834, expectedLayers: ['202', '203'] },
  { x: 14998, y: 2834, expectedLayers: ['202', '203'] },
  { x: 17027, y: 6991, expectedLayers: ['201', '202'] },
  { x: 17027, y: 7001, expectedLayers: ['201', '202'] },
]);
const CANONICAL_ZONE_299 = Object.freeze({
  worldZoneId: '299',
  worldZoneName: '辽野之国',
  layers: [
    {
      sourceZoneId: '200',
      worldRect: { minX: 0, minY: 4500, maxX: 5000, maxY: 9500 },
    },
    {
      sourceZoneId: '201',
      worldRect: { minX: 15000, minY: 7000, maxX: 20000, maxY: 12000 },
    },
    {
      sourceZoneId: '202',
      worldRect: { minX: 15000, minY: 2000, maxX: 20000, maxY: 7000 },
    },
    {
      sourceZoneId: '203',
      worldRect: { minX: 10000, minY: 0, maxX: 15000, maxY: 5000 },
    },
    {
      sourceZoneId: '204',
      worldRect: { minX: 5000, minY: 2000, maxX: 10000, maxY: 7000 },
    },
  ],
});

function normalizeWorld(world) {
  return {
    worldZoneId: String(world.worldZoneId),
    worldZoneName: world.worldZoneName ?? '',
    layers: (world.layers ?? []).map((layer) => ({
      sourceZoneId: String(layer.sourceZoneId ?? layer.id),
      rect: {
        minX: Number(layer.worldRect.minX),
        minY: Number(layer.worldRect.minY),
        maxX: Number(layer.worldRect.maxX),
        maxY: Number(layer.worldRect.maxY),
      },
    })),
  };
}

function sharedBoundary(left, right) {
  if (
    Math.abs(left.maxX - right.minX) <= EDGE_TOLERANCE
    || Math.abs(right.maxX - left.minX) <= EDGE_TOLERANCE
  ) {
    const x = Math.abs(left.maxX - right.minX) <= EDGE_TOLERANCE
      ? left.maxX
      : right.maxX;
    const from = Math.max(left.minY, right.minY);
    const to = Math.min(left.maxY, right.maxY);
    if (to - from > EDGE_TOLERANCE) {
      return { axis: 'x', value: x, from, to };
    }
  }
  if (
    Math.abs(left.maxY - right.minY) <= EDGE_TOLERANCE
    || Math.abs(right.maxY - left.minY) <= EDGE_TOLERANCE
  ) {
    const y = Math.abs(left.maxY - right.minY) <= EDGE_TOLERANCE
      ? left.maxY
      : right.maxY;
    const from = Math.max(left.minX, right.minX);
    const to = Math.min(left.maxX, right.maxX);
    if (to - from > EDGE_TOLERANCE) {
      return { axis: 'y', value: y, from, to };
    }
  }
  return null;
}

function weightsForPosition(layers, position) {
  const contributions = resolveClientMapLayerWeights(
    position,
    layers.map((layer) => layer.rect),
  );
  return new Map(contributions.map((entry) => [
    layers[entry.index].sourceZoneId,
    entry.weight,
  ]));
}

function assertActiveLayersCoverPoint(layers, position, failures, context) {
  const contributions = resolveClientMapLayerWeights(
    position,
    layers.map((layer) => layer.rect),
  );
  if (contributions.length === 0) return;
  const active = resolveClientMapActiveLayerIndices(
    {
      minX: position.x - 0.25,
      maxX: position.x + 0.25,
      minZ: position.y - 0.25,
      maxZ: position.y + 0.25,
    },
    layers.map((layer) => layer.rect),
  );
  const activeSet = new Set(active);
  for (const contribution of contributions) {
    if (contribution.weight <= 0.00001 || activeSet.has(contribution.index)) {
      continue;
    }
    failures.push({
      code: 'ACTIVE_LAYER_OMISSION',
      ...context,
      layerId: layers[contribution.index].sourceZoneId,
      weight: contribution.weight,
      active,
    });
  }
}

function sampleBoundaryPoint(boundary, offset, fraction = 0.5) {
  const along = boundary.from
    + ((boundary.to - boundary.from) * fraction);
  return boundary.axis === 'x'
    ? { x: boundary.value + offset, y: along }
    : { x: along, y: boundary.value + offset };
}

function inspectBoundary(world, leftLayer, rightLayer, boundary) {
  const failures = [];
  const fractions = [0.2, 0.5, 0.8];
  let maximumStep = 0;
  for (const fraction of fractions) {
    const before = weightsForPosition(
      world.layers,
      sampleBoundaryPoint(boundary, -1, fraction),
    );
    const at = weightsForPosition(
      world.layers,
      sampleBoundaryPoint(boundary, 0, fraction),
    );
    const after = weightsForPosition(
      world.layers,
      sampleBoundaryPoint(boundary, 1, fraction),
    );
    assertActiveLayersCoverPoint(
      world.layers,
      sampleBoundaryPoint(boundary, -1, fraction),
      failures,
      { fraction, offset: -1 },
    );
    assertActiveLayersCoverPoint(
      world.layers,
      sampleBoundaryPoint(boundary, 0, fraction),
      failures,
      { fraction, offset: 0 },
    );
    assertActiveLayersCoverPoint(
      world.layers,
      sampleBoundaryPoint(boundary, 1, fraction),
      failures,
      { fraction, offset: 1 },
    );
    const totalAtBoundary = at.values().reduce(
      (total, value) => total + value,
      0,
    );
    if (totalAtBoundary < 1 - 1e-6) {
      failures.push({
        code: 'SEAM_COVERAGE_GAP',
        fraction,
        totalAtBoundary,
      });
    }
    for (const layer of [leftLayer, rightLayer]) {
      const weightAt = at.get(layer.sourceZoneId) ?? 0;
      if (Math.abs(weightAt - 0.5) > 1e-6) {
        failures.push({
          code: 'SEAM_ASYMMETRIC_WEIGHT',
          fraction,
          layerId: layer.sourceZoneId,
          weightAt,
        });
      }
      const stepBefore = Math.abs(
        (at.get(layer.sourceZoneId) ?? 0)
        - (before.get(layer.sourceZoneId) ?? 0),
      );
      const stepAfter = Math.abs(
        (after.get(layer.sourceZoneId) ?? 0)
        - (at.get(layer.sourceZoneId) ?? 0),
      );
      maximumStep = Math.max(maximumStep, stepBefore, stepAfter);
      if (
        stepBefore > MAX_ONE_UNIT_WEIGHT_STEP
        || stepAfter > MAX_ONE_UNIT_WEIGHT_STEP
      ) {
        failures.push({
          code: 'SEAM_WEIGHT_DISCONTINUITY',
          fraction,
          layerId: layer.sourceZoneId,
          stepBefore,
          stepAfter,
        });
      }
    }
    const beforeTotal = before.values().reduce(
      (total, value) => total + value,
      0,
    );
    const afterTotal = after.values().reduce(
      (total, value) => total + value,
      0,
    );
    if (Math.abs(beforeTotal - 1) > 1e-6 || Math.abs(afterTotal - 1) > 1e-6) {
      failures.push({
        code: 'SEAM_NEIGHBOR_COVERAGE_GAP',
        fraction,
        beforeTotal,
        afterTotal,
      });
    }
  }
  return {
    worldZoneId: world.worldZoneId,
    layers: [leftLayer.sourceZoneId, rightLayer.sourceZoneId],
    axis: boundary.axis,
    coordinate: boundary.value,
    segment: [boundary.from, boundary.to],
    blendWidth: CLIENT_MAP_LAYER_BLEND_WIDTH,
    maximumOneUnitWeightStep: maximumStep,
    failures,
  };
}

function inspectShaderSource() {
  const rendererPath = path.join(
    projectRoot,
    'public',
    'world-renderer.js',
  );
  const source = fs.readFileSync(rendererPath, 'utf8');
  const shader = source.match(
    /const TERRAIN_FRAGMENT_SHADER = `([\s\S]*?)`;/,
  )?.[1] ?? '';
  const requirements = [
    ['shader-found', Boolean(shader)],
    [
      'blend-width-uniformized',
      shader.includes(
        'const float blendHalfWidth = ${CLIENT_MAP_LAYER_BLEND_WIDTH.toFixed(1)};',
      ),
    ],
    [
      'boundary-distance',
      /float insideDistance = min\([\s\S]*?\)/.test(shader),
    ],
    [
      'active-layer-list',
      /uniform int uBaseMapActiveLayerIndices\[12\]/.test(shader)
        && /uniform int uBaseMapActiveLayerCount/.test(shader)
        && /int layer = uBaseMapActiveLayerIndices\[activeIndex\]/.test(shader)
        && !shader.includes('uBaseMapLayerCount'),
    ],
    [
      'smoothstep-across-boundary',
      /float layerWeight = smoothstep\([\s\S]*?-blendHalfWidth,[\s\S]*?blendHalfWidth,[\s\S]*?insideDistance[\s\S]*?\)/.test(
        shader,
      ),
    ],
    [
      'weighted-color-accumulation',
      /detailedBaseColor \+= layerColor \* layerWeight/.test(shader),
    ],
    [
      'weighted-mask-accumulation',
      /weightedBaseMask \+= clamp\(baseMap\.a, 0\.0, 1\.0\) \* layerWeight/.test(
        shader,
      ),
    ],
    [
      'normalized-layer-output',
      /detailedBaseColor \/= layerWeightSum/.test(shader),
    ],
    [
      'detail-decal-lighting-per-layer',
      /ivec3\(macroCell, layer\)/.test(shader)
        && /ivec3\(chunk, layer\)/.test(shader)
        && /uLightingLayerIndices\[layer\]/.test(shader)
        && /uDecalLayerIndices\[layer\]/.test(shader),
    ],
    [
      'legacy-first-match-removed',
      !/sourceLayer = layer;[\s\S]*?break;/.test(shader),
    ],
  ];
  return requirements.map(([code, passed]) => ({ code, passed }));
}

function inspectScreenshotSamples(worlds) {
  const zone299 = worlds.find((world) => world.worldZoneId === '299');
  if (!zone299) {
    return [{
      ...SCREENSHOT_SAMPLES[0],
      passed: false,
      reason: 'ZONE_299_MISSING',
    }];
  }
  return SCREENSHOT_SAMPLES.map((sample) => {
    const contributions = resolveClientMapLayerWeights(
      { x: sample.x, y: sample.y },
      zone299.layers.map((layer) => layer.rect),
    ).map((entry) => ({
      layerId: zone299.layers[entry.index].sourceZoneId,
      weight: entry.weight,
    }));
    const byLayer = new Map(
      contributions.map((entry) => [entry.layerId, entry.weight]),
    );
    const expectedWeights = sample.expectedLayers.map(
      (layerId) => byLayer.get(layerId) ?? 0,
    );
    return {
      ...sample,
      contributions,
      passed: expectedWeights.every((weight) => weight > 0.45 && weight < 0.56)
        && contributions.length >= 2,
    };
  });
}

function main() {
  const realArchiveAvailable = fs.existsSync(archivePath);
  const archive = realArchiveAvailable
    ? JSON.parse(fs.readFileSync(archivePath, 'utf8'))
    : { worldBaseMaps: [CANONICAL_ZONE_299] };
  const worlds = (archive.worldBaseMaps ?? []).map(normalizeWorld);
  const seams = [];
  for (const world of worlds) {
    for (let left = 0; left < world.layers.length; left += 1) {
      for (let right = left + 1; right < world.layers.length; right += 1) {
        const boundary = sharedBoundary(
          world.layers[left].rect,
          world.layers[right].rect,
        );
        if (!boundary) continue;
        seams.push(inspectBoundary(
          world,
          world.layers[left],
          world.layers[right],
          boundary,
        ));
      }
    }
  }
  const shaderChecks = inspectShaderSource();
  const screenshotSamples = inspectScreenshotSamples(worlds);
  const failures = [
    ...seams.flatMap((seam) => seam.failures.map((failure) => ({
      seam: `${seam.worldZoneId}:${seam.layers.join('-')}`,
      ...failure,
    }))),
    ...shaderChecks
      .filter((check) => !check.passed)
      .map((check) => ({ seam: 'shader', code: check.code })),
    ...screenshotSamples
      .filter((sample) => !sample.passed)
      .map((sample) => ({
        seam: 'screenshot-sample',
        code: sample.reason ?? 'WEIGHT_OUT_OF_RANGE',
        position: { x: sample.x, y: sample.y },
      })),
  ];
  const report = {
    schema: 'gayax-map-seam-qa-v1',
    generatedAt: new Date().toISOString(),
    mode: realArchiveAvailable ? 'real-archive' : 'canonical-fixture',
    status: failures.length === 0 ? 'pass' : 'fail',
    blendWidth: CLIENT_MAP_LAYER_BLEND_WIDTH,
    maximumAllowedOneUnitWeightStep: MAX_ONE_UNIT_WEIGHT_STEP,
    worldsInspected: worlds.map((world) => ({
      worldZoneId: world.worldZoneId,
      layerCount: world.layers.length,
    })),
    seamCount: seams.length,
    seams,
    shaderChecks,
    screenshotSamples,
    failures,
  };
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(
    `[map-seam-qa] ${report.status.toUpperCase()} | mode=${report.mode}`
    + ` | worlds=${worlds.length} | seams=${seams.length}`
    + ` | failures=${failures.length} | report=${path.relative(projectRoot, reportPath)}`,
  );
  if (failures.length > 0) {
    for (const failure of failures.slice(0, 20)) {
      console.error(`[map-seam-qa] ${JSON.stringify(failure)}`);
    }
    process.exitCode = 1;
  }
}

main();
