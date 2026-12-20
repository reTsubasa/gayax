export const MOB_PRESENTATION_SPACING_SOURCE = 'web-replica-temporary';
export const MOB_PRESENTATION_SPACING_POLICY =
  'deterministic-anchored-disk-relaxation';

export const MOB_PRESENTATION_SPACING_DEFAULTS = Object.freeze({
  minSpacing: 88,
  spacingPadding: 4,
  maxDisplacement: 120,
  iterations: 32,
  collisionStrength: 0.82,
  anchorStrength: 0.035,
  maxStep: 20,
  convergenceOverlap: 0.5,
  footprintMin: 24,
  footprintMax: 150,
});

function finiteNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function round(value, places = 3) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function hashUnit(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function stableRecordKey(entity, fallbackIndex) {
  const explicit = entity?.presentationKey;
  if (typeof explicit === 'string' && explicit.length > 0) {
    return explicit;
  }
  if (entity?.id !== undefined && entity?.id !== null) {
    return String(entity.id);
  }
  if (entity?.spawnGroupId !== undefined && entity?.spawnGroupId !== null) {
    const member = entity.memberIndex ?? entity.npcSpawnId ?? 0;
    return `${entity.spawnGroupId}:${member}`;
  }
  return `index:${fallbackIndex}`;
}

function normalizeOptions(options = {}) {
  const defaults = MOB_PRESENTATION_SPACING_DEFAULTS;
  const minSpacing = finiteNumber(options.minSpacing) ?? defaults.minSpacing;
  const spacingPadding =
    finiteNumber(options.spacingPadding) ?? defaults.spacingPadding;
  const maxDisplacement =
    finiteNumber(options.maxDisplacement) ?? defaults.maxDisplacement;
  const iterations = finiteNumber(options.iterations) ?? defaults.iterations;
  const collisionStrength =
    finiteNumber(options.collisionStrength) ?? defaults.collisionStrength;
  const anchorStrength =
    finiteNumber(options.anchorStrength) ?? defaults.anchorStrength;
  const maxStep = finiteNumber(options.maxStep) ?? defaults.maxStep;
  const convergenceOverlap =
    finiteNumber(options.convergenceOverlap) ?? defaults.convergenceOverlap;
  const footprintMin =
    finiteNumber(options.footprintMin) ?? defaults.footprintMin;
  const footprintMax =
    finiteNumber(options.footprintMax) ?? defaults.footprintMax;
  if (
    minSpacing <= 0
    || spacingPadding < 0
    || maxDisplacement < 0
    || !Number.isInteger(iterations)
    || iterations < 1
    || collisionStrength <= 0
    || collisionStrength > 1
    || anchorStrength < 0
    || anchorStrength >= 1
    || maxStep <= 0
    || convergenceOverlap < 0
    || footprintMin <= 0
    || footprintMax < footprintMin
  ) {
    throw new RangeError('Mob 表现层站位参数无效');
  }
  return {
    ...defaults,
    ...options,
    minSpacing,
    spacingPadding,
    maxDisplacement,
    iterations,
    collisionStrength,
    anchorStrength,
    maxStep,
    convergenceOverlap,
    footprintMin,
    footprintMax,
  };
}

function recordFootprintRadius(entity, options) {
  const raw =
    entity?.presentationFootprintRadius
    ?? entity?.footprintRadius
    ?? null;
  if (raw === null || raw === undefined) {
    return null;
  }
  const numeric = finiteNumber(raw);
  if (numeric === null) return null;
  return Math.max(options.footprintMin, Math.min(options.footprintMax, numeric));
}

function requiredSpacing(left, right, options) {
  if (left.footprintRadius === null && right.footprintRadius === null) {
    return options.minSpacing;
  }
  const leftRadius = left.footprintRadius ?? options.minSpacing / 2;
  const rightRadius = right.footprintRadius ?? options.minSpacing / 2;
  return Math.max(
    options.minSpacing,
    leftRadius + rightRadius + options.spacingPadding,
  );
}

function mobilityFor(entity) {
  if (entity?.presentationFixed === true) return 0;
  const raw = finiteNumber(entity?.presentationMobility);
  if (raw === null) return 1;
  return Math.max(0, Math.min(1, raw));
}

function rigidGroupKeyFor(entity) {
  const raw = entity?.presentationGroupKey;
  if (
    (typeof raw === 'string' && raw.length > 0)
    || Number.isFinite(raw)
  ) {
    return String(raw);
  }
  return null;
}

function clampStep(dx, dy, maxStep) {
  const length = Math.hypot(dx, dy);
  if (!Number.isFinite(length) || length <= maxStep || length <= 1e-9) {
    return { x: dx, y: dy };
  }
  const factor = maxStep / length;
  return { x: dx * factor, y: dy * factor };
}

function clampDisplacement(record, x, y, maxDisplacement) {
  const dx = x - record.sourceX;
  const dy = y - record.sourceY;
  const distance = Math.hypot(dx, dy);
  if (!Number.isFinite(distance) || distance <= maxDisplacement) {
    return { x, y };
  }
  if (distance <= 1e-9) {
    return { x: record.sourceX, y: record.sourceY };
  }
  const factor = maxDisplacement / distance;
  return {
    x: record.sourceX + dx * factor,
    y: record.sourceY + dy * factor,
  };
}

function clampToBounds(x, y, bounds) {
  if (!bounds) return { x, y };
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, y)),
  };
}

