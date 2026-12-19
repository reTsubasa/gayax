export const ENVIRONMENT_NIF_RAW_STATE_SCHEMA = 1;
export const ENVIRONMENT_NIF_RAW_STATE_SCHEMA_NAME =
  'gayax-environment-raw-nif-state-v1';
export const E182_CULL_TABLE_C = Object.freeze([2, 3, 2, 3, 3, 2, 1, 1]);

export const ENVIRONMENT_NIF_STATE_BLOCKERS = Object.freeze([
  'E182-R01',
  'E182-R02',
  'E182-R03',
  'E182-R04',
  'E182-R07',
  'E182-R08',
]);

const RAW_STATE_KEYS = Object.freeze([
  'schema',
  'shapeBlockIndex',
  'stencil',
  'zBuffer',
]);
const STENCIL_KEYS = Object.freeze([
  'blockIndex',
  'flags',
  'enabled',
  'testFunction',
  'reference',
  'mask',
  'failAction',
  'zFailAction',
  'passAction',
  'drawMode',
]);
const ZBUFFER_KEYS = Object.freeze([
  'blockIndex',
  'flags',
  'function',
]);
const SUMMARY_KEYS = Object.freeze([
  'schemaVersion',
  'primitiveCount',
  'explicitStencilPrimitives',
  'missingStencilPrimitives',
  'zBufferPrimitives',
  'missingZBufferPrimitives',
  'stencilFlags',
  'stencilEnabled',
  'stencilDrawModes',
  'stencilStates',
  'zBufferFlags',
  'zBufferFunctions',
]);

function rawNifStateError(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, details);
  return error;
}

export function serializeEnvironmentRawNifStateError(error) {
  return {
    code: error?.code ?? 'ENVIRONMENT_RAW_NIF_STATE_ERROR',
    message: String(
      error?.message ?? error ?? 'unknown-environment-raw-nif-state-error',
    ),
  };
}

function assertRecord(value, label, code = 'ENVIRONMENT_RAW_NIF_STATE_TYPE_INVALID') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw rawNifStateError(code, `${label} 必须是对象`);
  }
}

function assertExactKeys(value, expectedKeys, label) {
  const missing = expectedKeys.filter((key) => !Object.hasOwn(value, key));
  const unexpected = Object.keys(value).filter((key) => (
    !expectedKeys.includes(key)
  ));
  if (missing.length > 0 || unexpected.length > 0) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_KEYS_INVALID',
      `${label} 字段不符合合同：缺少 [${missing.join(', ')}]，`
        + `多出 [${unexpected.join(', ')}]`,
      { missing, unexpected },
    );
  }
}

function assertUnsignedInteger(value, label, maximum) {
  if (
    !Number.isInteger(value)
    || value < 0
    || value > maximum
  ) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_VALUE_INVALID',
      `${label} 不是 0..${maximum} 的无符号整数：${value}`,
      { field: label, value },
    );
  }
  return value;
}

function resolvePropertyBlockIndex(property, label) {
  const hasBlockIndex = Object.hasOwn(property, 'blockIndex');
  const hasIndex = Object.hasOwn(property, 'index');
  if (
    hasBlockIndex
    && hasIndex
    && property.blockIndex !== property.index
  ) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_BLOCK_INDEX_CONFLICT',
      `${label}.blockIndex=${property.blockIndex} 与 index=${property.index} 冲突`,
    );
  }
  return assertUnsignedInteger(
    hasBlockIndex ? property.blockIndex : property.index,
    `${label}.blockIndex`,
    0xffffffff,
  );
}

