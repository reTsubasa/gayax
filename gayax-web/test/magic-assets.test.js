import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildCombatFeedback,
  createCombatFeedbackRuntime,
} from '../public/combat-feedback.js';
import {
  createMagicAssetClient,
  resolveMagicAssetVisual,
} from '../public/magic-assets.js';
import {
  getMagicAssetManifest,
  getMagicAssetTexture,
  magicAssetSummary,
} from '../src/magic-assets.js';
import {
  collectSceneLods,
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_EXTRA_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  NIF_OBSERVED_BLOCK_TYPES,
  parseNif,
} from '../src/nif-format.js';
import { createApplication } from '../src/server.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';
import { importMagicAssets } from '../scripts/import-gayax-magic.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const magicGrsPath = path.join(clientDir, 'Resource', 'magic.grs');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-magic-assets.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-magic-assets.manifest.json',
);
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-magic-assets');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readMagicNif(entryName) {
  const { buffer, index } = readGrsFile(magicGrsPath);
  const entry = index.entries.find(
    (candidate) => candidate.name.toLowerCase() === entryName.toLowerCase(),
  );
  assert.ok(entry, `magic.grs 应包含 ${entryName}`);
  return {
    buffer: decodeGrsResource(buffer, index, entry, createKeyStream()),
    entry,
  };
}

function magicParseOptions() {
  return {
    extraBlockTypes: NIF_MAGIC_BLOCK_TYPES,
    parsedExtraBlockTypes: NIF_MAGIC_PARSED_BLOCK_TYPES,
  };
}