function buildSpatialGrid(positions, cellSize) {
  const grid = new Map();
  for (let index = 0; index < positions.length; index += 1) {
    const x = positions[index].x;
    const y = positions[index].y;
    const cellX = Math.floor(x / cellSize);
    const cellY = Math.floor(y / cellSize);
    let column = grid.get(cellX);
    if (!column) {
      column = new Map();
      grid.set(cellX, column);
    }
    const bucket = column.get(cellY);
    if (bucket) {
      bucket.push(index);
    } else {
      column.set(cellY, [index]);
    }
  }
  return grid;
}

function eachNearbyPair(records, positions, cellSize, visitor) {
  const grid = buildSpatialGrid(positions, cellSize);
  for (let index = 0; index < records.length; index += 1) {
    const left = positions[index];
    const cellX = Math.floor(left.x / cellSize);
    const cellY = Math.floor(left.y / cellSize);
    for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        const column = grid.get(cellX + offsetX);
        if (!column) continue;
        const bucket = column.get(cellY + offsetY);
        if (!bucket) continue;
        for (const otherIndex of bucket) {
          if (otherIndex <= index) continue;
          visitor(index, otherIndex);
        }
      }
    }
  }
}

function gridCellSizeForUnits(units, options) {
  let maxFootprintRadius = options.minSpacing / 2;
  for (const unit of units) {
    if (
      unit.footprintRadius !== null
      && unit.footprintRadius > maxFootprintRadius
    ) {
      maxFootprintRadius = unit.footprintRadius;
    }
  }
  return Math.max(
    options.minSpacing,
    maxFootprintRadius * 2 + options.spacingPadding,
  );
}

function pairMetrics(units, positions, options, cellSize) {
  let overlapPairs = 0;
  let unresolvedOverlap = 0;
  let maxOverlap = 0;
  let minimumDistance = Infinity;
  const grid = buildSpatialGrid(positions, cellSize);
  for (let index = 0; index < units.length; index += 1) {
    const left = positions[index];
    const cellX = Math.floor(left.x / cellSize);
    const cellY = Math.floor(left.y / cellSize);
    for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        const column = grid.get(cellX + offsetX);
        if (!column) continue;
        const bucket = column.get(cellY + offsetY);
        if (!bucket) continue;
        for (const otherIndex of bucket) {
          if (otherIndex <= index) continue;
          const right = positions[otherIndex];
          const distance = Math.hypot(left.x - right.x, left.y - right.y);
          if (distance < minimumDistance) minimumDistance = distance;
          const spacing = requiredSpacing(
            units[index],
            units[otherIndex],
            options,
          );
          if (distance < spacing) {
            overlapPairs += 1;
            const overlap = spacing - distance;
            if (overlap > maxOverlap) maxOverlap = overlap;
          }
          if (
            distance < spacing - options.convergenceOverlap
            && units[index].mobility + units[otherIndex].mobility > 0
          ) {
            unresolvedOverlap += 1;
          }
        }
      }
    }
  }
  return {
    overlapPairs,
    unresolvedOverlap,
    maxOverlap,
    minimumDistance: minimumDistance === Infinity ? null : minimumDistance,
  };
}