function validateRawStencilProperty(value, label, allowNull = false) {
  if (value === null && allowNull) return null;
  assertRecord(value, label);
  assertExactKeys(value, STENCIL_KEYS, label);
  return {
    blockIndex: assertUnsignedInteger(
      value.blockIndex,
      `${label}.blockIndex`,
      0xffffffff,
    ),
    flags: assertUnsignedInteger(value.flags, `${label}.flags`, 0xffff),
    enabled: (() => {
      if (typeof value.enabled !== 'boolean') {
        throw rawNifStateError(
          'ENVIRONMENT_RAW_NIF_STATE_VALUE_INVALID',
          `${label}.enabled 必须是布尔值`,
          { field: `${label}.enabled`, value: value.enabled },
        );
      }
      return value.enabled;
    })(),
    testFunction: assertUnsignedInteger(
      value.testFunction,
      `${label}.testFunction`,
      0xffffffff,
    ),
    reference: assertUnsignedInteger(
      value.reference,
      `${label}.reference`,
      0xffffffff,
    ),
    mask: assertUnsignedInteger(
      value.mask,
      `${label}.mask`,
      0xffffffff,
    ),
    failAction: assertUnsignedInteger(
      value.failAction,
      `${label}.failAction`,
      0xffffffff,
    ),
    zFailAction: assertUnsignedInteger(
      value.zFailAction,
      `${label}.zFailAction`,
      0xffffffff,
    ),
    passAction: assertUnsignedInteger(
      value.passAction,
      `${label}.passAction`,
      0xffffffff,
    ),
    drawMode: assertUnsignedInteger(
      value.drawMode,
      `${label}.drawMode`,
      0xffffffff,
    ),
  };
}

function validateRawZBufferProperty(value, label, allowNull = false) {
  if (value === null && allowNull) return null;
  assertRecord(value, label);
  assertExactKeys(value, ZBUFFER_KEYS, label);
  return {
    blockIndex: assertUnsignedInteger(
      value.blockIndex,
      `${label}.blockIndex`,
      0xffffffff,
    ),
    flags: assertUnsignedInteger(value.flags, `${label}.flags`, 0xffff),
    function: assertUnsignedInteger(
      value.function,
      `${label}.function`,
      0xffffffff,
    ),
  };
}

export function validateEnvironmentRawNifState(
  value,
  {
    label = 'rawNifState',
    expectedShapeBlockIndex = null,
  } = {},
) {
  assertRecord(value, label);
  assertExactKeys(value, RAW_STATE_KEYS, label);
  if (value.schema !== ENVIRONMENT_NIF_RAW_STATE_SCHEMA) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SCHEMA_UNSUPPORTED',
      `${label}.schema 不支持：${value.schema}`,
      { schema: value.schema },
    );
  }
  const shapeBlockIndex = assertUnsignedInteger(
    value.shapeBlockIndex,
    `${label}.shapeBlockIndex`,
    0xffffffff,
  );
  if (
    expectedShapeBlockIndex !== null
    && shapeBlockIndex !== expectedShapeBlockIndex
  ) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SHAPE_MISMATCH',
      `${label}.shapeBlockIndex=${shapeBlockIndex} 与 primitive `
        + `shapeBlockIndex=${expectedShapeBlockIndex} 不一致`,
    );
  }
  return {
    schema: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    shapeBlockIndex,
    stencil: validateRawStencilProperty(
      value.stencil,
      `${label}.stencil`,
      true,
    ),
    zBuffer: validateRawZBufferProperty(
      value.zBuffer,
      `${label}.zBuffer`,
      true,
    ),
  };
}

export function extractEnvironmentRawNifState(shape) {
  const shapeBlockIndex = shape?.blockIndex ?? shape?.index;
  const stencil = shape?.stencil
    ? {
      blockIndex: resolvePropertyBlockIndex(
        shape.stencil,
        'shape.stencil',
      ),
      flags: shape.stencil.flags,
      enabled: shape.stencil.enabled,
      testFunction: shape.stencil.testFunction,
      reference: shape.stencil.reference,
      mask: shape.stencil.mask,
      failAction: shape.stencil.failAction,
      zFailAction: shape.stencil.zFailAction,
      passAction: shape.stencil.passAction,
      drawMode: shape.stencil.drawMode,
    }
    : null;
  const zBuffer = shape?.zBuffer
    ? {
      blockIndex: resolvePropertyBlockIndex(
        shape.zBuffer,
        'shape.zBuffer',
      ),
      flags: shape.zBuffer.flags,
      function: shape.zBuffer.function,
    }
    : null;
  return validateEnvironmentRawNifState(
    {
      schema: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
      shapeBlockIndex,
      stencil,
      zBuffer,
    },
    {
      label: `shape#${shapeBlockIndex}`,
      expectedShapeBlockIndex: shapeBlockIndex,
    },
  );
}

