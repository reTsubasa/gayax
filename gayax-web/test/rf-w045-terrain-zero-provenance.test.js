import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W045_ASSERTION_NAMES,
  RF_W045_CLASSIFICATIONS,
  RF_W045_CONTRACT_SCHEMA,
  RF_W045_FALLBACK_ZERO_ZONE_IDS,
  RF_W045_RECORD_SCHEMA,
  RF_W045_RESIDUAL_SPECS,
  TerrainGroundProvenanceError,
  assertRfW045ContractInvariants,
  assertRfW045ResidualRegisterInvariants,
  assertTerrainGroundProvenance,
  canonicalJson,
  canUseGroundAsAuthoritativeSupport,
  createRfW045ResidualRegister,
  isAuthoritativeTerrainZero,
  normalizeTerrainSupportProvenance,
} from '../public/rf-w045-terrain-zero-provenance-contract.js';
import {
  resolveBaseOnlyCode2Support,
} from '../public/predicted-movement.js';
import {
  JUMP_PHYSICS_DEFAULTS,
  resolveBaseOnlySupportState,
} from '../src/jump-physics.js';
import {
  getTerrain,
} from '../src/terrain.js';
import {
  getTerrainHeightSampler,
  resolveTerrainBaseOnlyCode2SupportState,
} from '../src/terrain-height.js';
import {
  RF_W045_OUTPUT_DIRECTORY_RELATIVE,
  RF_W045_VERIFIER_ARTIFACT_NAMES,
  createRfW045Bundle,
  runRfW045VerifierCli,
  verifyRfW045BundleIntegrity,
  verifyRfW045OutputDirectory,
  writeRfW045Artifacts,
} from '../scripts/verify-rf-w045-terrain-zero-provenance.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(webRoot, '..');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function tempDirectory(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function missingServerSupport(zoneId, fallbackGround = 0) {
  return resolveTerrainBaseOnlyCode2SupportState({
    terrain: null,
    zoneId,
    xClient: 100,
    yClient: 200,
    zClient: 0,
    radius: 180,
    mode: 1,
    fallbackGround,
  });
}

function missingClientSupport(fallbackGround = 0) {
  return resolveBaseOnlyCode2Support({
    terrain: null,
    terrainAvailable: false,
    x: 5,
    y: 10,
    z: 0,
    baseHeight: null,
    fallbackGround,
  });
}

function presentServerSupport(zoneId, x, y, z, fallbackGround = 999) {
  return resolveTerrainBaseOnlyCode2SupportState({
    terrain: getTerrain(zoneId),
    zoneId,
    xClient: x * 20,
    yClient: y * 20,
    zClient: z * 20,
    radius: 180,
    mode: 1,
    fallbackGround,
  });
}

function presentClientSupport(zoneId, x, y, z, fallbackGround = 999) {
  const terrain = getTerrain(zoneId);
  const baseHeight = getTerrainHeightSampler(terrain).elevation(x, y);
  return {
    baseHeight,
    support: resolveBaseOnlyCode2Support({
      terrain,
      terrainAvailable: true,
      x,
      y,
      z,
      baseHeight,
      radiusClient: 180,
      mode: 1,
      fallbackGround,
    }),
  };
}

function expectProvenanceError(fn, expectedCode, pattern = null) {
  assert.throws(
    fn,
    (error) => {
      assert.ok(error instanceof TerrainGroundProvenanceError);
      assert.equal(error.code, expectedCode);
      if (pattern) assert.match(error.message, pattern);
      return true;
    },
  );
}

