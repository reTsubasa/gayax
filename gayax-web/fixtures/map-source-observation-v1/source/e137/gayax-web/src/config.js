import { fileURLToPath } from 'node:url';
import path from 'node:path';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 3000),
  dbPath: process.env.DB_PATH || path.join(rootDir, 'data', 'gayax-web.sqlite'),
  publicDir: path.join(rootDir, 'public'),
  sessionTtlMs: 7 * 24 * 60 * 60 * 1000,
  ticketTtlMs: 60 * 1000,
  pendingSocketTtlMs: 5 * 1000,
  tickRate: 20,
  tickMaxCatchUpMs: Number(process.env.TICK_MAX_CATCH_UP_MS || 500),
  snapshotRate: 10,
  persistIntervalMs: 5 * 1000,
  moveSpeed: 100,
  jumpInitialSpeed: 25,
  jumpGravity: 49,
  jumpLandingCooldownMs: 100,
  jumpGroundSnapDistance: 1.2,
  characterRadius: 18,
  npcInteractionRange: 180,
  mobInterestRadius: 800,
  mobSpatialBucketSize: 512,
  mobRepopCheckIntervalMs: 6000,
  mobRadius: 18,
  mobAiEnabled: true,
  mobAiCandidateRadius: 1000,
  mobAiSafeRadius: 150,
  playerRespawnDelayMs: 3000,
  playerSpawnProtectionMs: 2500,
  maxMessageBytes: 8 * 1024,
  maxPlayersPerWorldPerUser: 3,
  inventorySlots: 24,
};