function incrementCount(map, key) {
  const normalized = String(key);
  map.set(normalized, (map.get(normalized) ?? 0) + 1);
}

function numericKeyCompare(left, right) {
  return Number(left) - Number(right);
}

function stringKeyCompare(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function sortedCountObject(map, compare = numericKeyCompare) {
  return Object.fromEntries(
    [...map.entries()].sort(([left], [right]) => compare(left, right)),
  );
}

function countMapFromObject(value, label, { pattern = null, maximum = null } = {}) {
  assertRecord(value, label);
  const entries = Object.entries(value).map(([key, count]) => {
    const activePattern = pattern
      ?? (maximum !== null ? /^(?:0|[1-9]\d*)$/u : null);
    if (activePattern && !activePattern.test(key)) {
      throw rawNifStateError(
        'ENVIRONMENT_RAW_NIF_STATE_VALUE_INVALID',
        `${label} 键无效：${key}`,
      );
    }
    assertUnsignedInteger(count, `${label}.${key}`, 0x1fffffff);
    if (maximum !== null) {
      const numericKey = Number(key);
      if (
        !Number.isInteger(numericKey)
        || numericKey < 0
        || numericKey > maximum
      ) {
        throw rawNifStateError(
          'ENVIRONMENT_RAW_NIF_STATE_VALUE_INVALID',
          `${label} 键超出范围：${key}`,
        );
      }
    }
    return [String(key), count];
  });
  return new Map(entries);
}

function assertHistogramTotal(map, expected, label) {
  const total = [...map.values()].reduce((sum, count) => sum + count, 0);
  if (total !== expected) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SUMMARY_MISMATCH',
      `${label} 合计 ${total} != ${expected}`,
    );
  }
}