function createUnits(records, options) {
  const units = [];
  const rigidByKey = new Map();
  for (const record of records) {
    if (record.rigidGroupKey === null) {
      units.push({
        key: record.key,
        records: [record],
        anchor: record,
        explicitAnchor: false,
      });
      continue;
    }
    let unit = rigidByKey.get(record.rigidGroupKey);
    if (!unit) {
      unit = {
        key: `rigid:${record.rigidGroupKey}`,
        records: [],
        anchor: null,
        explicitAnchor: false,
      };
      rigidByKey.set(record.rigidGroupKey, unit);
      units.push(unit);
    }
    unit.records.push(record);
    if (record.isRigidAnchor && !unit.explicitAnchor) {
      unit.anchor = record;
      unit.explicitAnchor = true;
    }
  }

  return units.map((unit) => {
    const anchor = unit.anchor ?? unit.records[0];
    let minRelX = 0;
    let maxRelX = 0;
    let minRelY = 0;
    let maxRelY = 0;
    let footprintRadius = null;
    const hasExplicitFootprint = unit.records.some(
      (record) => record.footprintRadius !== null,
    );
    for (const record of unit.records) {
      const relX = record.sourceX - anchor.sourceX;
      const relY = record.sourceY - anchor.sourceY;
      minRelX = Math.min(minRelX, relX);
      maxRelX = Math.max(maxRelX, relX);
      minRelY = Math.min(minRelY, relY);
      maxRelY = Math.max(maxRelY, relY);
      if (hasExplicitFootprint || unit.records.length > 1) {
        const recordRadius =
          record.footprintRadius ?? options.footprintMin / 2;
        footprintRadius = Math.max(
          footprintRadius ?? 0,
          Math.hypot(relX, relY) + recordRadius,
        );
      }
    }
    return {
      key: unit.key,
      anchor,
      records: unit.records,
      sourceX: anchor.sourceX,
      sourceY: anchor.sourceY,
      footprintRadius: footprintRadius === null
        ? null
        : Math.min(options.footprintMax, footprintRadius),
      mobility: Math.max(...unit.records.map((record) => record.mobility)),
      minRelX,
      maxRelX,
      minRelY,
      maxRelY,
    };
  });
}