test('RF-W045 常量、唯一断言名、残余与分类边界闭合', () => {
  assert.equal(RF_W045_CONTRACT_SCHEMA.startsWith('gayax-rf-w045-'), true);
  assert.equal(RF_W045_RECORD_SCHEMA.startsWith('gayax-rf-w045-'), true);
  assert.deepEqual(
    RF_W045_FALLBACK_ZERO_ZONE_IDS,
    ['120', '220', '320', '520'],
  );
  assert.equal(new Set(RF_W045_ASSERTION_NAMES).size, RF_W045_ASSERTION_NAMES.length);
  assert.ok(RF_W045_ASSERTION_NAMES.length >= 15);
  assert.deepEqual(
    Object.values(RF_W045_CLASSIFICATIONS).sort(),
    [
      'authoritative-terrain-height',
      'authoritative-terrain-zero',
      'missing-terrain-failure-fallback',
      'missing-terrain-failure-fallback-zero',
      'non-authoritative-fallback',
      'non-authoritative-fallback-zero',
    ],
  );
  const register = createRfW045ResidualRegister();
  assert.equal(assertRfW045ResidualRegisterInvariants(register), true);
  assert.deepEqual(
    register.residuals.map((entry) => entry.id),
    RF_W045_RESIDUAL_SPECS.map((entry) => entry.id),
  );
  assert.equal(register.residuals.length, 4);
  assert.equal(register.residuals.every((entry) => entry.status === 'open'), true);
});

test('RF-W045 120/220/320/520 的真实支撑输出保持失败回退零来源', () => {
  for (const zoneId of RF_W045_FALLBACK_ZERO_ZONE_IDS) {
    const server = missingServerSupport(zoneId, 0);
    const client = missingClientSupport(0);
    const serverRecord = normalizeTerrainSupportProvenance(server, {
      fixtureId: `${zoneId}-server`,
      zoneId,
      channel: 'server',
      role: 'missing-terrain',
    });
    const clientRecord = normalizeTerrainSupportProvenance(client, {
      fixtureId: `${zoneId}-client`,
      zoneId,
      channel: 'client',
      role: 'missing-terrain',
    });
    for (const record of [serverRecord, clientRecord]) {
      assert.equal(record.classification, 'missing-terrain-failure-fallback-zero');
      assert.equal(record.zeroValue, true);
      assert.equal(record.zeroClassification, 'missing-terrain-failure-fallback-zero');
      assert.equal(record.terrainAvailable, false);
      assert.equal(record.ground, 0);
      assert.equal(record.returnCode, null);
      assert.equal(record.usedCode2, false);
      assert.equal(record.appliedToMovement, false);
      assert.equal(record.appliedBaseHeightWorld, null);
      assert.equal(record.baseHeightWorld, null);
      assert.equal(record.fallbackGround, 0);
      assert.equal(record.blocker.code, 'terrain-unavailable');
      assert.equal(record.reason, 'terrain-unavailable');
      assert.equal(record.authoritativeGround, false);
      assert.equal(record.usableAsTerrainElevation, false);
      assert.equal(canUseGroundAsAuthoritativeSupport(record), false);
      assert.equal(isAuthoritativeTerrainZero(record), false);
      assert.equal(assertTerrainGroundProvenance(record), true);
    }
  }
});

test('RF-W045 Zone 410 的 0 是 code2 权威零，且不受 fallbackGround 影响', () => {
  const server = presentServerSupport('410', 2500, 2500, 0, 999);
  const client = presentClientSupport('410', 2500, 2500, 0, 999);
  assert.equal(client.baseHeight, 0);
  const serverRecord = normalizeTerrainSupportProvenance(server, {
    fixtureId: '410-server',
    zoneId: '410',
    channel: 'server',
    role: 'authoritative-zero',
  });
  const clientRecord = normalizeTerrainSupportProvenance(client.support, {
    fixtureId: '410-client',
    zoneId: '410',
    channel: 'client',
    role: 'authoritative-zero',
  });
  for (const record of [serverRecord, clientRecord]) {
    assert.equal(record.classification, 'authoritative-terrain-zero');
    assert.equal(record.zeroValue, true);
    assert.equal(record.zeroClassification, 'authoritative-terrain-zero');
    assert.equal(record.terrainAvailable, true);
    assert.equal(record.ground, 0);
    assert.equal(record.returnCode, 2);
    assert.equal(record.usedCode2, true);
    assert.equal(record.appliedToMovement, true);
    assert.equal(record.baseGround, 0);
    assert.equal(record.baseHeightWorld, 0);
    assert.equal(record.appliedBaseHeightWorld, 0);
    assert.equal(record.fallbackGround, 999);
    assert.equal(record.blocker, null);
    assert.equal(record.reason, null);
    assert.equal(record.authoritativeGround, true);
    assert.equal(record.usableAsTerrainElevation, true);
    assert.equal(canUseGroundAsAuthoritativeSupport(record), true);
    assert.equal(isAuthoritativeTerrainZero(record), true);
    assert.equal(assertTerrainGroundProvenance(record), true);
  }
  const serverComparable = { ...serverRecord };
  const clientComparable = { ...clientRecord };
  for (const record of [serverComparable, clientComparable]) {
    delete record.fixtureId;
    delete record.channel;
  }
  assert.equal(canonicalJson(serverComparable), canonicalJson(clientComparable));
});