export function validateEnvironmentRawNifStateSummary(
  value,
  { label = 'rawNifStateSummary' } = {},
) {
  assertRecord(value, label);
  assertExactKeys(value, SUMMARY_KEYS, label);
  if (value.schemaVersion !== ENVIRONMENT_NIF_RAW_STATE_SCHEMA) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SCHEMA_UNSUPPORTED',
      `${label}.schemaVersion 不支持：${value.schemaVersion}`,
      { schema: value.schemaVersion },
    );
  }
  const primitiveCount = assertUnsignedInteger(
    value.primitiveCount,
    `${label}.primitiveCount`,
    0x1fffffff,
  );
  const explicitStencilPrimitives = assertUnsignedInteger(
    value.explicitStencilPrimitives,
    `${label}.explicitStencilPrimitives`,
    primitiveCount,
  );
  const missingStencilPrimitives = assertUnsignedInteger(
    value.missingStencilPrimitives,
    `${label}.missingStencilPrimitives`,
    primitiveCount,
  );
  const zBufferPrimitives = assertUnsignedInteger(
    value.zBufferPrimitives,
    `${label}.zBufferPrimitives`,
    primitiveCount,
  );
  const missingZBufferPrimitives = assertUnsignedInteger(
    value.missingZBufferPrimitives,
    `${label}.missingZBufferPrimitives`,
    primitiveCount,
  );
  if (
    explicitStencilPrimitives + missingStencilPrimitives !== primitiveCount
    || zBufferPrimitives + missingZBufferPrimitives !== primitiveCount
  ) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SUMMARY_MISMATCH',
      `${label} 覆盖总数与 primitiveCount=${primitiveCount} 不一致`,
    );
  }
  const stencilFlags = countMapFromObject(
    value.stencilFlags,
    `${label}.stencilFlags`,
    { maximum: 0xffff },
  );
  const stencilEnabled = countMapFromObject(
    value.stencilEnabled,
    `${label}.stencilEnabled`,
    { pattern: /^(?:true|false)$/u },
  );
  const stencilDrawModes = countMapFromObject(
    value.stencilDrawModes,
    `${label}.stencilDrawModes`,
    { maximum: 0xffffffff },
  );
  const stencilStates = countMapFromObject(
    value.stencilStates,
    `${label}.stencilStates`,
    {
      pattern:
        /^enabled=(?:true|false)\|drawMode=\d+\|flags=\d+$/u,
    },
  );
  const zBufferFlags = countMapFromObject(
    value.zBufferFlags,
    `${label}.zBufferFlags`,
    { maximum: 0xffff },
  );
  const zBufferFunctions = countMapFromObject(
    value.zBufferFunctions,
    `${label}.zBufferFunctions`,
    { maximum: 0xffffffff },
  );
  assertHistogramTotal(
    stencilFlags,
    explicitStencilPrimitives,
    `${label}.stencilFlags`,
  );
  assertHistogramTotal(
    stencilEnabled,
    explicitStencilPrimitives,
    `${label}.stencilEnabled`,
  );
  assertHistogramTotal(
    stencilDrawModes,
    explicitStencilPrimitives,
    `${label}.stencilDrawModes`,
  );
  assertHistogramTotal(
    stencilStates,
    explicitStencilPrimitives,
    `${label}.stencilStates`,
  );
  assertHistogramTotal(
    zBufferFlags,
    zBufferPrimitives,
    `${label}.zBufferFlags`,
  );
  assertHistogramTotal(
    zBufferFunctions,
    zBufferPrimitives,
    `${label}.zBufferFunctions`,
  );
  return {
    schemaVersion: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    primitiveCount,
    explicitStencilPrimitives,
    missingStencilPrimitives,
    zBufferPrimitives,
    missingZBufferPrimitives,
    stencilFlags: sortedCountObject(stencilFlags),
    stencilEnabled: sortedCountObject(
      stencilEnabled,
      stringKeyCompare,
    ),
    stencilDrawModes: sortedCountObject(stencilDrawModes),
    stencilStates: sortedCountObject(stencilStates, stringKeyCompare),
    zBufferFlags: sortedCountObject(zBufferFlags),
    zBufferFunctions: sortedCountObject(zBufferFunctions),
  };
}

export function summarizeEnvironmentRawNifStates(rawStates) {
  if (!Array.isArray(rawStates)) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_TYPE_INVALID',
      'rawStates 必须是数组',
    );
  }
  let explicitStencilPrimitives = 0;
  let missingStencilPrimitives = 0;
  let zBufferPrimitives = 0;
  let missingZBufferPrimitives = 0;
  const stencilFlags = new Map();
  const stencilEnabled = new Map();
  const stencilDrawModes = new Map();
  const stencilStates = new Map();
  const zBufferFlags = new Map();
  const zBufferFunctions = new Map();
  for (let index = 0; index < rawStates.length; index += 1) {
    const rawState = validateEnvironmentRawNifState(
      rawStates[index],
      { label: `rawStates[${index}]` },
    );
    if (rawState.stencil) {
      explicitStencilPrimitives += 1;
      incrementCount(stencilFlags, rawState.stencil.flags);
      incrementCount(stencilEnabled, rawState.stencil.enabled);
      incrementCount(stencilDrawModes, rawState.stencil.drawMode);
      incrementCount(
        stencilStates,
        `enabled=${rawState.stencil.enabled}`
          + `|drawMode=${rawState.stencil.drawMode}`
          + `|flags=${rawState.stencil.flags}`,
      );
    } else {
      missingStencilPrimitives += 1;
    }
    if (rawState.zBuffer) {
      zBufferPrimitives += 1;
      incrementCount(zBufferFlags, rawState.zBuffer.flags);
      incrementCount(zBufferFunctions, rawState.zBuffer.function);
    } else {
      missingZBufferPrimitives += 1;
    }
  }
  return validateEnvironmentRawNifStateSummary({
    schemaVersion: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    primitiveCount: rawStates.length,
    explicitStencilPrimitives,
    missingStencilPrimitives,
    zBufferPrimitives,
    missingZBufferPrimitives,
    stencilFlags: sortedCountObject(stencilFlags),
    stencilEnabled: sortedCountObject(stencilEnabled, stringKeyCompare),
    stencilDrawModes: sortedCountObject(stencilDrawModes),
    stencilStates: sortedCountObject(stencilStates, stringKeyCompare),
    zBufferFlags: sortedCountObject(zBufferFlags),
    zBufferFunctions: sortedCountObject(zBufferFunctions),
  });
}

