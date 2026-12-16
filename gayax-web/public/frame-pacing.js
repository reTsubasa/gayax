export const GAME_FRAME_MIN_INTERVAL_MS = 9;

function normalizeIntervalMs(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0
    ? numeric
    : GAME_FRAME_MIN_INTERVAL_MS;
}

export function createGameFramePacer({
  minIntervalMs = GAME_FRAME_MIN_INTERVAL_MS,
} = {}) {
  const intervalMs = normalizeIntervalMs(minIntervalMs);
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
        if (elapsedMs >= 0 && elapsedMs < intervalMs) {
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
        lastAcceptedAt,
        accepted,
        skipped,
      };
    },
  };
}