test('RF-W045 非零权威高度、非权威回退零和非零失败回退均可区分', () => {
  const authoritative = presentServerSupport('199', 7655, 15000, 47.4279999999997, 999);
  const authoritativeRecord = normalizeTerrainSupportProvenance(authoritative, {
    fixtureId: '199-authoritative-height',
    zoneId: '199',
    channel: 'server',
  });
  assert.equal(authoritativeRecord.classification, 'authoritative-terrain-height');
  assert.equal(authoritativeRecord.zeroValue, false);
  assert.equal(authoritativeRecord.zeroClassification, null);
  assert.equal(authoritativeRecord.authoritativeGround, true);
  assert.ok(Math.abs(authoritativeRecord.ground - 47.4279999999997) < 1e-9);
  assert.equal(canUseGroundAsAuthoritativeSupport(authoritativeRecord), true);
  assert.equal(isAuthoritativeTerrainZero(authoritativeRecord), false);

  const nonAuthoritative = presentServerSupport('199', 7655, 15000, 1000, 0);
  assert.equal(nonAuthoritative.terrainAvailable, true);
  assert.equal(nonAuthoritative.returnCode, 0);
  assert.equal(nonAuthoritative.usedCode2, false);
  assert.equal(nonAuthoritative.ground, 0);
  const nonAuthoritativeRecord = normalizeTerrainSupportProvenance(nonAuthoritative, {
    fixtureId: '199-non-authoritative-fallback-zero',
    zoneId: '199',
    channel: 'server',
  });
  assert.equal(
    nonAuthoritativeRecord.classification,
    'non-authoritative-fallback-zero',
  );
  assert.equal(nonAuthoritativeRecord.authoritativeGround, false);
  assert.equal(nonAuthoritativeRecord.blocker.code, 'return-code-not-2');
  assert.equal(canUseGroundAsAuthoritativeSupport(nonAuthoritativeRecord), false);
  assert.equal(isAuthoritativeTerrainZero(nonAuthoritativeRecord), false);

  const failingFallback = missingServerSupport('120', 12);
  const failingRecord = normalizeTerrainSupportProvenance(failingFallback, {
    fixtureId: '120-missing-fallback-nonzero',
    zoneId: '120',
    channel: 'server',
  });
  assert.equal(failingRecord.classification, 'missing-terrain-failure-fallback');
  assert.equal(failingRecord.zeroValue, false);
  assert.equal(failingRecord.zeroClassification, null);
  assert.equal(failingRecord.ground, 12);
  assert.equal(failingRecord.authoritativeGround, false);
  assert.equal(canUseGroundAsAuthoritativeSupport(failingRecord), false);
});