export function summarizeEnvironmentRawNifPrimitives(primitives) {
  if (!Array.isArray(primitives)) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_TYPE_INVALID',
      'primitives 必须是数组',
    );
  }
  const rawStates = primitives.map((primitive, index) => {
    if (
      !primitive
      || typeof primitive !== 'object'
      || !Object.hasOwn(primitive, 'rawNifState')
    ) {
      throw rawNifStateError(
        'ENVIRONMENT_RAW_NIF_STATE_MISSING',
        `primitives[${index}].rawNifState 缺失`,
      );
    }
    const expectedShapeBlockIndex = primitive.shapeBlockIndex;
    if (!Number.isInteger(expectedShapeBlockIndex)) {
      throw rawNifStateError(
        'ENVIRONMENT_RAW_NIF_STATE_SHAPE_MISMATCH',
        `primitives[${index}].shapeBlockIndex 无效`,
      );
    }
    return validateEnvironmentRawNifState(
      primitive.rawNifState,
      {
        label: `primitives[${index}].rawNifState`,
        expectedShapeBlockIndex,
      },
    );
  });
  return summarizeEnvironmentRawNifStates(rawStates);
}

export function mergeEnvironmentRawNifStateSummaries(summaries) {
  if (!Array.isArray(summaries)) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_TYPE_INVALID',
      'summaries 必须是数组',
    );
  }
  const totals = {
    primitiveCount: 0,
    explicitStencilPrimitives: 0,
    missingStencilPrimitives: 0,
    zBufferPrimitives: 0,
    missingZBufferPrimitives: 0,
  };
  const maps = {
    stencilFlags: new Map(),
    stencilEnabled: new Map(),
    stencilDrawModes: new Map(),
    stencilStates: new Map(),
    zBufferFlags: new Map(),
    zBufferFunctions: new Map(),
  };
  for (let index = 0; index < summaries.length; index += 1) {
    const summary = validateEnvironmentRawNifStateSummary(
      summaries[index],
      { label: `summaries[${index}]` },
    );
    for (const key of Object.keys(totals)) {
      totals[key] += summary[key];
    }
    for (const key of Object.keys(maps)) {
      for (const [value, count] of Object.entries(summary[key])) {
        maps[key].set(
          value,
          (maps[key].get(value) ?? 0) + count,
        );
      }
    }
  }
  return validateEnvironmentRawNifStateSummary({
    schemaVersion: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    ...totals,
    stencilFlags: sortedCountObject(maps.stencilFlags),
    stencilEnabled: sortedCountObject(
      maps.stencilEnabled,
      stringKeyCompare,
    ),
    stencilDrawModes: sortedCountObject(maps.stencilDrawModes),
    stencilStates: sortedCountObject(maps.stencilStates, stringKeyCompare),
    zBufferFlags: sortedCountObject(maps.zBufferFlags),
    zBufferFunctions: sortedCountObject(maps.zBufferFunctions),
  });
}

function rawNifStateSignature(rawState) {
  const stencil = rawState.stencil
    ? STENCIL_KEYS.map((key) => `${key}=${rawState.stencil[key]}`).join(',')
    : 'null';
  const zBuffer = rawState.zBuffer
    ? ZBUFFER_KEYS.map((key) => `${key}=${rawState.zBuffer[key]}`).join(',')
    : 'null';
  return `stencil:${stencil}|zBuffer:${zBuffer}`;
}

