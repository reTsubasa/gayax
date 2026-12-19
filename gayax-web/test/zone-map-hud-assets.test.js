import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_WEB_ROOT,
  MAP_HUD_ASSET_SPECS,
  SOURCE_ARCHIVE_IDENTITY,
  ZoneMapHudAssetError,
  parseArguments,
  verifyZoneMapHudAssets,
} from '../scripts/verify-zone-map-hud-assets.mjs';

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function copyPublishedMaps(destination) {
  fs.mkdirSync(path.join(destination, 'public'), { recursive: true });
  for (const spec of MAP_HUD_ASSET_SPECS) {
    fs.copyFileSync(
      path.join(DEFAULT_WEB_ROOT, 'public', spec.fileName),
      path.join(destination, 'public', spec.fileName),
    );
  }
}

function withTemporaryWebRoot(callback) {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-map-hud-assets-'),
  );
  try {
    return callback(directory);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

function expectFailure(code, callback) {
  assert.throws(
    callback,
    (error) => error instanceof ZoneMapHudAssetError && error.code === code,
  );
}

test('工作树五张 HUD 地图与原版 uidata.grs 冻结字节一致', () => {
  const result = verifyZoneMapHudAssets();
  assert.equal(result.status, 'PASS');
  assert.equal(result.assetCount, 5);
  assert.equal(result.sourceArchive.bytes, SOURCE_ARCHIVE_IDENTITY.bytes);
  assert.equal(result.sourceArchive.sha256, SOURCE_ARCHIVE_IDENTITY.sha256);
  assert.equal(result.sourceArchive.entryCount, 108);
  assert.deepEqual(
    result.assets.map((asset) => asset.fileName),
    MAP_HUD_ASSET_SPECS.map((spec) => spec.fileName),
  );
  for (const asset of result.assets) {
    assert.equal(asset.matchesOriginalBytes, true);
    assert.equal(asset.png.bitDepth, 8);
    assert.equal(asset.png.colorType, 6);
    assert.equal(asset.png.interlace, 0);
    const published = fs.readFileSync(asset.publishedPath);
    assert.equal(sha256(published), asset.sha256);
  }
});

test('发布目录缺任一地图即失败并报告缺失集合', () => {
  withTemporaryWebRoot((directory) => {
    copyPublishedMaps(directory);
    fs.rmSync(path.join(directory, 'public', 'map-es.png'));
    expectFailure('MAP_HUD_ASSET_MISSING', () => {
      verifyZoneMapHudAssets({ webRoot: directory });
    });
  });
});

test('发布目录出现未冻结 map-*.png 即失败', () => {
  withTemporaryWebRoot((directory) => {
    copyPublishedMaps(directory);
    fs.writeFileSync(
      path.join(directory, 'public', 'map-unknown.png'),
      Buffer.from('not-an-original-map'),
    );
    expectFailure('MAP_HUD_ASSET_UNEXPECTED', () => {
      verifyZoneMapHudAssets({ webRoot: directory });
    });
  });
});

test('发布地图任一位漂移即失败', () => {
  withTemporaryWebRoot((directory) => {
    copyPublishedMaps(directory);
    const target = path.join(directory, 'public', 'map-el.png');
    const bytes = fs.readFileSync(target);
    bytes[0] ^= 0xff;
    fs.writeFileSync(target, bytes);
    expectFailure('MAP_HUD_ASSET_BYTES_MISMATCH', () => {
      verifyZoneMapHudAssets({ webRoot: directory });
    });
  });
});

test('地图路径若为目录而非普通文件即失败', () => {
  withTemporaryWebRoot((directory) => {
    copyPublishedMaps(directory);
    const target = path.join(directory, 'public', 'map-ge.png');
    fs.rmSync(target);
    fs.mkdirSync(target);
    expectFailure('MAP_HUD_ASSET_NOT_REGULAR', () => {
      verifyZoneMapHudAssets({ webRoot: directory });
    });
  });
});

test('参数解析只接受 web-root 与帮助且未知参数失败', () => {
  assert.deepEqual(parseArguments([]), {
    webRoot: DEFAULT_WEB_ROOT,
    help: false,
  });
  assert.deepEqual(parseArguments(['--web-root', 'release']), {
    webRoot: path.resolve('release'),
    help: false,
  });
  assert.equal(parseArguments(['--help']).help, true);
  expectFailure('MAP_HUD_ARGUMENT_MISSING', () => {
    parseArguments(['--web-root']);
  });
  expectFailure('MAP_HUD_ARGUMENT_UNKNOWN', () => {
    parseArguments(['--write']);
  });
});

test('校验器不修改五张已发布地图', () => {
  const before = MAP_HUD_ASSET_SPECS.map((spec) => {
    const filePath = path.join(DEFAULT_WEB_ROOT, 'public', spec.fileName);
    const stat = fs.statSync(filePath);
    const buffer = fs.readFileSync(filePath);
    return {
      fileName: spec.fileName,
      size: stat.size,
      mtimeMs: stat.mtimeMs,
      sha256: sha256(buffer),
    };
  });
  verifyZoneMapHudAssets();
  const after = MAP_HUD_ASSET_SPECS.map((spec) => {
    const filePath = path.join(DEFAULT_WEB_ROOT, 'public', spec.fileName);
    const stat = fs.statSync(filePath);
    const buffer = fs.readFileSync(filePath);
    return {
      fileName: spec.fileName,
      size: stat.size,
      mtimeMs: stat.mtimeMs,
      sha256: sha256(buffer),
    };
  });
  assert.deepEqual(after, before);
});