export function buildMobPresentationLayout(entities, options = {}) {
  if (!Array.isArray(entities)) {
    throw new TypeError('Mob 表现层站位输入必须是数组');
  }
  const normalizedOptions = normalizeOptions(options);
  const bounds = options.bounds
    ? {
      minX: finiteNumber(options.bounds.minX),
      minY: finiteNumber(options.bounds.minY),
      maxX: finiteNumber(options.bounds.maxX),
      maxY: finiteNumber(options.bounds.maxY),
    }
    : null;
  if (
    bounds
    && (
      bounds.minX === null
      || bounds.minY === null
      || bounds.maxX === null
      || bounds.maxY === null
      || bounds.minX > bounds.maxX
      || bounds.minY > bounds.maxY
    )
  ) {
    throw new RangeError('Mob 表现层站位边界无效');
  }

  const sorted = entities
    .map((entity, inputIndex) => {
      if (!entity || typeof entity !== 'object') {
        throw new TypeError('Mob 表现层实体必须是对象');
      }
      const sourceX = finiteNumber(entity.x ?? entity.sourceX);
      const sourceY = finiteNumber(entity.y ?? entity.sourceY);
      if (sourceX === null || sourceY === null) {
        throw new RangeError('Mob 表现层实体坐标无效');
      }
      return {
        inputIndex,
        id: entity.id ?? null,
        key: stableRecordKey(entity, inputIndex),
        rigidGroupKey: rigidGroupKeyFor(entity),
        isRigidAnchor: entity.presentationGroupAnchor === true,
        sourceX,
        sourceY,
        footprintRadius: recordFootprintRadius(entity, normalizedOptions),
        mobility: mobilityFor(entity),
      };
    })
    .sort((left, right) => (
      left.key.localeCompare(right.key)
      || left.sourceX - right.sourceX
      || left.sourceY - right.sourceY
      || left.inputIndex - right.inputIndex
    ));

  const keyOccurrences = new Map();
  for (const record of sorted) {
    const occurrence = keyOccurrences.get(record.key) ?? 0;
    keyOccurrences.set(record.key, occurrence + 1);
    if (occurrence > 0) {
      record.key = `${record.key}#${occurrence}`;
    }
  }

  const units = createUnits(sorted, normalizedOptions);
  const positions = units.map((unit) => ({
    x: unit.sourceX,
    y: unit.sourceY,
  }));
  const pairCellSize = gridCellSizeForUnits(units, normalizedOptions);
  const initialMetrics = pairMetrics(
    units,
    positions,
    normalizedOptions,
    pairCellSize,
  );
  const pushX = new Float64Array(units.length);
  const pushY = new Float64Array(units.length);
  let iterationsRun = 0;
  let finalMetrics = initialMetrics;

  for (
    let iteration = 0;
    iteration < normalizedOptions.iterations;
    iteration += 1
  ) {
    iterationsRun = iteration + 1;
    pushX.fill(0);
    pushY.fill(0);
    let iterationMaxOverlap = 0;

    eachNearbyPair(units, positions, pairCellSize, (leftIndex, rightIndex) => {
      const leftRecord = units[leftIndex];
      const rightRecord = units[rightIndex];
      if (leftRecord.mobility <= 0 && rightRecord.mobility <= 0) return;
      const leftPosition = positions[leftIndex];
      const rightPosition = positions[rightIndex];
      const dx = rightPosition.x - leftPosition.x;
      const dy = rightPosition.y - leftPosition.y;
      const distance = Math.hypot(dx, dy);
      const spacing = requiredSpacing(
        leftRecord,
        rightRecord,
        normalizedOptions,
      );
      if (distance >= spacing) return;
      const overlap = spacing - distance;
      if (overlap > iterationMaxOverlap) iterationMaxOverlap = overlap;
      let unitX;
      let unitY;
      if (distance <= 1e-6) {
        const angle = hashUnit(`${leftRecord.key}|${rightRecord.key}`) * Math.PI * 2;
        unitX = Math.cos(angle);
        unitY = Math.sin(angle);
      } else {
        unitX = dx / distance;
        unitY = dy / distance;
      }
      const totalMobility = leftRecord.mobility + rightRecord.mobility;
      const leftShare = leftRecord.mobility / totalMobility;
      const rightShare = rightRecord.mobility / totalMobility;
      const impulse = overlap * normalizedOptions.collisionStrength;
      pushX[leftIndex] -= unitX * impulse * leftShare;
      pushY[leftIndex] -= unitY * impulse * leftShare;
      pushX[rightIndex] += unitX * impulse * rightShare;
      pushY[rightIndex] += unitY * impulse * rightShare;
    });

    let maxActualStep = 0;
    for (let index = 0; index < units.length; index += 1) {
      const unit = units[index];
      if (unit.mobility <= 0) continue;
      const position = positions[index];
      const anchorX =
        (unit.sourceX - position.x) * normalizedOptions.anchorStrength;
      const anchorY =
        (unit.sourceY - position.y) * normalizedOptions.anchorStrength;
      const step = clampStep(
        pushX[index] + anchorX,
        pushY[index] + anchorY,
        normalizedOptions.maxStep,
      );
      let nextX = position.x + step.x;
      let nextY = position.y + step.y;
      const displaced = clampDisplacement(
        unit,
        nextX,
        nextY,
        normalizedOptions.maxDisplacement,
      );
      nextX = displaced.x;
      nextY = displaced.y;
      if (bounds) {
        nextX = Math.max(
          bounds.minX - unit.minRelX,
          Math.min(bounds.maxX - unit.maxRelX, nextX),
        );
        nextY = Math.max(
          bounds.minY - unit.minRelY,
          Math.min(bounds.maxY - unit.maxRelY, nextY),
        );
      }
      const actualStep = Math.hypot(nextX - position.x, nextY - position.y);
      if (actualStep > maxActualStep) maxActualStep = actualStep;
      position.x = nextX;
      position.y = nextY;
    }

    if (
      iterationMaxOverlap <= normalizedOptions.convergenceOverlap
      || maxActualStep <= 1e-4
    ) {
      finalMetrics = pairMetrics(
        units,
        positions,
        normalizedOptions,
        pairCellSize,
      );
      break;
    }
    if (iteration === normalizedOptions.iterations - 1) {
      finalMetrics = pairMetrics(
        units,
        positions,
        normalizedOptions,
        pairCellSize,
      );
    }
  }

  const entryByInputIndex = new Map();
  for (let unitIndex = 0; unitIndex < units.length; unitIndex += 1) {
    const unit = units[unitIndex];
    const position = positions[unitIndex];
    for (const record of unit.records) {
      const deltaX = position.x - unit.sourceX;
      const deltaY = position.y - unit.sourceY;
      const displacement = Math.hypot(deltaX, deltaY);
      const entry = {
        inputIndex: record.inputIndex,
        key: record.key,
        id: record.id,
        rigidGroupKey: record.rigidGroupKey,
        sourceX: record.sourceX,
        sourceY: record.sourceY,
        presentationX: round(record.sourceX + deltaX),
        presentationY: round(record.sourceY + deltaY),
        deltaX: round(deltaX),
        deltaY: round(deltaY),
        displacement: round(displacement),
        adjusted: displacement > 1e-3,
        placementSource: MOB_PRESENTATION_SPACING_SOURCE,
        placementPolicy: MOB_PRESENTATION_SPACING_POLICY,
      };
      entryByInputIndex.set(record.inputIndex, entry);
    }
  }
  const entries = sorted.map((record) => {
    return entryByInputIndex.get(record.inputIndex);
  }).sort((left, right) => left.inputIndex - right.inputIndex);

  const moved = entries.filter((entry) => entry.adjusted);
  const totalDisplacement = moved.reduce(
    (sum, entry) => sum + entry.displacement,
    0,
  );
  return {
    source: MOB_PRESENTATION_SPACING_SOURCE,
    policy: MOB_PRESENTATION_SPACING_POLICY,
    options: { ...normalizedOptions },
    entries,
    diagnostics: {
      inputCount: entries.length,
      unitCount: units.length,
      rigidGroupCount: units.filter((unit) => unit.records.length > 1).length,
      movedCount: moved.length,
      unchangedCount: entries.length - moved.length,
      maxDisplacement: moved.length > 0
        ? Math.max(...moved.map((entry) => entry.displacement))
        : 0,
      meanMovedDisplacement: moved.length > 0
        ? round(totalDisplacement / moved.length)
        : 0,
      iterationsRun,
      initialOverlapPairs: initialMetrics.overlapPairs,
      remainingOverlapPairs: finalMetrics.overlapPairs,
      unresolvedOverlapPairs: finalMetrics.unresolvedOverlap,
      initialMaxOverlap: round(initialMetrics.maxOverlap),
      remainingMaxOverlap: round(finalMetrics.maxOverlap),
      initialMinimumDistance: initialMetrics.minimumDistance === null
        ? null
        : round(initialMetrics.minimumDistance),
      remainingMinimumDistance: finalMetrics.minimumDistance === null
        ? null
        : round(finalMetrics.minimumDistance),
    },
  };
}

