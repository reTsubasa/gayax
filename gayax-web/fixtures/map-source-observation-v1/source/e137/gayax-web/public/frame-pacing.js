export const GAME_FRAME_MIN_INTERVAL_MS = 4;
export const GAME_FRAME_TOLERANCE_RATIO = 1 / 8;
export const GAME_FRAME_MAX_TOLERANCE_MS = 0.75;

function normalizeIntervalMs(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0
    ? numeric
    : GAME_FRAME_MIN_INTERVAL_MS;
}

function normalizeToleranceMs(value, intervalMs) {
  const numeric = Number(value);
  const fallback = Math.min(
    GAME_FRAME_MAX_TOLERANCE_MS,
    intervalMs * GAME_FRAME_TOLERANCE_RATIO,
  );
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : fallback;
}

export function createGameFramePacer({
  minIntervalMs = GAME_FRAME_MIN_INTERVAL_MS,
  toleranceMs,
} = {}) {
  const intervalMs = normalizeIntervalMs(minIntervalMs);
  const jitterToleranceMs = normalizeToleranceMs(toleranceMs, intervalMs);
  let lastAcceptedAt = null;
  let accepted = 0;
  let skipped = 0;

  return {
    shouldRender(timestamp) {
      const nextTimestamp = Number(timestamp);
      if (!Number.isFinite(nextTimestamp)) {
        accepted += 1;
        return true;
      }
      if (lastAcceptedAt !== null) {
        const elapsedMs = nextTimestamp - lastAcceptedAt;
        if (
          elapsedMs >= 0
          && elapsedMs < intervalMs - jitterToleranceMs
        ) {
          skipped += 1;
          return false;
        }
      }
      lastAcceptedAt = nextTimestamp;
      accepted += 1;
      return true;
    },
    reset() {
      lastAcceptedAt = null;
      accepted = 0;
      skipped = 0;
    },
    snapshot() {
      return {
        minIntervalMs: intervalMs,
        toleranceMs: jitterToleranceMs,
        lastAcceptedAt,
        accepted,
        skipped,
      };
    },
  };
}