function assertNear(actual, expected, epsilon = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${expected}, got ${actual}`,
  );
}

function rawRequest(baseUrl, rawPath, method = 'GET') {
  const url = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: rawPath,
        method,
      },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => resolve({
          status: response.statusCode,
          headers: response.headers,
          body: Buffer.concat(chunks),
        }));
      },
    );
    request.on('error', reject);
    request.end();
  });
}

function createStyle() {
  const values = new Map();
  return {
    setProperty(name, value) {
      values.set(name, String(value));
    },
    removeProperty(name) {
      values.delete(name);
    },
    getPropertyValue(name) {
      return values.get(name) ?? '';
    },
  };
}

function createRuntimeFixture(vfxCount = 2) {
  const vfx = Array.from({ length: vfxCount }, () => ({
    dataset: { active: 'false' },
    style: createStyle(),
    querySelector() {
      return null;
    },
  }));
  const layer = {
    dataset: {},
    querySelectorAll(selector) {
      return selector === '[data-combat-slot="vfx"]' ? vfx : [];
    },
  };
  let nextId = 1;
  const jobs = new Map();
  return {
    layer,
    vfx,
    jobs,
    setTimeout(callback, delay) {
      const id = nextId;
      nextId += 1;
      jobs.set(id, { callback, delay, cancelled: false });
      return id;
    },
    clearTimeout(id) {
      const job = jobs.get(id);
      if (job) job.cancelled = true;
    },
    fireAll() {
      for (const job of jobs.values()) {
        if (!job.cancelled) {
          job.cancelled = true;
          job.callback();
        }
      }
    },
  };
}

test('魔法 NIF 块按需启用，默认契约保持不变且控制器值可解析', () => {
  assert.equal(NIF_MAGIC_BLOCK_TYPES.length, 43);
  assert.equal(NIF_MAGIC_EXTRA_BLOCK_TYPES.length, 21);
  assert.equal(NIF_OBSERVED_BLOCK_TYPES.includes('NiGeomMorpherController'), false);
  assert.equal(NIF_MAGIC_EXTRA_BLOCK_TYPES.includes('NiGeomMorpherController'), true);
  assert.equal(NIF_MAGIC_PARSED_BLOCK_TYPES.includes('NiMorphData'), true);

  const nif0001 = readMagicNif('/0001.NIF');
  assert.throws(() => parseNif(nif0001.buffer), /块表数量不匹配/);
  const unparsedExtras = parseNif(nif0001.buffer, {
    extraBlockTypes: NIF_MAGIC_BLOCK_TYPES,
  });
  assert.equal(unparsedExtras.blockCount, 63);
  assert.equal(
    unparsedExtras.blocks.find((block) => block.type === 'NiAlphaController').parsed,
    false,
  );

  const parsed0001 = parseNif(nif0001.buffer, magicParseOptions());
  assert.equal(parsed0001.blockCount, 63);
  const alpha = parsed0001.blocks.find(
    (block) => block.type === 'NiAlphaController',
  );
  assert.equal(alpha.parsed, true);
  assert.equal(alpha.flags, 12);
  assert.equal(alpha.frequency, 1);
  assert.equal(alpha.startTime, 0);
  assert.equal(alpha.endTime, 3);
  assert.equal(alpha.targetRef, 13);
  assert.equal(alpha.dataRef, 15);
  assert.equal(parsed0001.blocks[alpha.dataRef].keyCount, 3);
  const firstAlphaKey = parsed0001.blocks[alpha.dataRef].keys[0];
  assert.equal(firstAlphaKey.time, 0);
  assert.equal(firstAlphaKey.value, 0);
  assert.equal(firstAlphaKey.forward + 0, 0);
  assert.equal(firstAlphaKey.backward, 2.25);
  assert.equal(parsed0001.typeCounts.NiVisController, 2);
  assert.equal(parsed0001.typeCounts.NiGeomMorpherController, 1);
  const morpher = parsed0001.blocks.find(
    (block) => block.type === 'NiGeomMorpherController',
  );
  assert.equal(morpher.alwaysUpdate, false);
  const morphData = parsed0001.blocks[morpher.dataRef];
  assert.equal(morphData.morphCount, 3);
  assert.equal(morphData.vertexCount, 84);
  assert.equal(morphData.relativeTargets, true);
  assert.deepEqual(
    morphData.morphs.map((morph) => morph.keyCount),
    [0, 5, 3],
  );
  const lods0001 = collectSceneLods(parsed0001);
  assert.equal(lods0001.flatMap((lod) => lod.shapes).length, 6);

  const parsedE01 = parseNif(readMagicNif('/E01.NIF').buffer, magicParseOptions());
  const flipE01 = parsedE01.blocks.find(
    (block) => block.type === 'NiFlipController',
  );
  assert.equal(flipE01.parsed, true);
  assert.equal(flipE01.textureSlot, 0);
  assert.equal(flipE01.unknownInt, 0);
  assert.equal(flipE01.sourceCount, 10);
  assertNear(flipE01.delta, 1 / 30, 1e-8);
  assert.equal(
    flipE01.textureRefs.every(
      (ref) => parsedE01.blocks[ref].type === 'NiSourceTexture',
    ),
    true,
  );

  const parsed0003 = parseNif(readMagicNif('/0003.NIF').buffer, magicParseOptions());
  assert.equal(parsed0003.blockCount, 96);
  assert.equal(parsed0003.typeCounts.NiFlipController, 1);
  assert.equal(parsed0003.typeCounts.NiAlphaController, 3);
  const flip0003 = parsed0003.blocks.find(
    (block) => block.type === 'NiFlipController',
  );
  assert.equal(flip0003.sourceCount, 10);
  assert.deepEqual(
    flip0003.textureRefs,
    [44, 44, 46, 48, 50, 52, 54, 54, 56, 56],
  );
});

test('原版魔法包归档保留完整 NIF、PNG、DDS、帧闭包与 B 级映射边界', () => {
  const metadata = readJson(metadataPath);
  const manifest = readJson(manifestPath);
  assert.equal(metadata.source, 'client-grs-magic-resources');
  assert.equal(metadata.status, 'ready');
  assert.equal(manifest.output, 'imports/gayax-magic-assets.json');
  assert.equal(manifest.outputBytes, fs.statSync(metadataPath).size);
  assert.equal(manifest.outputSha256, sha256(fs.readFileSync(metadataPath)));

  assert.deepEqual(
    metadata.packages.map((entry) => ({
      path: entry.path,
      bytes: entry.bytes,
      sha256: entry.sha256,
      root: entry.root,
      dataOffset: entry.dataOffset,
      entryCount: entry.entryCount,
    })),
    [
      {
        path: 'Resource/magic.grs',
        bytes: 25183388,
        sha256: '0ffb72655f574d796e0573b801dae58884d66ac86be11619904a55d80d386afc',
        root: '/model/magic',
        dataOffset: 8218,
        entryCount: 220,
      },
      {
        path: 'Resource/magic_png.grs',
        bytes: 6869594,
        sha256: '439f6295a3a3de17e33705d2135fd74f5e38e7a9547e6a4897412fa309c5854b',
        root: '/textures/magic',
        dataOffset: 23845,
        entryCount: 594,
      },
      {
        path: 'Resource/magic_dds.grs',
        bytes: 6472909,
        sha256: 'db51bf1672aaaf3b4f16e77e6cec675286a689ae8386a38388d895e2b7807e81',
        root: '/textures/magic',
        dataOffset: 24925,
        entryCount: 621,
      },
    ],
  );

  const { summary } = metadata;
  assert.equal(summary.inputs, 1435);
  assert.equal(summary.sourceNifs, 220);
  assert.equal(summary.parsedNifs, 220);
  assert.equal(summary.unsupportedNifs, 0);
  assert.equal(summary.sourcePngs, 594);
  assert.equal(summary.sourceDds, 621);
  assert.equal(summary.pngStems, 206);
  assert.equal(summary.ddsStems, 215);
  assert.deepEqual(summary.ddsOnlyStems, [
    '0204', '0205', '0206', '0207', '0208',
    '0209', '0210', '0211', '0212', '0213',
  ]);
  assert.deepEqual(summary.pngOnlyStems, ['0190']);
  assert.deepEqual(summary.noMediaNifIds, ['0214', '0215', '0216', '0217']);
  assert.equal(summary.totalBlocks, 31310);
  assert.equal(summary.parsedBlocks, 25437);
  assert.equal(summary.unparsedBlocks, 5873);
  assert.equal(summary.totalShapes, 2136);
  assert.equal(summary.totalVertices, 113366);
  assert.equal(summary.totalTriangles, 153570);
  assert.equal(summary.externalSourceTextures, 546);
  assert.equal(summary.embeddedSourceTextures, 643);
  assert.equal(summary.embeddedPixelDataBlocks, 643);
  assert.equal(summary.missingPngExternalFrames, 28);
  assert.equal(summary.missingDdsExternalFrames, 1);
  assert.equal(summary.missingExternalFrames, 0);
  assert.deepEqual(summary.controllers, {
    alpha: 888,
    visibility: 37,
    materialColor: 9,
    flip: 82,
    geomMorpher: 251,
    path: 562,
    uv: 14,
    keyframe: 1821,
  });

  assert.equal(metadata.nifs.length, 220);
  assert.equal(metadata.nifs.every((entry) => entry.parseStatus === 'parsed'), true);
  const nif0001 = metadata.nifs.find((entry) => entry.id === '0001');
  const nif0003 = metadata.nifs.find((entry) => entry.id === '0003');
  const nif0204 = metadata.nifs.find((entry) => entry.id === '0204');
  const nif0214 = metadata.nifs.find((entry) => entry.id === '0214');
  assert.deepEqual(nif0001.textureClosure.pngFrames, ['0001_00.png']);
  assert.deepEqual(nif0003.textureClosure.pngFrames, [
    '0003_00.png', '0003_01.png', '0003_02.png',
    '0003_03.png', '0003_04.png', '0003_05.png',
  ]);
  assert.equal(nif0003.controllers.flips[0].sourceCount, 10);
  assert.deepEqual(nif0204.textureClosure.pngFrames, []);
  assert.deepEqual(nif0204.textureClosure.missingPngFrames, [
    '0204_00.png', '0204_01.png',
  ]);
  assert.equal(nif0204.textureClosure.mediaStatus, 'dds-fallback-only');
  assert.equal(nif0214.textureClosure.mediaStatus, 'no-texture-assets');
  assert.deepEqual(nif0214.textureClosure.fullyMissingFrames, []);

  const mapping = metadata.visualMappings;
  assert.equal(mapping.provenance.confidence, 'B-inferred');
  assert.equal(mapping.provenance.evidence, 'visual-similarity');
  assert.equal(mapping.provenance.skillIdMapping, 'not-evidenced');
  assert.equal(mapping.presets.fire.candidates.projectile.stem, '0176');
  assert.equal(mapping.presets.heal.candidates['heal-aura'].stem, '0093');

  const sampleFiles = [
    'source/nif/0001.nif',
    'source/nif/e01.nif',
    'source/nif/0003.nif',
    'source/png/0001_00.png',
    'source/png/0003_00.png',
    'source/png/e01_00.png',
    'source/dds/0204_00.dds',
  ];
  for (const relative of sampleFiles) {
    const fullPath = path.join(archiveRoot, relative);
    assert.equal(fs.existsSync(fullPath), true, relative);
    assert.ok(fs.statSync(fullPath).size > 0, relative);
  }
  assert.equal(fs.readdirSync(path.join(archiveRoot, 'source', 'nif')).length, 220);
  assert.equal(fs.readdirSync(path.join(archiveRoot, 'source', 'png')).length, 594);
  assert.equal(fs.readdirSync(path.join(archiveRoot, 'source', 'dds')).length, 621);
  for (const entry of metadata.textures.slice(0, 12)) {
    const bytes = fs.readFileSync(path.join(projectRoot, entry.output));
    assert.equal(bytes.length, entry.bytes);
    assert.equal(sha256(bytes), entry.sha256);
  }
  assert.equal(manifest.counts.parsedNifs, 220);
  assert.equal(manifest.textures.length, 594);
  assert.equal(manifest.ddsTextures.length, 621);
  assert.equal(manifest.inputs.length, 1435);
});

test('魔法导入器在临时输出目录可确定性重跑', () => {
  const outputProjectRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-magic-assets-'),
  );
  const tempMetadataPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-magic-assets.json',
  );
  const tempManifestPath = path.join(
    outputProjectRoot,
    'imports',
    'gayax-magic-assets.manifest.json',
  );
  try {
    const first = importMagicAssets({ clientDir, outputProjectRoot });
    const firstMetadataBytes = fs.readFileSync(tempMetadataPath);
    const firstManifestBytes = fs.readFileSync(tempManifestPath);
    const second = importMagicAssets({ clientDir, outputProjectRoot });
    assert.deepEqual(second.manifest, first.manifest);
    assert.equal(second.manifest.outputSha256, first.manifest.outputSha256);
    assert.deepEqual(
      fs.readFileSync(tempMetadataPath),
      firstMetadataBytes,
      '第二次导入 metadata 字节应完全一致',
    );
    assert.deepEqual(
      fs.readFileSync(tempManifestPath),
      firstManifestBytes,
      '第二次导入 manifest 字节应完全一致',
    );
    assert.equal(
      firstMetadataBytes.toString('utf8'),
      fs.readFileSync(metadataPath, 'utf8'),
      '临时归档 metadata 应与正式归档一致',
    );
    assert.equal(
      firstManifestBytes.toString('utf8'),
      fs.readFileSync(manifestPath, 'utf8'),
      '临时归档 manifest 应与正式归档一致',
    );
    for (const relative of [
      'imports/gayax-magic-assets/source/nif/0001.nif',
      'imports/gayax-magic-assets/source/png/0003_00.png',
      'imports/gayax-magic-assets/source/dds/0204_00.dds',
    ]) {
      assert.deepEqual(
        fs.readFileSync(path.join(outputProjectRoot, relative)),
        fs.readFileSync(path.join(projectRoot, relative)),
        relative,
      );
    }
    assert.equal(first.metadata.summary.parsedNifs, 220);
    assert.equal(second.metadata.summary.sourceEntries, 1435);
  } finally {
    fs.rmSync(outputProjectRoot, { recursive: true, force: true });
  }
});

test('运行时模块只按白名单读取原版 PNG，并输出 B-inferred 候选映射', async () => {
  const metadata = getMagicAssetManifest();
  const summary = magicAssetSummary();
  assert.equal(metadata.summary.sourceNifs, 220);
  assert.equal(summary.textures.length, 594);
  assert.equal(summary.nifs.length, 220);
  assert.equal(summary.ddsTextures.length, 621);
  assert.equal(Object.hasOwn(summary, 'inputs'), false);
  assert.equal(summary.textures[0].url.startsWith('/api/magic-assets/textures/'), true);

  const texture = getMagicAssetTexture('E01_00.PNG');
  assert.ok(texture);
  assert.equal(texture.fileName, 'e01_00.png');
  assert.equal(texture.contentType, 'image/png');
  assert.ok(texture.bytes > 100);
  assert.match(texture.filePath, /gayax-magic-assets[\\/]source[\\/]png[\\/]e01_00\.png$/);
  for (const invalid of [
    '../imports/gayax-magic-assets.json',
    '0204_00.png',
    '0001_00.dds',
    '0001.png',
    null,
  ]) {
    assert.equal(getMagicAssetTexture(invalid), null, String(invalid));
  }

  const projectile = resolveMagicAssetVisual(
    { tone: 'fire', effectType: 'projectile' },
    summary,
  );
  assert.ok(projectile);
  assert.equal(projectile.stem, '0176');
  assert.equal(projectile.frameCount, 2);
  assert.equal(projectile.url, '/api/magic-assets/textures/0176_00.png');
  assert.equal(projectile.provenance.confidence, 'B-inferred');
  assert.equal(projectile.provenance.evidence, 'visual-similarity');
  assert.equal(projectile.provenance.skillIdMapping, 'not-evidenced');
  assert.equal(projectile.timingSource, 'web-replica-temporary');
  assert.equal(projectile.fallbackCss, true);

  const heal = resolveMagicAssetVisual(
    { tone: 'heal', effectType: 'heal-aura' },
    summary,
  );
  assert.equal(heal.stem, '0093');
  assert.equal(heal.frameCount, 6);
  const criticalSlash = resolveMagicAssetVisual(
    { tone: 'critical', effectType: 'slash' },
    summary,
  );
  assert.equal(criticalSlash.tone, 'physical');
  assert.equal(criticalSlash.stem, '0003');
  assert.equal(resolveMagicAssetVisual(
    { tone: 'not-a-tone', effectType: 'unknown' },
    summary,
  ).stem, '0079');
  assert.equal(resolveMagicAssetVisual(
    { tone: 'fire', effectType: 'burst' },
    { ...summary, visualMappings: null },
  ), null);

  let fetchCalls = 0;
  const client = createMagicAssetClient({
    fetchImpl: async (url) => {
      fetchCalls += 1;
      assert.equal(url, '/api/magic-assets/manifest');
      return {
        ok: true,
        status: 200,
        async json() {
          return summary;
        },
      };
    },
  });
  assert.equal((await client.resolve({
    tone: 'water',
    effectType: 'burst',
  })).stem, '0052');
  assert.equal((await client.resolve({
    tone: 'arcane',
    effectType: 'slash',
  })).stem, '0079');
  assert.equal(fetchCalls, 1);
  assert.equal(
    client.textureUrl('0003_00.png'),
    '/api/magic-assets/textures/0003_00.png',
  );
});

test('战斗反馈可选注入原版 PNG 候选，运行时设置图片并在结束后清理', () => {
  const manifest = magicAssetSummary();
  const magicVisualResolver = (descriptor) => resolveMagicAssetVisual(
    descriptor,
    manifest,
  );
  const defaultSpec = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 20,
    skillName: '火控制',
    effectKind: 'damage',
    damage: 77,
  });
  assert.equal(Object.hasOwn(defaultSpec.vfx[0], 'magicAsset'), false);

  const fireSpec = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 20,
    skillName: '火控制',
    effectKind: 'damage',
    damage: 77,
  }, { magicVisualResolver });
  assert.equal(fireSpec.vfx[0].magicAsset.stem, '0176');
  assert.equal(fireSpec.vfx[0].magicAsset.url, '/api/magic-assets/textures/0176_00.png');
  assert.equal(fireSpec.vfx[1].magicAsset.stem, '0074');
  assert.equal(fireSpec.provenance.source, 'web-replica-temporary');

  const fixture = createRuntimeFixture(2);
  const runtime = createCombatFeedbackRuntime({
    layer: fixture.layer,
    projectActor: (actorId) => (
      actorId === 'p-1'
        ? { visible: true, x: 100, y: 200 }
        : actorId === 'm-2'
          ? { visible: true, x: 280, y: 120 }
          : null
    ),
    setTimeout: fixture.setTimeout,
    clearTimeout: fixture.clearTimeout,
  });
  assert.deepEqual(runtime.play(fireSpec), { floats: 0, vfx: 2, skipped: 1 });
  const projectile = fixture.vfx[0];
  const burst = fixture.vfx[1];
  assert.equal(projectile.dataset.active, 'true');
  assert.equal(projectile.dataset.magicAsset, '0176_00.png');
  assert.equal(projectile.dataset.magicFrameIndex, '0');
  assert.equal(projectile.dataset.visualSource, 'client-grs-magic-png-resources');
  assert.equal(
    projectile.style.getPropertyValue('--fx-magic-image'),
    'url("/api/magic-assets/textures/0176_00.png")',
  );
  assert.equal(burst.dataset.magicAsset, '0074_00.png');
  assert.equal(
    burst.style.getPropertyValue('--fx-magic-image'),
    'url("/api/magic-assets/textures/0074_00.png")',
  );
  assert.equal(burst.dataset.magicFrameIndex, '0');
  const frameTimer = Array.from(fixture.jobs.entries()).find(([, job]) => (
    !job.cancelled && job.delay === 120
  ));
  assert.ok(frameTimer, '多帧原版 PNG 必须按帧时长推进');
  const delayedFrameTimer = Array.from(fixture.jobs.entries()).find(([, job]) => (
    !job.cancelled && job.delay === 350
  ));
  assert.ok(
    delayedFrameTimer,
    '延迟 230ms 的爆点必须在出现首帧后再推进到下一帧',
  );
  assert.equal(
    Array.from(fixture.jobs.values()).filter((job) => (
      !job.cancelled && job.delay === 120
    )).length,
    1,
    '只有无延迟投射物应在 120ms 推进，爆点帧计时器不得在隐藏等待期提前触发',
  );
  frameTimer[1].cancelled = true;
  frameTimer[1].callback();
  assert.equal(projectile.dataset.magicAsset, '0176_01.png');
  assert.equal(projectile.dataset.magicFrameIndex, '1');
  assert.equal(
    projectile.style.getPropertyValue('--fx-magic-image'),
    'url("/api/magic-assets/textures/0176_01.png")',
  );
  assert.equal(burst.dataset.magicAsset, '0074_00.png');
  delayedFrameTimer[1].cancelled = true;
  delayedFrameTimer[1].callback();
  assert.equal(burst.dataset.magicAsset, '0074_01.png');
  assert.equal(burst.dataset.magicFrameIndex, '1');
  assert.equal(
    burst.style.getPropertyValue('--fx-magic-image'),
    'url("/api/magic-assets/textures/0074_01.png")',
  );

  fixture.fireAll();
  for (const element of fixture.vfx) {
    assert.equal(element.dataset.active, 'false');
    assert.equal(Object.hasOwn(element.dataset, 'magicAsset'), false);
    assert.equal(Object.hasOwn(element.dataset, 'magicFrameIndex'), false);
    assert.equal(element.style.getPropertyValue('--fx-magic-image'), '');
  }

  const css = fs.readFileSync(path.join(projectRoot, 'public', 'game.css'), 'utf8');
  assert.match(css, /\.combat-vfx\[data-magic-asset\]::before/);
  assert.match(css, /background-image:\s*var\(--fx-magic-image\)/);
  assert.match(css, /\.combat-vfx\[data-vfx="projectile"\]\[data-magic-asset\]\s*\{[^}]*width:\s*5rem/s);
  assert.match(css, /\.combat-vfx\[data-vfx="burst"\]\[data-magic-asset\]\s*\{[^}]*width:\s*7\.4rem/s);
});

test('魔法资源 HTTP 接口提供压缩清单与原版 PNG 白名单并拒绝穿越', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await fetch(`${baseUrl}/api/magic-assets/manifest`);
    assert.equal(manifestResponse.status, 200);
    assert.equal(
      manifestResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(manifestResponse.headers.get('cache-control'), 'public, max-age=300');
    const bytes = Buffer.from(await manifestResponse.arrayBuffer());
    const manifest = JSON.parse(bytes.toString('utf8'));
    assert.equal(manifest.source, 'client-grs-magic-resources');
    assert.equal(manifest.summary.sourceNifs, 220);
    assert.equal(manifest.summary.sourcePngs, 594);
    assert.equal(manifest.nifs.length, 220);
    assert.equal(manifest.textures.length, 594);
    assert.equal(manifest.ddsTextures.length, 621);
    assert.equal(manifest.visualMappings.provenance.confidence, 'B-inferred');
    assert.equal(
      manifest.textures.find((entry) => entry.fileName === '0003_00.png').url,
      '/api/magic-assets/textures/0003_00.png',
    );
    assert.ok(bytes.length < 2_000_000, `API manifest 过大：${bytes.length}`);

    const headResponse = await fetch(`${baseUrl}/api/magic-assets/manifest`, {
      method: 'HEAD',
    });
    assert.equal(headResponse.status, 200);
    assert.equal(Number(headResponse.headers.get('content-length')), bytes.length);
    assert.equal((await headResponse.arrayBuffer()).byteLength, 0);

    for (const fileName of ['0003_00.png', 'E01_00.png', '0203_00.png']) {
      const response = await fetch(
        `${baseUrl}/api/magic-assets/textures/${fileName}`,
      );
      assert.equal(response.status, 200, fileName);
      assert.equal(response.headers.get('content-type'), 'image/png');
      assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
      const image = Buffer.from(await response.arrayBuffer());
      assert.equal(Number(response.headers.get('content-length')), image.length);
      assert.deepEqual(
        [...image.subarray(0, 8)],
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      );
      const head = await fetch(
        `${baseUrl}/api/magic-assets/textures/${fileName}`,
        { method: 'HEAD' },
      );
      assert.equal(head.status, 200);
      assert.equal(Number(head.headers.get('content-length')), image.length);
      assert.equal((await head.arrayBuffer()).byteLength, 0);
    }

    for (const route of [
      '/api/magic-assets/textures/0204_00.png',
      '/api/magic-assets/textures/9999_00.png',
      '/api/magic-assets/textures/0001_00.dds',
      '/api/magic-assets/textures/0001.png',
    ]) {
      const response = await fetch(`${baseUrl}${route}`);
      assert.equal(response.status, 404, route);
      await response.arrayBuffer();
    }
    for (const rawPath of [
      '/api/magic-assets/textures/..%2F..%2Fpackage.json',
      '/api/magic-assets/textures/%2e%2e%2fpackage.json',
      '/api/magic-assets/textures/0001_00.png%00',
      '/api/magic-assets/manifest/../package.json',
    ]) {
      const response = await rawRequest(baseUrl, rawPath);
      assert.equal(response.status, 404, rawPath);
      assert.ok(response.body.length > 0, rawPath);
    }
  } finally {
    await app.close();
  }
});