test('RF-W045 纯 ground=0 与缺字段、矛盾标志和未知分类全部 fail-closed', () => {
  expectProvenanceError(
    () => normalizeTerrainSupportProvenance({ ground: 0 }),
    'terrain-provenance-missing-fields',
    /terrainAvailable/,
  );
  const sourceMissing = structuredClone(missingServerSupport('120', 0));
  delete sourceMissing.source;
  expectProvenanceError(
    () => normalizeTerrainSupportProvenance(sourceMissing),
    'terrain-provenance-missing-fields',
    /source/,
  );
  expectProvenanceError(
    () => canUseGroundAsAuthoritativeSupport({ ground: 0 }),
    'terrain-provenance-invalid-record',
  );
  expectProvenanceError(
    () => isAuthoritativeTerrainZero({ ground: 0 }),
    'terrain-provenance-invalid-record',
  );

  const authoritative = structuredClone(
    presentServerSupport('410', 2500, 2500, 0, 0),
  );
  authoritative.terrainAvailable = false;
  expectProvenanceError(
    () => normalizeTerrainSupportProvenance(authoritative),
    'terrain-provenance-contradiction',
  );

  const missing = structuredClone(missingServerSupport('120', 0));
  missing.blocker = null;
  missing.reason = null;
  expectProvenanceError(
    () => normalizeTerrainSupportProvenance(missing),
    'terrain-provenance-contradiction',
  );

  const normalized = normalizeTerrainSupportProvenance(
    presentServerSupport('410', 2500, 2500, 0, 0),
    { fixtureId: 'tamper', zoneId: '410', channel: 'server' },
  );
  const forged = {
    ...normalized,
    classification: 'missing-terrain-failure-fallback-zero',
  };
  expectProvenanceError(
    () => assertTerrainGroundProvenance(forged),
    'terrain-provenance-record-mismatch',
  );
  const forgedHeight = {
    ...normalized,
    appliedBaseHeightWorld: 1,
  };
  expectProvenanceError(
    () => assertTerrainGroundProvenance(forgedHeight),
    'terrain-provenance-record-mismatch',
  );
});

test('RF-W045 跳跃支撑真实消费者的顶层来源缺口被识别，不静默合并', () => {
  const jump = resolveBaseOnlySupportState(
    null,
    10,
    20,
    30,
    JUMP_PHYSICS_DEFAULTS,
  );
  for (const key of [
    'terrainAvailable',
    'baseHeightWorld',
    'appliedBaseHeightWorld',
    'fallbackGround',
  ]) {
    assert.equal(
      Object.prototype.hasOwnProperty.call(jump, key),
      false,
      `${key} 不应在未迁移的 jump 输出顶层被冒充`,
    );
  }
  expectProvenanceError(
    () => normalizeTerrainSupportProvenance(jump, {
      fixtureId: 'jump-missing',
      zoneId: '120',
      channel: 'jump',
    }),
    'terrain-provenance-missing-fields',
    /fallbackGround/,
  );
});

test('RF-W045 canonical JSON 对对象键顺序稳定且记录不可被序列化漂移', () => {
  const support = presentServerSupport('410', 2500, 2500, 0, 999);
  const reordered = Object.fromEntries(Object.entries(support).reverse());
  const first = normalizeTerrainSupportProvenance(support, {
    fixtureId: 'stable',
    zoneId: '410',
    channel: 'server',
  });
  const second = normalizeTerrainSupportProvenance(reordered, {
    fixtureId: 'stable',
    zoneId: '410',
    channel: 'server',
  });
  assert.equal(canonicalJson(first), canonicalJson(second));
  assert.equal(canonicalJson(JSON.parse(JSON.stringify(first))), canonicalJson(first));
  assert.equal(canonicalJson({ b: 1, a: { d: 2, c: 3 } }), '{"a":{"c":3,"d":2},"b":1}');
});

test('RF-W045 bundle 固定真实 fixtures、消费者风险、残余与 exact-set', () => {
  const bundle = createRfW045Bundle();
  const integrity = verifyRfW045BundleIntegrity(bundle);
  assert.equal(integrity.ok, true);
  assert.equal(integrity.mismatches.length, 0);
  assert.equal(assertRfW045ContractInvariants(bundle.contract), true);
  assert.equal(bundle.contract.schema, RF_W045_CONTRACT_SCHEMA);
  assert.equal(bundle.contract.staticOnly, true);
  assert.equal(bundle.contract.runtimeClaim, false);
  assert.equal(bundle.contract.fixtures.length >= 12, true);
  assert.equal(
    bundle.contract.fixtures.some(
      (fixture) => fixture.classification === 'missing-terrain-failure-fallback-zero',
    ),
    true,
  );
  assert.equal(
    bundle.contract.fixtures.some(
      (fixture) => fixture.classification === 'authoritative-terrain-zero',
    ),
    true,
  );
  assert.equal(
    bundle.contract.serverClientParity.every((entry) => entry.parity === true),
    true,
  );
  assert.equal(
    bundle.consumerAudit.summary.provenancePreservingCount >= 4,
    true,
  );
  assert.equal(
    bundle.consumerAudit.summary.openRiskCount >= 3,
    true,
  );
  assert.deepEqual(
    bundle.consumerAudit.summary.openResidualIds,
    ['RF-W045-R01'],
  );
  assert.equal(bundle.residualRegister.residuals.length, 4);
  assert.equal(
    bundle.residualRegister.residuals.some(
      (entry) => entry.id === 'RF-W045-R01' && entry.status === 'open',
    ),
    true,
  );
  assert.match(bundle.reportMarkdown, /120\/220\/320\/520/);
  assert.match(bundle.reportMarkdown, /Zone 410/);
  assert.match(bundle.reportMarkdown, /RF-W045-R01/);
});

