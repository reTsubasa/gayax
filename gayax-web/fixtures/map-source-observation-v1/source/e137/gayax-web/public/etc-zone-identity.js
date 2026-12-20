export const ETC_ZONE_CANONICAL_SCENE_IDS = Object.freeze([
  '120',
  '121',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '520',
]);

export const ETC_ZONE_ACTIVE_INTERIOR_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '322',
  '520',
]);

export const ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID = Object.freeze({
  122: '222',
  322: '222',
});

export const ETC_ZONE_SERVER_ONLY_SHADOW_IDS = Object.freeze(['420']);

export const ETC_ZONE_RAW_NAMES = Object.freeze([
  'v121.raw',
  'v131.raw',
  'v220.raw',
  'v221.raw',
  'v222.raw',
  'v320.raw',
  'v321.raw',
  'v520.raw',
]);

export const ETC_ZONE_AUXILIARY_NIF_NAMES = Object.freeze([
  'v220.nif',
  'v520.nif',
]);

export const ETC_ZONE_TEXTURE_NAME_PATTERN =
  /^z(?:120|121|131|220|221|222|320|321|520)_\d{2}\.png$/;

export const ETC_ZONE_ALIAS_SOURCE_RULE =
  'client-zone-loader: (zoneId % 100) === 0x16 -> /z222.NIF + /z222.tob + v222.raw';

const CANONICAL_SCENE_ID_SET = new Set(ETC_ZONE_CANONICAL_SCENE_IDS);
const ACTIVE_INTERIOR_ID_SET = new Set(ETC_ZONE_ACTIVE_INTERIOR_IDS);
const SERVER_ONLY_SHADOW_ID_SET = new Set(ETC_ZONE_SERVER_ONLY_SHADOW_IDS);

function normalizeEtcZoneId(value) {
  const match = /^(?:z)?(\d{3})(?:\.(?:nif|json))?$/i.exec(
    String(value ?? '').trim(),
  );
  return match?.[1] ?? null;
}

export function isEtcZoneCanonicalSceneId(value) {
  const id = normalizeEtcZoneId(value);
  return id !== null && CANONICAL_SCENE_ID_SET.has(id);
}

export function isEtcZoneActiveInteriorId(value) {
  const id = normalizeEtcZoneId(value);
  return id !== null && ACTIVE_INTERIOR_ID_SET.has(id);
}

export function isEtcZoneAliasSceneId(value) {
  const id = normalizeEtcZoneId(value);
  return id !== null
    && Object.hasOwn(ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID, id);
}

export function isEtcZoneServerOnlyShadowId(value) {
  const id = normalizeEtcZoneId(value);
  return id !== null && SERVER_ONLY_SHADOW_ID_SET.has(id);
}

export function resolveEtcZoneSceneAssetId(value) {
  const id = normalizeEtcZoneId(value);
  if (id === null || SERVER_ONLY_SHADOW_ID_SET.has(id)) return null;
  if (CANONICAL_SCENE_ID_SET.has(id)) return id;
  return ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID[id] ?? null;
}

export function getEtcZoneSceneIdentity(value) {
  const id = normalizeEtcZoneId(value);
  const assetZoneId = resolveEtcZoneSceneAssetId(id);
  if (id === null || assetZoneId === null) return null;
  const isAlias = assetZoneId !== id;
  return Object.freeze({
    logicalZoneId: id,
    assetZoneId,
    isAlias,
    aliasRule: isAlias ? ETC_ZONE_ALIAS_SOURCE_RULE : null,
    sourceEntryName: `/z${assetZoneId}.NIF`,
  });
}