function buildBatchAudit(batches, { requireRawState }) {
  if (!Array.isArray(batches)) {
    return {
      batchCount: null,
      primitivesInBatches: null,
      mixedRawStateBatchCount: null,
      policy: requireRawState
        ? 'batch-links-not-supplied'
        : 'legacy-unobserved',
    };
  }
  let primitivesInBatches = 0;
  if (!requireRawState) {
    for (const batch of batches) {
      primitivesInBatches += Array.isArray(batch?.subPrimitives)
        ? batch.subPrimitives.length
        : 0;
    }
    return {
      batchCount: batches.length,
      primitivesInBatches,
      batchesWithExplicitStencil: null,
      batchesWithZBuffer: null,
      mixedRawStateBatchCount: null,
      policy: 'legacy-unobserved',
    };
  }
  let batchesWithExplicitStencil = 0;
  let batchesWithZBuffer = 0;
  let mixedRawStateBatchCount = 0;
  for (let batchIndex = 0; batchIndex < batches.length; batchIndex += 1) {
    const batch = batches[batchIndex];
    const subPrimitives = Array.isArray(batch?.subPrimitives)
      ? batch.subPrimitives
      : [];
    const signatures = new Set();
    let hasExplicitStencil = false;
    let hasZBuffer = false;
    for (
      let subPrimitiveIndex = 0;
      subPrimitiveIndex < subPrimitives.length;
      subPrimitiveIndex += 1
    ) {
      const subPrimitive = subPrimitives[subPrimitiveIndex];
      primitivesInBatches += 1;
      if (!Object.hasOwn(subPrimitive, 'rawNifState')) {
        throw rawNifStateError(
          'ENVIRONMENT_RAW_NIF_STATE_BATCH_LINK_MISSING',
          `batches[${batchIndex}].subPrimitives[${subPrimitiveIndex}] `
            + '缺少 rawNifState 链接',
        );
      }
      const rawState = subPrimitive.rawNifState;
      if (rawState === null) continue;
      const validated = validateEnvironmentRawNifState(
        rawState,
        {
          label:
            `batches[${batchIndex}].subPrimitives[${subPrimitiveIndex}]`
            + '.rawNifState',
        },
      );
      signatures.add(rawNifStateSignature(validated));
      if (validated.stencil) hasExplicitStencil = true;
      if (validated.zBuffer) hasZBuffer = true;
    }
    if (signatures.size > 1) mixedRawStateBatchCount += 1;
    if (hasExplicitStencil) batchesWithExplicitStencil += 1;
    if (hasZBuffer) batchesWithZBuffer += 1;
  }
  return {
    batchCount: batches.length,
    primitivesInBatches,
    batchesWithExplicitStencil,
    batchesWithZBuffer,
    mixedRawStateBatchCount,
    policy: 'mixed-raw-state-batches-not-split-gpu-application-deferred',
  };
}

function buildRuntimeConsumptionContract({
  rawFieldsRead,
  schemaVersion,
}) {
  return {
    schemaVersion,
    rawFieldsRead: [...rawFieldsRead],
    gpuVisibleStateApplied: false,
    currentGpuPathUnchanged: {
      cullFace: 'DISABLED',
      depthFunction: 'LEQUAL',
      depthMaskPolicy: 'opaque-true-blended-false',
    },
    cullMode: {
      expression: 'tableC[selector + drawMode * 2]',
      tableC: [...E182_CULL_TABLE_C],
      selector: 'unresolved-E182-R01',
      resolvedTableValue: null,
      appliedToGpu: false,
    },
    stencil: {
      rawField: 'rawNifState.stencil',
      missingPolicy: 'preserve-null-without-default',
      descriptorSelection: 'unresolved-E182-R01',
      appliedToGpu: false,
    },
    zBuffer: {
      rawFields: ['rawNifState.zBuffer.flags', 'rawNifState.zBuffer.function'],
      deviceSemantics: 'unresolved-E182-R02-E182-R07',
      appliedToGpu: false,
    },
    byte18Branch: {
      status: 'unresolved-E182-R03',
      appliedToGpu: false,
    },
    blockers: [...ENVIRONMENT_NIF_STATE_BLOCKERS],
  };
}