export function applyMobPresentationLayout(entities, layout) {
  if (!Array.isArray(entities) || !Array.isArray(layout?.entries)) {
    throw new TypeError('应用 Mob 表现层布局需要实体数组与布局条目');
  }
  const entriesByInputIndex = new Map(
    layout.entries.map((entry) => [entry.inputIndex, entry]),
  );
  return entities.map((entity, index) => {
    const entry = entriesByInputIndex.get(index);
    if (!entry) {
      return {
        ...entity,
        sourceX: entity?.sourceX ?? entity?.x ?? null,
        sourceY: entity?.sourceY ?? entity?.y ?? null,
        presentationX: entity?.presentationX ?? entity?.x ?? null,
        presentationY: entity?.presentationY ?? entity?.y ?? null,
        placementSource: MOB_PRESENTATION_SPACING_SOURCE,
        placementPolicy: MOB_PRESENTATION_SPACING_POLICY,
      };
    }
    return {
      ...entity,
      sourceX: entry.sourceX,
      sourceY: entry.sourceY,
      presentationX: entry.presentationX,
      presentationY: entry.presentationY,
      presentationDeltaX: entry.deltaX,
      presentationDeltaY: entry.deltaY,
      presentationDisplacement: entry.displacement,
      placementSource: entry.placementSource,
      placementPolicy: entry.placementPolicy,
    };
  });
}
