export const RF_W043_CONTRACT_SCHEMA = 'gayax-rf-w043-zone-announcement-contract-v1';
export const RF_W043_AUTHORITY_SCHEMA =
  'gayax-rf-w043-zone-announcement-authority-v1';
export const RF_W043_RESIDUAL_REGISTER_SCHEMA =
  'gayax-rf-w043-zone-announcement-residual-register-v1';
export const RF_W043_WORK_ITEM = 'RF-W043';
export const RF_W043_ISSUE = '#130';
export const RF_W043_ISSUE_NUMBER = 130;
export const RF_W043_ROUND = 126;
export const RF_W043_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W043_SCOPE = Object.freeze([
  'location-resolution',
  'zone-announcement',
  'session-authority',
  'state-machine',
  'tests',
  'traceability',
]);

export const RF_W043_LOCATION_SOURCE = Object.freeze({
  logicalPath: 'gayax-web/imports/gayax-client/lang/936/location.txt',
  bytes: 2_097,
  sha256: '1a9f05233ad0cc20e3b98834a0d8fb28573ad26ad0d769b0e879301d38fe0975',
  encoding: 'gbk',
  acp: 936,
  recordCount: 47,
});

export const RF_W043_ZONE_SOURCE = Object.freeze({
  logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
  bytes: 2_090,
  sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  encoding: 'gbk',
  acp: 936,
  recordCount: 49,
});

export const RF_W043_BIT0_ZONE_IDS = Object.freeze([
  107,
  120,
  121,
  131,
  122,
  221,
  222,
  321,
  322,
  420,
  520,
]);

export const RF_W043_DIRECT_NAME_WHITELIST = Object.freeze([
  120,
  121,
  122,
  221,
  222,
  321,
  322,
]);

export const RF_W043_MESSAGE_ID = 26;
export const RF_W043_ANNOUNCEMENT_TEMPLATE = '进入%s地区。';
export const RF_W043_WORLD_TO_CLIENT_SCALE = 20;
export const RF_W043_ZONE_COORDINATE_OFFSET = 10_000_000;
export const RF_W043_ZONE_COORDINATE_SCALE = 0.0001;
export const RF_W043_LOCATION_DISTANCE_SCALE = 100;
export const RF_W043_RADIUS_SCALE = 100;
export const RF_W043_ENGLISH_ACP = 1252;

export const RF_W043_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W043-R01',
    area: 'browser-runtime-wiring',
    status: 'closed',
    summary:
      'The browser HUD consumes session/travel zoneAnnouncementAuthority, resolves it through the W043 state machine, and emits branch/changed/suppressed/name telemetry.',
    boundary: 'browserLocationTriggerWired=true',
  }),
  Object.freeze({
    id: 'RF-W043-R02',
    area: 'zone321-browser-announcement',
    status: 'closed',
    summary:
      'Zone 321 direct-name refresh suppresses the 0x1a announcement in the browser while preserving HUD, main map, generation, and arrival feedback.',
    boundary: 'zone321SuppressionWiredInBrowser=true',
  }),
  Object.freeze({
    id: 'RF-W043-R03',
    area: 'classic-title-animation',
    status: 'open',
    summary:
      'The 14-step original title animation schedule is described by E123 but not rendered by the browser; this slice returns the announcement descriptor only.',
    boundary: 'classicTitleAnimationWired=false',
  }),
  Object.freeze({
    id: 'RF-W043-R04',
    area: 'live-client-runtime-evidence',
    status: 'open',
    summary:
      'Live client message rendering, audio, and pixel observations remain unperformed; evidence is static source analysis plus deterministic JavaScript state-machine fixtures.',
    boundary: 'liveRuntimeObserved=false',
  }),
]);