test('RF-W045 exact-set 写入、无参回读、篡改拒绝与 CLI 一致', () => {
  const directory = tempDirectory('gayax-rf-w045-');
  try {
    const bundle = createRfW045Bundle();
    const written = writeRfW045Artifacts(directory, { bundle });
    assert.equal(written.files.length, RF_W045_VERIFIER_ARTIFACT_NAMES.length);
    assert.equal(written.files.length, 5);
    assert.deepEqual(
      fs.readdirSync(directory).sort(),
      [...RF_W045_VERIFIER_ARTIFACT_NAMES].sort(),
    );
    const readback = verifyRfW045OutputDirectory(directory, { bundle });
    assert.equal(readback.ok, true);
    assert.equal(readback.mismatches.length, 0);
    assert.equal(readback.exactSet, true);
    const cli = runRfW045VerifierCli([], { directory });
    assert.equal(cli.ok, true);
    assert.equal(cli.checkedFiles, 5);
    assert.equal(cli.mismatches.length, 0);

    const contractPath = path.join(directory, 'contract.json');
    const original = fs.readFileSync(contractPath);
    const tampered = JSON.parse(original.toString('utf8'));
    tampered.fixtures[0].classification = 'authoritative-terrain-zero';
    fs.writeFileSync(contractPath, `${JSON.stringify(tampered, null, 2)}\n`);
    const failed = verifyRfW045OutputDirectory(directory, { bundle });
    assert.equal(failed.ok, false);
    assert.equal(failed.mismatches.length >= 1, true);
    assert.equal(
      failed.mismatches.some((entry) => entry.artifact === 'contract.json'),
      true,
    );
  } finally {
    const resolvedDirectory = path.resolve(directory);
    const resolvedTmp = path.resolve(os.tmpdir());
    assert.equal(
      resolvedDirectory.startsWith(`${resolvedTmp}${path.sep}`),
      true,
    );
    assert.equal(path.basename(resolvedDirectory).startsWith('gayax-rf-w045-'), true);
    fs.rmSync(resolvedDirectory, { recursive: true, force: true });
  }
});

test('RF-W045 工作区输出目录存在且无参回读通过', () => {
  const outputDirectory = path.join(repoRoot, RF_W045_OUTPUT_DIRECTORY_RELATIVE);
  assert.equal(fs.existsSync(outputDirectory), true);
  assert.deepEqual(
    fs.readdirSync(outputDirectory).sort(),
    [...RF_W045_VERIFIER_ARTIFACT_NAMES].sort(),
  );
  const result = runRfW045VerifierCli([], { directory: outputDirectory });
  assert.equal(result.ok, true);
  assert.equal(result.checkedFiles, 5);
  const manifest = JSON.parse(
    fs.readFileSync(path.join(outputDirectory, 'manifest.json'), 'utf8'),
  );
  assert.equal(
    manifest.artifacts.some((entry) => entry.path === 'manifest.json'),
    false,
  );
  const contractBuffer = fs.readFileSync(
    path.join(outputDirectory, 'contract.json'),
  );
  assert.equal(
    manifest.artifacts.find((entry) => entry.path === 'contract.json').sha256,
    sha256(contractBuffer),
  );
});
