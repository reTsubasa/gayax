import { isTerrainForbidden } from './terrain.js';

export const ZPID_ARRIVAL_SOURCE =
  'server-spawn-goto-zone-source-plus-delta-tinfo-origin-xyz-fallback-v1';
export const ZPID_ARRIVAL_REASONS = Object.freeze({
  TINFO_FORBIDDEN: 'tinfo-forbidden',
});

function finiteNumber(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new TypeError(`${label} 必须是有限数值`);
  }
  return number;
}

function serverBounds(world) {
  const bounds = world?.original?.server?.bounds
    ?? world?.server?.bounds
    ?? world?.bounds;
  if (!bounds) {
    throw new TypeError('ZPID 落点缺少服务端 Zone 边界');
  }
  return bounds;
}

function serverOrigin(world) {
  const origin = world?.original?.server?.origin
    ?? world?.server?.origin
    ?? world?.origin;
  if (!origin) {
    throw new TypeError('ZPID 落点缺少服务端 Zone origin');
  }
  return origin;
}

function destinationOriginLocal(destinationWorld, bounds) {
  const origin = serverOrigin(destinationWorld);
  const x = Number.isFinite(Number(origin.localX))
    ? Number(origin.localX)
    : finiteNumber(origin.x, 'destination origin.x')
      - finiteNumber(bounds.minX, 'destination bounds.minX');
  const y = Number.isFinite(Number(origin.localY))
    ? Number(origin.localY)
    : finiteNumber(origin.y, 'destination origin.y')
      - finiteNumber(bounds.minY, 'destination bounds.minY');
  return {
    x,
    y,
    z: finiteNumber(origin.z, 'destination origin.z'),
  };
}

function deltaValues(direction) {
  const delta = direction?.delta;
  if (!delta || typeof delta !== 'object') {
    throw new TypeError('ZPID 方向缺少 delta');
  }
  return {
    dx: finiteNumber(delta.dx ?? 0, 'direction delta.dx'),
    dy: finiteNumber(delta.dy ?? 0, 'direction delta.dy'),
    dz: finiteNumber(delta.dz ?? 0, 'direction delta.dz'),
  };
}

export function resolveZpidArrival({
  sourceWorld,
  destinationWorld,
  direction,
  sourcePosition,
  isForbidden = null,
} = {}) {
  const sourceBounds = serverBounds(sourceWorld);
  const destinationBounds = serverBounds(destinationWorld);
  const sourceX = finiteNumber(sourcePosition?.x, 'sourcePosition.x');
  const sourceY = finiteNumber(sourcePosition?.y, 'sourcePosition.y');
  const sourceZ = finiteNumber(sourcePosition?.z, 'sourcePosition.z');
  const { dx, dy, dz } = deltaValues(direction);

  const candidate = {
    x: finiteNumber(sourceBounds.minX, 'source bounds.minX')
      + sourceX
      + dx
      - finiteNumber(destinationBounds.minX, 'destination bounds.minX'),
    y: finiteNumber(sourceBounds.minY, 'source bounds.minY')
      + sourceY
      + dy
      - finiteNumber(destinationBounds.minY, 'destination bounds.minY'),
    z: sourceZ + dz,
  };
  const origin = destinationOriginLocal(destinationWorld, destinationBounds);
  const forbidden = typeof isForbidden === 'function'
    ? Boolean(isForbidden(candidate.x, candidate.y))
    : isTerrainForbidden(
        destinationWorld?.terrain ?? null,
        candidate.x,
        candidate.y,
      );
  const selected = forbidden ? origin : candidate;

  return {
    x: selected.x,
    y: selected.y,
    z: selected.z,
    source: ZPID_ARRIVAL_SOURCE,
    zpid: Number.isSafeInteger(Number(direction?.zpid))
      ? Number(direction.zpid)
      : null,
    candidate: { ...candidate },
    origin: { ...origin },
    usedOriginFallback: forbidden,
    tinfoForbidden: forbidden,
    reason: forbidden
      ? ZPID_ARRIVAL_REASONS.TINFO_FORBIDDEN
      : null,
  };
}