export function analyzeEnvironmentRawNifStatePackage(
  modelPackage,
  {
    allowLegacy = true,
    batches = null,
  } = {},
) {
  assertRecord(modelPackage, 'environment modelPackage');
  const lods = Array.isArray(modelPackage.lods) ? modelPackage.lods : [];
  const primitives = lods.flatMap((lod) => (
    Array.isArray(lod?.primitives) ? lod.primitives : []
  ));
  const declaresSchema = Object.hasOwn(modelPackage, 'rawNifStateSchema');
  const declaresSummary = Object.hasOwn(modelPackage, 'rawNifStateSummary');
  const hasPerPrimitiveRawState = primitives.some((primitive) => (
    primitive
    && typeof primitive === 'object'
    && Object.hasOwn(primitive, 'rawNifState')
  ));
  if (!declaresSchema && !declaresSummary && !hasPerPrimitiveRawState) {
    if (!allowLegacy) {
      throw rawNifStateError(
        'ENVIRONMENT_RAW_NIF_STATE_REQUIRED',
        '环境模型包缺少版本化 raw NIF 状态',
      );
    }
    return {
      schemaVersion: null,
      schemaName: null,
      status: 'legacy-unobserved',
      primitiveCount: primitives.length,
      rawNifStateSummary: null,
      rawStateComplete: false,
      runtimeConsumption: buildRuntimeConsumptionContract({
        rawFieldsRead: [],
        schemaVersion: null,
      }),
      batchAudit: buildBatchAudit(batches, { requireRawState: false }),
    };
  }
  if (!declaresSchema) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SCHEMA_MISSING',
      '环境模型包含 raw NIF 状态字段，但缺少 rawNifStateSchema',
    );
  }
  if (
    modelPackage.rawNifStateSchema
    !== ENVIRONMENT_NIF_RAW_STATE_SCHEMA
  ) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SCHEMA_UNSUPPORTED',
      `不支持的 rawNifStateSchema：${modelPackage.rawNifStateSchema}`,
      { schema: modelPackage.rawNifStateSchema },
    );
  }
  if (!declaresSummary) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SUMMARY_MISSING',
      '环境模型声明 rawNifStateSchema，但缺少 rawNifStateSummary',
    );
  }
  const computedSummary =
    summarizeEnvironmentRawNifPrimitives(primitives);
  const declaredSummary = validateEnvironmentRawNifStateSummary(
    modelPackage.rawNifStateSummary,
    { label: 'modelPackage.rawNifStateSummary' },
  );
  if (
    JSON.stringify(computedSummary)
    !== JSON.stringify(declaredSummary)
  ) {
    throw rawNifStateError(
      'ENVIRONMENT_RAW_NIF_STATE_SUMMARY_MISMATCH',
      'modelPackage.rawNifStateSummary 与逐 primitive 回读结果不一致',
    );
  }
  const runtimeConsumption = buildRuntimeConsumptionContract({
    rawFieldsRead: ['stencil', 'zBuffer'],
    schemaVersion: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
  });
  const batchAudit = buildBatchAudit(batches, { requireRawState: true });
  return {
    schemaVersion: ENVIRONMENT_NIF_RAW_STATE_SCHEMA,
    schemaName: ENVIRONMENT_NIF_RAW_STATE_SCHEMA_NAME,
    status: 'raw-validated-runtime-deferred',
    primitiveCount: computedSummary.primitiveCount,
    rawNifStateSummary: computedSummary,
    rawStateComplete: true,
    runtimeConsumption,
    batchAudit,
  };
}