export const RF_W043_ASSERTION_NAMES = Object.freeze([
  'frozen-sources-and-hashes-pinned',
  'location-table-47-records-and-id-unique',
  'zones-table-49-records-and-runtime-flags',
  'bit0-set-and-direct-whitelist-closed',
  'zone321-type-flags-and-suppression-boundary',
  'starter-spawn-zones-map-to-location-names',
  'classic-nearest-distance-strict-tie',
  'acp-locale-selection',
  'strict-radius-boundary',
  'sequence-flag-fallback-reentry',
  'same-pointer-flag-clear-semantics',
  'zone-fallback-bit1-half-open-order',
  'zone-id-zero-reuses-current-name',
  'bit0-resolver-and-direct-branch-routing',
  'unlisted-bit0-no-name-update',
  'session-payload-authority-serializable',
  'browser-w042-freeze-boundary-preserved',
  'manifest-self-exclusion-exact-set',
]);

const ZONE_BIT_BIT0 = 1;
const ZONE_BIT_BIT1 = 2;
const DIRECT_NAME_WHITELIST_SET = new Set(RF_W043_DIRECT_NAME_WHITELIST);

function finiteNumberOrNull(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function canonicalDistance(value) {
  const rounded = Math.round(value);
  return Math.abs(value - rounded) < 1e-9 ? rounded : value;
}

function normalizeState(state) {
  return {
    cachedName: typeof state?.cachedName === 'string'
      ? state.cachedName
      : null,
    cachedRef: typeof state?.cachedRef === 'string'
      ? state.cachedRef
      : null,
    radiusFlag: Boolean(state?.radiusFlag),
  };
}

function locationName(record, acp) {
  if (Number(acp) === RF_W043_ENGLISH_ACP) {
    return record.enName ?? record.en ?? record.cnName ?? record.cn ?? null;
  }
  return record.cnName ?? record.cn ?? record.enName ?? record.en ?? null;
}

function locationRef(record, index, acp) {
  const english = Number(acp) === RF_W043_ENGLISH_ACP;
  if (english && typeof record.enRef === 'string') return record.enRef;
  if (!english && typeof record.cnRef === 'string') return record.cnRef;
  const order = Number.isInteger(record.order)
    ? record.order
    : Number.isInteger(record.index)
      ? record.index
      : index;
  return `loc:${order}:${english ? 'en' : 'cn'}`;
}

function zoneRef(record) {
  if (typeof record?.nameRef === 'string') return record.nameRef;
  return `zone:${record?.id}`;
}

function normalizeBounds(bounds) {
  if (!bounds || typeof bounds !== 'object') return null;
  const minX = finiteNumberOrNull(bounds.minX);
  const minY = finiteNumberOrNull(bounds.minY);
  const declaredMaxX = finiteNumberOrNull(bounds.maxX);
  const declaredMaxY = finiteNumberOrNull(bounds.maxY);
  const declaredWidth = finiteNumberOrNull(bounds.width);
  const declaredHeight = finiteNumberOrNull(bounds.height);
  const width = declaredWidth
    ?? (declaredMaxX !== null && minX !== null ? declaredMaxX - minX : null);
  const height = declaredHeight
    ?? (declaredMaxY !== null && minY !== null ? declaredMaxY - minY : null);
  if (
    minX === null
    || minY === null
    || width === null
    || height === null
  ) {
    return null;
  }
  return {
    minX,
    minY,
    maxX: declaredMaxX ?? minX + width,
    maxY: declaredMaxY ?? minY + height,
    width,
    height,
  };
}

function resolveClassicWorldPoint(input, authority, zoneContext) {
  const explicitWorldX = finiteNumberOrNull(input?.worldX);
  const explicitWorldY = finiteNumberOrNull(input?.worldY);
  if (explicitWorldX !== null && explicitWorldY !== null) {
    return { x: explicitWorldX, y: explicitWorldY };
  }
  const localX = finiteNumberOrNull(input?.x);
  const localY = finiteNumberOrNull(input?.y);
  const bounds = normalizeBounds(zoneContext?.serverBounds);
  if (
    localX === null
    || localY === null
    || bounds === null
  ) {
    return null;
  }
  return {
    x: (localX + bounds.minX) * RF_W043_WORLD_TO_CLIENT_SCALE,
    y: (localY + bounds.minY) * RF_W043_WORLD_TO_CLIENT_SCALE,
  };
}

function zoneCoordinate(worldCoordinate) {
  return Math.floor(
    (worldCoordinate + RF_W043_ZONE_COORDINATE_OFFSET)
      * RF_W043_ZONE_COORDINATE_SCALE,
  );
}

function resolveZoneContext(authority, requestedZoneId) {
  const zones = Array.isArray(authority?.zones) ? authority.zones : [];
  const requestedId = finiteNumberOrNull(requestedZoneId);
  const authorityId = finiteNumberOrNull(authority?.currentZone?.id);
  const zoneId = requestedId ?? authorityId;
  const record = zones.find((zone) => Number(zone.id) === zoneId) ?? null;
  const currentMeta = authority?.currentZone
    && Number(authority.currentZone.id) === zoneId
    ? authority.currentZone
    : null;
  return {
    zoneId,
    record,
    name: record?.name ?? currentMeta?.name ?? null,
    runtimeFlags: record?.runtimeFlags ?? currentMeta?.runtimeFlags ?? 0,
    serverBounds: currentMeta?.serverBounds ?? null,
    ref: record ? zoneRef(record) : zoneId === null ? null : `zone:${zoneId}`,
  };
}

function emptyFallback(zoneContext, worldPoint = null) {
  return {
    used: false,
    foundCurrent: Boolean(zoneContext?.record),
    scanned: false,
    zoneX: worldPoint ? zoneCoordinate(worldPoint.x) : null,
    zoneY: worldPoint ? zoneCoordinate(worldPoint.y) : null,
    matchedRecordIndex: null,
    matchedZoneId: null,
    name: zoneContext?.name ?? null,
    nameRef: zoneContext?.ref ?? null,
  };
}

function lookupZoneFallback(authority, zoneContext, worldPoint) {
  const zones = Array.isArray(authority?.zones) ? authority.zones : [];
  const zoneX = zoneCoordinate(worldPoint.x);
  const zoneY = zoneCoordinate(worldPoint.y);
  if (!zoneContext.record) {
    return {
      used: true,
      foundCurrent: false,
      scanned: false,
      zoneX,
      zoneY,
      matchedRecordIndex: null,
      matchedZoneId: null,
      name: null,
      nameRef: null,
    };
  }
  if ((Number(zoneContext.runtimeFlags) & ZONE_BIT_BIT1) === 0) {
    return {
      used: true,
      foundCurrent: true,
      scanned: false,
      zoneX,
      zoneY,
      matchedRecordIndex: null,
      matchedZoneId: zoneContext.record.id,
      name: zoneContext.name,
      nameRef: zoneContext.ref,
    };
  }
  for (let index = 0; index < zones.length; index += 1) {
    const candidate = zones[index];
    if ((Number(candidate.runtimeFlags) & ZONE_BIT_BIT1) === 0) continue;
    const xMin = Number(candidate.xMin);
    const yMin = Number(candidate.yMin);
    const xMax = Number.isFinite(Number(candidate.xMaxExclusive))
      ? Number(candidate.xMaxExclusive)
      : xMin + Number(candidate.width);
    const yMax = Number.isFinite(Number(candidate.yMaxExclusive))
      ? Number(candidate.yMaxExclusive)
      : yMin + Number(candidate.height);
    if (
      zoneX >= xMin
      && zoneX < xMax
      && zoneY >= yMin
      && zoneY < yMax
    ) {
      const usesCurrentName = Number(candidate.id) === 0;
      return {
        used: true,
        foundCurrent: true,
        scanned: true,
        zoneX,
        zoneY,
        matchedRecordIndex: Number.isInteger(candidate.order)
          ? candidate.order
          : index,
        matchedZoneId: candidate.id,
        name: usesCurrentName ? zoneContext.name : candidate.name,
        nameRef: usesCurrentName ? zoneContext.ref : zoneRef(candidate),
      };
    }
  }
  return {
    used: true,
    foundCurrent: true,
    scanned: true,
    zoneX,
    zoneY,
    matchedRecordIndex: null,
    matchedZoneId: null,
    name: zoneContext.name,
    nameRef: zoneContext.ref,
  };
}

function publicFallback(fallback) {
  const {
    name: ignoredName,
    nameRef: ignoredNameRef,
    ...payload
  } = fallback;
  return payload;
}

function baseLocationResult({
  state,
  name = null,
  nameRef = null,
  changed = false,
  event,
  source = event,
  nearest = null,
  nearestRecordId = null,
  nearestIndex = null,
  nearestDistance = null,
  nearestRadius = null,
  nearestRadiusRaw = null,
  insideRadius = false,
  fallback = null,
  worldPoint = null,
}) {
  return {
    state,
    changed,
    event,
    source,
    name,
    outputText: name,
    cacheRef: state.cachedRef,
    outputRef: nameRef,
    flag: state.radiusFlag,
    insideRadius,
    nearestRecordId,
    nearestIndex,
    nearestDistance,
    nearestRadius,
    nearestRadiusRaw,
    nearestRecord: nearest,
    fallback: publicFallback(fallback ?? emptyFallback(null, worldPoint)),
    worldX: worldPoint?.x ?? null,
    worldY: worldPoint?.y ?? null,
  };
}

export function createZoneAnnouncementState(initial = {}) {
  return normalizeState(initial);
}

export function resolveClassicLocation(state, authority, input = {}) {
  const previous = normalizeState(state);
  const zoneContext = resolveZoneContext(authority, input?.zoneId);
  const worldPoint = resolveClassicWorldPoint(input, authority, zoneContext);
  const records = Array.isArray(authority?.locationRecords)
    ? authority.locationRecords
    : [];
  if (records.length === 0) {
    return baseLocationResult({
      state: previous,
      name: previous.cachedName,
      event: 'empty-location-table',
      fallback: emptyFallback(zoneContext, worldPoint),
      worldPoint,
    });
  }
  if (!worldPoint) {
    return baseLocationResult({
      state: previous,
      name: previous.cachedName,
      event: 'missing-server-bounds',
      fallback: emptyFallback(zoneContext),
    });
  }

  let nearestIndex = 0;
  let nearest = records[0];
  let nearestDistance = canonicalDistance(Math.hypot(
    Number(nearest.x) * RF_W043_LOCATION_DISTANCE_SCALE - worldPoint.x,
    Number(nearest.y) * RF_W043_LOCATION_DISTANCE_SCALE - worldPoint.y,
  ));
  for (let index = 1; index < records.length; index += 1) {
    const candidate = records[index];
    const distance = canonicalDistance(Math.hypot(
      Number(candidate.x) * RF_W043_LOCATION_DISTANCE_SCALE - worldPoint.x,
      Number(candidate.y) * RF_W043_LOCATION_DISTANCE_SCALE - worldPoint.y,
    ));
    if (distance < nearestDistance) {
      nearest = candidate;
      nearestIndex = index;
      nearestDistance = distance;
    }
  }

  const candidateName = locationName(nearest, input?.acp ?? 936);
  const candidateRef = locationRef(nearest, nearestIndex, input?.acp ?? 936);
  const radiusRaw = Number(nearest.radius);
  const nearestRadius = radiusRaw * RF_W043_RADIUS_SCALE;
  const insideRadius = nearestDistance < nearestRadius;
  const nextState = { ...previous };
  if (!insideRadius) nextState.radiusFlag = false;

  const shared = {
    nearest,
    nearestRecordId: nearest.id ?? null,
    nearestIndex: Number.isInteger(nearest.order)
      ? nearest.order
      : nearestIndex,
    nearestDistance,
    nearestRadius,
    nearestRadiusRaw: radiusRaw,
    insideRadius,
    worldPoint,
  };

  if (insideRadius && candidateRef !== previous.cachedRef) {
    nextState.cachedName = candidateName;
    nextState.cachedRef = candidateRef;
    nextState.radiusFlag = true;
    return baseLocationResult({
      ...shared,
      state: nextState,
      name: candidateName,
      nameRef: candidateRef,
      changed: true,
      event: 'radius-name-change',
      source: 'radius-new-pointer',
      fallback: emptyFallback(zoneContext, worldPoint),
    });
  }

  if (insideRadius && nextState.radiusFlag) {
    return baseLocationResult({
      ...shared,
      state: nextState,
      name: previous.cachedName,
      nameRef: previous.cachedRef,
      changed: false,
      event: 'radius-cached',
      source: 'radius-same-pointer-flag-set',
      fallback: emptyFallback(zoneContext, worldPoint),
    });
  }

  const fallback = lookupZoneFallback(authority, zoneContext, worldPoint);
  if (
    fallback.nameRef !== null
    && fallback.nameRef !== nextState.cachedRef
  ) {
    nextState.cachedName = fallback.name;
    nextState.cachedRef = fallback.nameRef;
    const flagClearRadius = insideRadius && !nextState.radiusFlag;
    return baseLocationResult({
      ...shared,
      state: nextState,
      name: fallback.name,
      nameRef: fallback.nameRef,
      changed: true,
      event: flagClearRadius
        ? 'radius-flag-clear-zone-name-change'
        : 'zone-fallback-name-change',
      source: flagClearRadius
        ? 'radius-same-pointer-flag-clear-zone'
        : 'zone-fallback',
      fallback,
    });
  }

  const flagClearRadius = insideRadius && !nextState.radiusFlag;
  return baseLocationResult({
    ...shared,
    state: nextState,
    name: nextState.cachedName,
    nameRef: nextState.cachedRef,
    changed: false,
    event: flagClearRadius
      ? 'radius-flag-clear-zone-cached'
      : 'zone-fallback-cached',
    source: flagClearRadius
      ? 'radius-same-pointer-flag-clear-zone-cached'
      : 'zone-fallback-cached',
    fallback,
  });
}

function announcementFor(name) {
  const text = RF_W043_ANNOUNCEMENT_TEMPLATE.replace('%s', name);
  return {
    messageId: RF_W043_MESSAGE_ID,
    template: RF_W043_ANNOUNCEMENT_TEMPLATE,
    name,
    text,
  };
}

export function resolveZoneRefresh(state, authority, input = {}) {
  const previous = normalizeState(state);
  const zoneContext = resolveZoneContext(authority, input?.zoneId);
  const zoneId = zoneContext.zoneId;
  const hasBit0 = (Number(zoneContext.runtimeFlags) & ZONE_BIT_BIT0) !== 0;

  if (hasBit0) {
    if (!DIRECT_NAME_WHITELIST_SET.has(Number(zoneId))) {
      return {
        ...baseLocationResult({
          state: previous,
          name: previous.cachedName,
          nameRef: previous.cachedRef,
          event: 'zone-direct-name-unlisted',
          fallback: emptyFallback(zoneContext),
        }),
        branch: 'zone-direct-name-unlisted',
        directNameRefresh: false,
        shouldAnnounce: false,
        text: null,
        announcement: null,
      };
    }
    const directName = zoneContext.name;
    const directRef = zoneContext.ref;
    const nextState = {
      ...previous,
      cachedName: directName,
      cachedRef: directRef,
    };
    const changed = directRef !== previous.cachedRef;
    return {
      ...baseLocationResult({
        state: nextState,
        name: directName,
        nameRef: directRef,
        changed,
        event: 'zone-direct-name',
        source: 'direct-zone-name-refresh',
        fallback: emptyFallback(zoneContext),
      }),
      branch: 'zone-direct-name',
      directNameRefresh: true,
      shouldAnnounce: false,
      text: null,
      announcement: null,
    };
  }

  const resolved = resolveClassicLocation(previous, authority, input);
  const shouldAnnounce = resolved.changed
    && typeof resolved.name === 'string'
    && resolved.name.length > 0;
  const announcement = shouldAnnounce
    ? announcementFor(resolved.name)
    : null;
  return {
    ...resolved,
    branch: 'location-resolver',
    directNameRefresh: false,
    shouldAnnounce,
    text: announcement?.text ?? null,
    announcement,
  };
}

export function stableJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableJson(entry)).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map((key) => (
    `${JSON.stringify(key)}:${stableJson(value[key])}`
  )).join(',')}}`;
}

export function assertRfW043ContractInvariants(contract) {
  if (!contract || contract.schema !== RF_W043_CONTRACT_SCHEMA) {
    throw new Error('RF-W043 contract schema mismatch');
  }
  if (
    contract.workItem !== RF_W043_WORK_ITEM
    || contract.issue !== RF_W043_ISSUE
    || contract.issueNumber !== RF_W043_ISSUE_NUMBER
    || contract.round !== RF_W043_ROUND
  ) {
    throw new Error('RF-W043 contract identity mismatch');
  }
  if (
    !Array.isArray(contract.assertions)
    || contract.assertions.length !== RF_W043_ASSERTION_NAMES.length
    || contract.assertions.some((entry) => entry.passed !== true)
    || contract.assertions.map((entry) => entry.name).join('|')
      !== RF_W043_ASSERTION_NAMES.join('|')
  ) {
    throw new Error('RF-W043 contract assertions incomplete');
  }
  if (
    contract.sources?.location?.bytes !== RF_W043_LOCATION_SOURCE.bytes
    || contract.sources?.location?.sha256
      !== RF_W043_LOCATION_SOURCE.sha256
    || contract.sources?.zones?.bytes !== RF_W043_ZONE_SOURCE.bytes
    || contract.sources?.zones?.sha256 !== RF_W043_ZONE_SOURCE.sha256
  ) {
    throw new Error('RF-W043 frozen source mismatch');
  }
  const bit0 = contract.authoritySummary?.bit0ZoneIds;
  const whitelist =
    contract.authoritySummary?.directNameWhitelist;
  if (
    !Array.isArray(bit0)
    || bit0.join('|') !== RF_W043_BIT0_ZONE_IDS.join('|')
    || !Array.isArray(whitelist)
    || whitelist.join('|')
      !== RF_W043_DIRECT_NAME_WHITELIST.join('|')
  ) {
    throw new Error('RF-W043 bit0/whitelist mismatch');
  }
  if (
    contract.authoritySummary?.locationRecordCount !== 47
    || contract.authoritySummary?.zoneRecordCount !== 49
    || contract.zone321?.runtimeFlags !== 5
    || contract.zone321?.suppressesAnnouncement !== true
  ) {
    throw new Error('RF-W043 authority summary mismatch');
  }
  return true;
}

export function assertRfW043ResidualRegisterInvariants(register) {
  if (
    !register
    || register.schema !== RF_W043_RESIDUAL_REGISTER_SCHEMA
    || register.workItem !== RF_W043_WORK_ITEM
  ) {
    throw new Error('RF-W043 residual register schema mismatch');
  }
  if (
    !Array.isArray(register.residuals)
    || register.residuals.length !== RF_W043_RESIDUAL_SPECS.length
    || register.residuals.some((entry, index) => (
      entry.id !== RF_W043_RESIDUAL_SPECS[index].id
      || entry.boundary !== RF_W043_RESIDUAL_SPECS[index].boundary
      || entry.status !== RF_W043_RESIDUAL_SPECS[index].status
      || entry.remainsOpen !== (entry.status === 'open')
      || (entry.status === 'closed'
        && (!Array.isArray(entry.closedByEvidence)
          || entry.closedByEvidence.length === 0))
      || (entry.status === 'open'
        && (!Array.isArray(entry.closedByEvidence)
          || entry.closedByEvidence.length !== 0))
    ))
  ) {
    throw new Error('RF-W043 residual register mismatch');
  }
  return true;
}
