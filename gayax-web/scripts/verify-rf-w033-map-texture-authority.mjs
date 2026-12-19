#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  BASE_MAP_TEXTURE_AUTHORITY_SCHEMA,
  GAYAX_CLIENT_MAP,
  clientMapSummary,
  getBaseMapTextureAuthority,
  getClientMapAsset,
} from '../src/client-map.js';
import {
  buildCompressedTextureArrayPayload,
  inspectClientDetailDds,
} from '../public/client-detail-runtime.js';
import {
  CLIENT_BASE_MAP_ASSET_PATTERN,
  CLIENT_BASE_MAP_DDS_ASSET_PATTERN,
  CLIENT_BASE_MAP_TEXTURE_COMPRESSION_ENABLED,
  resolveClientBaseMapLayers,
  resolveClientBaseMapTexturePolicy,
} from '../public/world-renderer.js';
import { resolveZoneMapSource } from '../public/zone-map-ux.js';
import { WORLDS } from '../src/worlds.js';
import { decodePng } from '../src/magic-frame-analysis.js';
import { createApplication } from '../src/server.js';
import {
  RF_W033_BROWSER_RENDERER_INSTANCE_COUNT,
  RF_W033_BROWSER_SCHEMA,
  RF_W033_CHROME_PATH,
  RF_W033_GENERATED_AT,
  RF_W033_ISSUE,
  RF_W033_PRE_MAPPING,
  RF_W033_SCENARIOS,
  RF_W033_VIEWPORT,
  RF_W033_WORK_ITEM,
  buildRfW033ArtifactNames,
  sha256,
  verifyRfW033BrowserArtifacts,
} from './qa-rf-w033-map-texture-browser.mjs';

export const RF_W033_VERIFIER_SCHEMA =
  'gayax-rf-w033-map-texture-authority-verifier-v1';
export const RF_W033_VERIFIER_MANIFEST_SCHEMA =
  'gayax-rf-w033-map-texture-authority-manifest-v1';
export const RF_W033_VERIFIER_WORK_ITEM = 'RF-W033';
export const RF_W033_VERIFIER_ISSUE = '#109';
export const RF_W033_VERIFIER_GENERATED_AT = '2026-12-19T12:00:00.000Z';
export const RF_W033_VERIFIER_PRE_MAPPING = Object.freeze({
  version: 'v0.4.7',
  changeId: 'V047-01',
  note: '仅建议预映射；不修改包版本、release map、CHANGELOG 或共享索引',
});

const EVIDENCE_NAME = 'evidence.json';
const CONTRACT_NAME = 'implementation-contract.json';
const MATRIX_NAME = 'texture-authority-matrix.json';
const BROWSER_NAME = 'browser-verification.json';
const VERIFICATION_NAME = 'verification.json';
const REPORT_NAME = 'report.md';
const MANIFEST_NAME = 'manifest.json';
export const RF_W033_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  EVIDENCE_NAME,
  CONTRACT_NAME,
  MATRIX_NAME,
  BROWSER_NAME,
  VERIFICATION_NAME,
  REPORT_NAME,
  MANIFEST_NAME,
].sort());

const EXPECTED_499_IDS = Object.freeze([
  '400', '401', '402', '403', '404',
  '405', '406', '407', '408', '409', '410',
]);
const EXPECTED_DDS_SHA256 = Object.freeze({
  400: '006823979d19eae3da5c4519d4f69712aa3cddee52bcddb0a25d5c4b9f52dca9',
  401: '17c191e78f09982d3f9e3717eff492cbe056e4c0e088b18f7f7aa8c849483af4',
  402: '9cc2cce3ccbdc7f6440b037f79f248a5c986a0a032892c03afdd5adf04b1104a',
  403: '0d9eb7453e20b5b942127c61a67fa128e935c6a1fb56e351cc2cc48a1d5e91eb',
  404: '64705b2dc74cfd1ca96bb54a1c74b1ab72adeb3119724c025f9091e2ebf4a001',
  405: '5924d1685a135fb79a803a9272cd0c6c4434b17b06af72433888d03257aae611',
  406: '7b30dab675b8d5642a10346c99cc80c9a2e8ee24f02796a8a2ea298c9fc8d077',
  407: '908abb2fd4e1d581a3a006ce61282404abea376cc5ea4b5e11245efbfe52c75b',
  408: 'f2229970d4282c8cfa2803bb361e2b8106a702aed012336060492f0e45ce2eea',
  409: '1c43a46b4ea5313c5defc7fcb98ad0476092f06fbabde3e64318878d642a6a05',
  410: '98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88',
});
const EXPECTED_BASE410_PNG = Object.freeze({
  bytes: 1239069,
  sha256: '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
});
const EXPECTED_DDS_LEVEL_BYTES_499 = Object.freeze([
  5767168, 1441792, 360448, 90112, 22528,
  5632, 1408, 352, 88, 88, 88,
]);
const EXPECTED_DDS_LEVEL_BYTES_410 = Object.freeze([
  524288, 131072, 32768, 8192, 2048,
  512, 128, 32, 8, 8, 8,
]);
const EXPECTED_ORIGINAL = Object.freeze({
  configPath: 'gayax.ini',
  configSha256:
    '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
  config: {
    fileName: 'gayax.ini',
    bytes: 4371,
    sha256: '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
    defaults: {
      textureQuality: 0,
      mipMapping: true,
      textureCompression: true,
      useResource: true,
      terrainLayer: 5,
    },
  },
  clientBinary: {
    path: 'gayax.bin',
    bytes: 4337664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  gate: {
    symbol: 'DAT_00806a19',
    expression: 'TextureCompression && DAT_00818938',
    configTextureCompression: {
      address: '0x568409',
      fieldOffset: '0x60',
    },
    dxt1Capability: {
      fourCC: 'DXT1',
      fourCCOpcode: '0x31545844',
      detectionAddress: '0x4185ba',
      storeAddress: '0x4185d2',
      field: 'DAT_00818938',
    },
    gateWriteAddresses: ['0x568422', '0x56842a'],
    selectorFunction: 'FUN_0057fd30',
    selectorReadAddresses: [
      '0x57fdc5',
      '0x58023f',
      '0x5809d5',
      '0x580bb7',
    ],
    ddsLoader: 'FUN_0057ead0',
    pngLoader: 'FUN_0057e7f0',
    trueBranch: 'dds',
    falseBranch: 'png',
    ddsFailureFallback: 'none',
  },
  useResource: {
    configField: 'UseResource',
    configOffset: '0x2c',
    readAddress: '0x5056af',
    writeAddress: '0x5056dd',
    symbol: 'DAT_007fd80c',
    controlsCodecSelection: false,
    falseSource: 'Data/zone/map',
    trueSource: '/textures/zone/map',
    independentOfTextureCompression: true,
  },
});
const EXPECTED_E140_RESIDUALS = Object.freeze([
  {
    id: 'E140-R01',
    domain: 'original-499-composition-and-parent-grouping-proof',
    disposition: 'preserved-open',
    note: '新增 DDS 编码权威不把 Web combined-parent 499 证明为原版父组或原版组合控制流。',
  },
  {
    id: 'E140-R02',
    domain: '407-410-web-composite-high-contrast-seam',
    disposition: 'preserved-open',
    note: 'W033 不改资产、不裁定 407/410 高对比组合接缝。',
  },
  {
    id: 'E140-R03',
    domain: 'authority-composition-metadata-split',
    disposition: 'preserved-open',
    note: '保留 baseMapRenderAuthority/W016 历史字段；本轮仅新增显式纹理权威与运行真值边界。',
  },
  {
    id: 'E140-R04',
    domain: 'base410-dds-png-divergence-and-renderer-cutover',
    disposition: 'web-cutover-bounded-original-open',
    note: 'Web renderer 已按设备门控接入 DDS；DDS/PNG 内容差、原版运行控制流与同机位像素仍开放。',
  },
  {
    id: 'E140-R05',
    domain: 'environment-vegetation-scatter-410-parent-grouping',
    disposition: 'preserved-open',
    note: '本轮只处理 base-map 纹理，不扩展证明 410 环境/植被/散布父组关系。',
  },
  {
    id: 'E140-R06',
    domain: 'seam-qa-canonical410-and-runtime-evidence-gap',
    disposition: 'preserved-open',
    note: 'W033 不是接缝权重验收；由 W032 独立证据跟踪，E140-R06 不因本轮关闭。',
  },
  {
    id: 'E140-R07',
    domain: 'active-only-split-versus-full-table-selector-policy',
    disposition: 'preserved-open',
    note: 'W033 不改变 Zone split/selector 政策。',
  },
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const defaultOutputDirectory = path.join(
  webRoot,
  'output',
  'rf-w033-map-texture-authority',
);
const browserOutputDirectory = path.join(
  webRoot,
  'output',
  'rf-w033-map-texture-browser',
);
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function round(value, digits = 8) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const result = Math.round(number * factor) / factor;
  return Object.is(result, -0) ? 0 : result;
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function readRepoBuffer(logicalPath) {
  return fs.readFileSync(path.join(repoRoot, logicalPath));
}

function readRepoText(logicalPath) {
  return readRepoBuffer(logicalPath).toString('utf8');
}

function identityForLogicalPath(logicalPath, { binary = false } = {}) {
  const buffer = readRepoBuffer(logicalPath);
  return {
    logicalPath,
    bytes: buffer.length,
    lines: binary ? null : lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function fileRecord(relativePath, buffer) {
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: relativePath.endsWith('.png')
      ? null
      : lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function pngDimensions(buffer) {
  if (
    !Buffer.isBuffer(buffer)
    || buffer.length < 24
    || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)
    || buffer.subarray(12, 16).toString('ascii') !== 'IHDR'
  ) {
    return null;
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function sampledColorCount(buffer, stride = 13) {
  const decoded = decodePng(buffer);
  const colors = new Set();
  for (let y = 0; y < decoded.height; y += stride) {
    for (let x = 0; x < decoded.width; x += stride) {
      const offset = (y * decoded.width + x) * 4;
      const key = (
        (decoded.data[offset] << 16)
        | (decoded.data[offset + 1] << 8)
        | decoded.data[offset + 2]
      );
      colors.add(key);
    }
  }
  return colors.size;
}

function comparePng(leftBuffer, rightBuffer) {
  const left = decodePng(leftBuffer);
  const right = decodePng(rightBuffer);
  const dimensionsEqual =
    left.width === right.width && left.height === right.height;
  if (!dimensionsEqual) {
    return {
      dimensionsEqual: false,
      left: { width: left.width, height: left.height },
      right: { width: right.width, height: right.height },
    };
  }
  const totalPixels = left.width * left.height;
  let changedPixels = 0;
  let stronglyChangedPixels = 0;
  let sumAbsoluteRgbDelta = 0;
  let maxChannelDelta = 0;
  let changedMinX = left.width;
  let changedMinY = left.height;
  let changedMaxX = -1;
  let changedMaxY = -1;
  for (let pixel = 0; pixel < totalPixels; pixel += 1) {
    const offset = pixel * 4;
    let pixelMaxDelta = 0;
    for (let channel = 0; channel < 3; channel += 1) {
      const delta = Math.abs(
        left.data[offset + channel] - right.data[offset + channel],
      );
      sumAbsoluteRgbDelta += delta;
      if (delta > maxChannelDelta) maxChannelDelta = delta;
      if (delta > pixelMaxDelta) pixelMaxDelta = delta;
    }
    if (pixelMaxDelta > 0) {
      const x = pixel % left.width;
      const y = Math.floor(pixel / left.width);
      changedPixels += 1;
      changedMinX = Math.min(changedMinX, x);
      changedMinY = Math.min(changedMinY, y);
      changedMaxX = Math.max(changedMaxX, x);
      changedMaxY = Math.max(changedMaxY, y);
    }
    if (pixelMaxDelta > 8) stronglyChangedPixels += 1;
  }
  return {
    dimensionsEqual: true,
    width: left.width,
    height: left.height,
    totalPixels,
    changedPixels,
    changedRatio: round(changedPixels / Math.max(1, totalPixels)),
    stronglyChangedPixels,
    stronglyChangedRatio: round(
      stronglyChangedPixels / Math.max(1, totalPixels),
    ),
    meanAbsoluteChannelDelta: round(
      sumAbsoluteRgbDelta / Math.max(1, totalPixels * 3),
    ),
    maxChannelDelta,
    changedBounds: changedPixels > 0
      ? {
          minX: changedMinX,
          minY: changedMinY,
          maxX: changedMaxX,
          maxY: changedMaxY,
        }
      : null,
  };
}

function createRecorder() {
  const rows = [];
  return {
    check(id, actual, expected, detail = null) {
      let failedDetail = '';
      try {
        assert.deepEqual(actual, expected);
      } catch (error) {
        failedDetail = error.message;
      }
      const passed = failedDetail.length === 0;
      rows.push({
        id,
        passed,
        detail: detail ?? (passed
          ? 'matched'
          : failedDetail.slice(0, 2000)),
      });
      if (!passed) {
        throw new Error(`RF-W033 verifier assertion failed: ${id}: ${failedDetail}`);
      }
    },
    checkTruthy(id, condition, detail = '') {
      const passed = Boolean(condition);
      rows.push({
        id,
        passed,
        detail: String(detail),
      });
      if (!passed) {
        throw new Error(`RF-W033 verifier assertion failed: ${id}: ${detail}`);
      }
    },
    rows() {
      return rows.map((row) => ({ ...row }));
    },
  };
}

function functionSection(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) return '';
  const next = source.indexOf('\nexport function ', start + marker.length);
  return source.slice(start, next < 0 ? source.length : next);
}

function expectedPolicy(input) {
  const reasons = [];
  if (!input.textureCompressionEnabled) {
    reasons.push('texture-compression-disabled');
  }
  if (!input.s3tcSupported) {
    reasons.push('s3tc-extension-unavailable');
  }
  if (!input.compressedTextureArraySupported) {
    reasons.push('compressed-texture-array-unavailable');
  }
  const ddsGateEnabled = (
    input.textureCompressionEnabled
    && input.s3tcSupported
    && input.compressedTextureArraySupported
  );
  const encoding = ddsGateEnabled ? 'dds' : 'png';
  return {
    schema: 1,
    policy: 'original-device-gated-codec',
    textureCompressionEnabled: input.textureCompressionEnabled,
    s3tcSupported: input.s3tcSupported,
    compressedTextureArraySupported:
      input.compressedTextureArraySupported,
    selectedEncoding: encoding,
    selectedAssetExtension: encoding,
    ddsGateEnabled,
    ddsFailureFallback: 'none',
    capabilityFallbackToPng: !ddsGateEnabled,
    useResource: input.useResource,
    useResourceControlsCodec: false,
    reason: ddsGateEnabled
      ? 'texture-compression-and-dxt1-capability-enabled'
      : reasons[0],
    reasons: ddsGateEnabled
      ? ['texture-compression-and-dxt1-capability-enabled']
      : reasons,
  };
}

function collectImplementationContract(recorder) {
  const paths = [
    'gayax-web/src/client-map.js',
    'gayax-web/public/world-renderer.js',
    'gayax-web/public/client-detail-runtime.js',
    'gayax-web/public/zone-map-ux.js',
    'gayax-web/src/worlds.js',
    'gayax-web/test/rf-w033-map-texture-authority.test.js',
    'gayax-web/scripts/qa-rf-w033-map-texture-browser.mjs',
    'gayax-web/scripts/verify-rf-w033-map-texture-authority.mjs',
    'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini',
  ];
  const binaryPaths = new Set([
    'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  ]);
  const sourceIdentities = paths.map((logicalPath) => (
    identityForLogicalPath(logicalPath, {
      binary: binaryPaths.has(logicalPath),
    })
  ));
  const rendererSource = readRepoText('gayax-web/public/world-renderer.js');
  const testSource = readRepoText(
    'gayax-web/test/rf-w033-map-texture-authority.test.js',
  );
  const qaSource = readRepoText(
    'gayax-web/scripts/qa-rf-w033-map-texture-browser.mjs',
  );
  const uploadSection = functionSection(
    rendererSource,
    'function rebuildClientBaseMapDdsTexture(layers)',
  );
  const testNames = [...testSource.matchAll(/^test\('([^']+)'/gmu)]
    .map((match) => match[1]);

  recorder.check(
    'contract.authoritySchema',
    BASE_MAP_TEXTURE_AUTHORITY_SCHEMA,
    'gayax-base-map-texture-authority-v1',
  );
  recorder.check(
    'contract.rendererCompressionDefault',
    CLIENT_BASE_MAP_TEXTURE_COMPRESSION_ENABLED,
    true,
  );
  recorder.checkTruthy(
    'contract.pngPattern',
    CLIENT_BASE_MAP_ASSET_PATTERN.test('/api/client-map/assets/base410.png')
      && !CLIENT_BASE_MAP_ASSET_PATTERN.test('/base410.dds'),
    'PNG compatibility pattern accepts only local baseNNN.png',
  );
  recorder.checkTruthy(
    'contract.ddsPattern',
    CLIENT_BASE_MAP_DDS_ASSET_PATTERN.test(
      '/api/client-map/assets/base410.dds',
    )
      && !CLIENT_BASE_MAP_DDS_ASSET_PATTERN.test(
        'https://invalid.example/base410.dds',
      )
      && !CLIENT_BASE_MAP_DDS_ASSET_PATTERN.test('/base410.png'),
    'DDS pattern is a local baseNNN.dds whitelist',
  );
  for (const needle of [
    'WEBGL_compressed_texture_s3tc',
    'compressedTexImage3D',
    'TEXTURE_MAX_LEVEL',
    'CLIENT_BASE_MAP_DDS_TEXTURE_NOT_FOUND',
    'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED',
    'CLIENT_BASE_MAP_DDS_INVALID',
    'CLIENT_BASE_MAP_DDS_FORMAT_UNSUPPORTED',
    'CLIENT_BASE_MAP_DDS_TEXTURE_UPLOAD_FAILED',
    'failureFallbackAttempted',
  ]) {
    recorder.checkTruthy(
      `contract.rendererContains.${needle}`,
      rendererSource.includes(needle),
      needle,
    );
  }
  recorder.checkTruthy(
    'contract.ddsUploadUsesMipChain',
    uploadSection.includes('for (const level of payload.levels)')
      && uploadSection.includes('compressedTexImage3D(')
      && uploadSection.includes('payload.mipMapCount - 1'),
    'DDS upload iterates parsed mip levels and sets TEXTURE_MAX_LEVEL',
  );
  recorder.checkTruthy(
    'contract.ddsFailureDoesNotFallbackToPng',
    !/catch\s*\([^)]*\)\s*\{[^}]*requestClientBaseMapImage\s*\(/s
      .test(rendererSource),
    'no catch block routes DDS failure to PNG image loader',
  );
  recorder.check('contract.testCount', testNames.length, 5);
  for (const needle of [
    '地图纹理权威',
    'Web 纹理策略',
    '受白名单约束的 DDS URL',
    '真实 499/base410 DDS',
    'renderer 接线',
  ]) {
    recorder.checkTruthy(
      `contract.testCoverage.${needle}`,
      testNames.some((name) => name.includes(needle)),
      needle,
    );
  }
  recorder.check(
    'contract.qaScenarioCount',
    RF_W033_SCENARIOS.length,
    6,
  );
  recorder.check(
    'contract.qaRendererInstances',
    RF_W033_BROWSER_RENDERER_INSTANCE_COUNT,
    2,
  );
  recorder.checkTruthy(
    'contract.qaBrowserEvidence',
    qaSource.includes('chromium.launch')
      && qaSource.includes("querySelector('#gameCanvas')")
      && qaSource.includes('waitForLobbyStage'),
    'Chromium canvas evidence waits for lobby stage and world renderer',
  );

  return {
    schema: `${RF_W033_VERIFIER_SCHEMA}:implementation-contract`,
    generatedAt: RF_W033_VERIFIER_GENERATED_AT,
    workItem: RF_W033_VERIFIER_WORK_ITEM,
    issue: RF_W033_VERIFIER_ISSUE,
    originalLocator: [
      'PE32 gayax.bin SHA-256 5c85049e…4182a: TextureCompression 与 DXT1 探测共同写入 DAT_00806a19。',
      'gayax.ini SHA-256 1c61bfb0…4833: TextureQuality=0、MipMapping=TRUE、TextureCompression=TRUE、UseResource=TRUE、TerrainLayer=5。',
      'FUN_0057fd30 在 0x57fdc5/0x58023f/0x5809d5/0x580bb7 读取门控并在 FUN_0057ead0(DDS)/FUN_0057e7f0(PNG) 间二选一。',
      'FUN_0057ead0 DDS 失败返回空对象，不转入 PNG loader；UseResource 只选择 Data/zone/map 与 /textures/zone/map 源根。',
    ],
    requirements: [
      '3D terrain base-map 在 TextureCompression、S3TC、compressedTexImage3D 同时可用时选择 DDS。',
      'S3TC 或 compressed array 能力不可用时，在请求前选择 PNG。',
      'DDS fetch/解析/格式/上传失败必须 fail-closed，保留逐层 blocker，禁止 PNG 运行态回退。',
      'DDS 使用文件内 11 级 mip 链上传 compressed texture array；PNG 保留 generateMipmap 路径。',
      '2D Zone 主地图继续只消费 PNG assetUrl。',
      '保留 baseMapRenderAuthority、canonicalBaseMapLayers、baseMapLayers 与 W016 历史字段。',
      '499 canonical 11 层明确标注 Web combined-parent 组合政策，originalParentGroupProof=false。',
    ],
    acceptance: {
      unitTests: '5/5 PASS',
      browserScenarios: '6/6 PASS; 每个场景 25/25 checks，共 150/150',
      failClosed: 'DDS 503 注入后 textureReady=false、failureFallbackAttempted=false、无 renderer PNG fetch',
      twoDMap: '499/410 的 2D Zone 主地图仍各请求 layerCount 张 PNG Image',
      api: 'GET base410.dds/png 与归档文件逐字节一致',
      determinism: 'exact-set、manifest、截图尺寸/哈希、同冻结帧 changedPixels=0 独立回读',
    },
    sourceIdentities,
    testNames,
    preservedHistoricalFields: {
      baseMapRenderAuthority: true,
      canonicalBaseMapLayers: true,
      baseMapLayers: true,
      w016References: ['RF-W016-U03', 'RF-W016-U06'],
      runtimeTruthField: 'baseMapRuntime',
    },
    residualsPreserved: EXPECTED_E140_RESIDUALS.map((entry) => ({
      ...entry,
    })),
    boundaries: [
      '仅修改 src/client-map.js 与 public/world-renderer.js；不修改 2D 主地图 PNG 消费、原资产、W031/W032、共享索引、版本或 Git/GitHub。',
      'Chromium 证据使用本机 127.0.0.1 临时内存 SQLite 服务和 SwiftShader；未联网、SSH 或启动虚拟机。',
      '本项不宣称原版同机位像素等价、原版 499 父组关系或 E140-R01..R07 全量闭合。',
    ],
  };
}

async function collectEvidenceAndApi(recorder) {
  const clientBinaryPath = 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin';
  const configPath = 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini';
  const clientBinary = readRepoBuffer(clientBinaryPath);
  const configBuffer = readRepoBuffer(configPath);
  const configText = configBuffer.toString('utf8');
  const parsedConfig = {
    textureQuality: Number(/^TextureQuality=(\d+)$/m.exec(configText)?.[1]),
    mipMapping: /^MipMapping=TRUE$/m.test(configText),
    textureCompression: /^TextureCompression=TRUE$/m.test(configText),
    useResource: /^UseResource=TRUE$/m.test(configText),
    terrainLayer: Number(/^TerrainLayer=(\d+)$/m.exec(configText)?.[1]),
  };

  recorder.check(
    'original.clientBinary.bytes',
    clientBinary.length,
    EXPECTED_ORIGINAL.clientBinary.bytes,
  );
  recorder.check(
    'original.clientBinary.sha256',
    sha256(clientBinary),
    EXPECTED_ORIGINAL.clientBinary.sha256,
  );
  recorder.check(
    'original.config.bytes',
    configBuffer.length,
    EXPECTED_ORIGINAL.config.bytes,
  );
  recorder.check(
    'original.config.sha256',
    sha256(configBuffer),
    EXPECTED_ORIGINAL.config.sha256,
  );
  recorder.check(
    'original.config.defaults',
    parsedConfig,
    EXPECTED_ORIGINAL.config.defaults,
  );

  const summary499 = clientMapSummary('499');
  const summary410 = clientMapSummary('410');
  const authority499 = summary499.baseMapTextureAuthority;
  const authority410 = summary410.baseMapTextureAuthority;
  recorder.check(
    'authority.499.schema',
    authority499.schema,
    'gayax-base-map-texture-authority-v1',
  );
  recorder.check(
    'authority.499.original',
    authority499.original,
    {
      ...EXPECTED_ORIGINAL,
      configSha256: EXPECTED_ORIGINAL.configSha256,
      clientBinary: EXPECTED_ORIGINAL.clientBinary,
    },
  );
  recorder.check(
    'authority.499.historicalFields',
    authority499.historicalFields,
    {
      preserveBaseMapRenderAuthority: true,
      preservedBaseMapRenderAuthorityField: 'baseMapRenderAuthority',
      runtimeTruthField: 'baseMapRuntime',
      preservedLegacyFields: [
        'baseMapRenderAuthority',
        'canonicalBaseMapLayers',
        'baseMapLayers',
      ],
      w016References: ['RF-W016-U03', 'RF-W016-U06'],
      note:
        'baseMapRenderAuthority 与 W016 字段保留为历史记录，不作为当前运行态选择真值；'
        + '当前运行态由 baseMapRuntime 驱动。',
    },
  );
  recorder.check(
    'authority.499.composition',
    authority499.composition,
    {
      worldZoneId: '499',
      runtimeComposition: 'canonical',
      runtimeActivationState: 'canonical-runtime-active',
      policy: 'web-combined-parent-composition-policy',
      originalParentGroupProof: false,
      note: '499 canonical 11 层是当前 Web combined-parent 组合政策；不是原版父组关系证明。',
    },
  );
  recorder.check(
    'authority.410.composition',
    authority410.composition,
    {
      worldZoneId: '410',
      runtimeComposition: 'standalone',
      runtimeActivationState: 'playable-standalone',
      policy: 'standalone-runtime-composition-policy',
      originalParentGroupProof: false,
      note: '该 Zone 按当前运行态组合政策加载；不据此宣称原版父组关系证明。',
    },
  );
  recorder.check(
    'authority.lookup',
    getBaseMapTextureAuthority('410'),
    authority410,
  );
  recorder.check(
    'authority.missingZone',
    getBaseMapTextureAuthority('420'),
    null,
  );
  recorder.check(
    'authority.historical499',
    {
      canonicalLayerCount:
        summary499.baseMapRenderAuthority.canonicalLayerCount,
      rendererActivated:
        summary499.baseMapRenderAuthority.rendererActivated,
      activationState:
        summary499.baseMapRenderAuthority.activationState,
      runtimeActivationState:
        summary499.baseMapRuntime.activationState,
      runtimeRendererActivated:
        summary499.baseMapRuntime.rendererActivated,
    },
    {
      canonicalLayerCount: 11,
      rendererActivated: false,
      activationState: 'deferred-renderer-cutover',
      runtimeActivationState: 'canonical-runtime-active',
      runtimeRendererActivated: true,
    },
  );
  recorder.check(
    'authority.499.layerIds',
    summary499.baseMapRuntime.layers.map((layer) => layer.sourceZoneId),
    [...EXPECTED_499_IDS],
  );
  recorder.check(
    'authority.410.layerIds',
    summary410.baseMapRuntime.layers.map((layer) => layer.sourceZoneId),
    ['410'],
  );

  const collectedZones = {};
  for (const [zoneId, summary, expectedIds] of [
    ['499', summary499, EXPECTED_499_IDS],
    ['410', summary410, ['410']],
  ]) {
    const authority = summary.baseMapTextureAuthority;
    recorder.check(
      `authority.${zoneId}.zoneIds`,
      authority.zones.map((zone) => zone.sourceZoneId),
      [...expectedIds],
    );
    const sourceLayers = resolveClientBaseMapLayers(WORLDS.get(zoneId));
    const map2d = resolveZoneMapSource(
      WORLDS.get(zoneId).clientMap,
      WORLDS.get(zoneId),
    );
    recorder.check(
      `authority.${zoneId}.rendererLayerIds`,
      sourceLayers.map((layer) => layer.sourceZoneId),
      [...expectedIds],
    );
    recorder.checkTruthy(
      `authority.${zoneId}.rendererUrls`,
      sourceLayers.every((layer) => (
        layer.assetUrl === `/api/client-map/assets/base${layer.sourceZoneId}.png`
        && layer.pngAssetUrl
          === `/api/client-map/assets/base${layer.sourceZoneId}.png`
        && layer.ddsAssetUrl
          === `/api/client-map/assets/base${layer.sourceZoneId}.dds`
      )),
      `${sourceLayers.length} renderer layers retain PNG and expose whitelisted DDS URLs`,
    );
    recorder.checkTruthy(
      `authority.${zoneId}.twoDMapPngBoundary`,
      map2d.layers.length === expectedIds.length
        && map2d.layers.every((layer) => (
          layer.assetUrl
            === `/api/client-map/assets/base${layer.sourceZoneId}.png`
          && !String(layer.assetUrl).endsWith('.dds')
        )),
      `${map2d.layers.length} 2D Zone map layers remain PNG-only`,
    );

    const zoneRows = [];
    for (const authorityZone of authority.zones) {
      const zone = authorityZone.sourceZoneId;
      const ddsBuffer = fs.readFileSync(path.join(
        webRoot,
        'imports',
        'gayax-client',
        'map',
        `base${zone}.dds`,
      ));
      const pngBuffer = fs.readFileSync(path.join(
        webRoot,
        'imports',
        'gayax-client',
        'map',
        `base${zone}.png`,
      ));
      const dds = inspectClientDetailDds(ddsBuffer);
      recorder.check(`assets.${zone}.dds.bytes`, ddsBuffer.length, 699192);
      recorder.check(
        `assets.${zone}.dds.sha256`,
        sha256(ddsBuffer),
        EXPECTED_DDS_SHA256[zone],
      );
      recorder.check(`assets.${zone}.dds.width`, dds.width, 1024);
      recorder.check(`assets.${zone}.dds.height`, dds.height, 1024);
      recorder.check(`assets.${zone}.dds.mips`, dds.mipMapCount, 11);
      recorder.check(`assets.${zone}.dds.fourCC`, dds.fourCC, 'DXT1');
      recorder.check(
        `authority.${zone}.ddsMetadata`,
        authorityZone.dds,
        {
          bytes: 699192,
          sha256: EXPECTED_DDS_SHA256[zone],
          width: 1024,
          height: 1024,
          mipMapCount: 11,
          fourCC: 'DXT1',
        },
      );
      recorder.check(
        `authority.${zone}.pngFile`,
        authorityZone.png,
        {
          bytes: pngBuffer.length,
          sha256: sha256(pngBuffer),
          width: 1024,
          height: 1024,
        },
      );
      recorder.check(
        `authority.${zone}.urls`,
        {
          assetUrl: authorityZone.assetUrl,
          pngAssetUrl: authorityZone.pngAssetUrl,
          ddsAssetUrl: authorityZone.ddsAssetUrl,
        },
        {
          assetUrl: `/api/client-map/assets/base${zone}.png`,
          pngAssetUrl: `/api/client-map/assets/base${zone}.png`,
          ddsAssetUrl: `/api/client-map/assets/base${zone}.dds`,
        },
      );
      zoneRows.push({
        sourceZoneId: zone,
        png: {
          bytes: pngBuffer.length,
          sha256: sha256(pngBuffer),
          width: 1024,
          height: 1024,
        },
        dds: {
          bytes: ddsBuffer.length,
          sha256: sha256(ddsBuffer),
          width: 1024,
          height: 1024,
          mipMapCount: 11,
          fourCC: 'DXT1',
        },
      });
    }
    collectedZones[zoneId] = {
      policy: authority.policy,
      webRuntime: authority.webRuntime,
      composition: authority.composition,
      zones: zoneRows,
    };
  }

  const base410Png = fs.readFileSync(path.join(
    webRoot,
    'imports',
    'gayax-client',
    'map',
    'base410.png',
  ));
  const decoded410Png = decodePng(base410Png);
  recorder.check(
    'assets.410.png.dimensions',
    { width: decoded410Png.width, height: decoded410Png.height },
    { width: 1024, height: 1024 },
  );
  recorder.check(
    'assets.410.png.identity',
    { bytes: base410Png.length, sha256: sha256(base410Png) },
    EXPECTED_BASE410_PNG,
  );

  const array499 = buildCompressedTextureArrayPayload(
    EXPECTED_499_IDS.map((zone) => fs.readFileSync(path.join(
      webRoot,
      'imports',
      'gayax-client',
      'map',
      `base${zone}.dds`,
    ))),
  );
  recorder.check(
    'array.499.header',
    {
      width: array499.width,
      height: array499.height,
      mipMapCount: array499.mipMapCount,
      fourCC: array499.fourCC,
      layerCount: array499.layerCount,
    },
    {
      width: 1024,
      height: 1024,
      mipMapCount: 11,
      fourCC: 'DXT1',
      layerCount: 11,
    },
  );
  recorder.check(
    'array.499.levelLengths',
    array499.levels.map((level) => level.data.length),
    [...EXPECTED_DDS_LEVEL_BYTES_499],
  );
  const base410DdsPath = path.join(
    webRoot,
    'imports',
    'gayax-client',
    'map',
    'base410.dds',
  );
  const base410Dds = fs.readFileSync(base410DdsPath);
  const array410 = buildCompressedTextureArrayPayload([base410Dds]);
  recorder.check(
    'array.410.header',
    {
      width: array410.width,
      height: array410.height,
      mipMapCount: array410.mipMapCount,
      fourCC: array410.fourCC,
      layerCount: array410.layerCount,
    },
    {
      width: 1024,
      height: 1024,
      mipMapCount: 11,
      fourCC: 'DXT1',
      layerCount: 1,
    },
  );
  recorder.check(
    'array.410.levelLengths',
    array410.levels.map((level) => level.data.length),
    [...EXPECTED_DDS_LEVEL_BYTES_410],
  );
  assert.throws(
    () => buildCompressedTextureArrayPayload([
      base410Dds,
      base410Dds.subarray(0, 128),
    ]),
    /DDS 数据长度不符/,
  );
  recorder.checkTruthy(
    'array.truncatedRejected',
    true,
    'truncated DDS rejected by buildCompressedTextureArrayPayload',
  );

  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    logger: {
      error(...args) {
        serverErrors.push(args.map((value) => (
          value instanceof Error ? value.stack || value.message : String(value)
        )).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
  });
  const apiEvidence = {};
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    for (const [extension, expectedType, expectedBytes, expectedSha] of [
      [
        'dds',
        'image/vnd-ms.dds',
        699192,
        EXPECTED_DDS_SHA256[410],
      ],
      [
        'png',
        'image/png',
        EXPECTED_BASE410_PNG.bytes,
        EXPECTED_BASE410_PNG.sha256,
      ],
    ]) {
      const url = `${baseUrl}/api/client-map/assets/base410.${extension}`;
      const response = await fetch(url);
      const body = Buffer.from(await response.arrayBuffer());
      recorder.check(
        `api.base410.${extension}.status`,
        response.status,
        200,
      );
      recorder.check(
        `api.base410.${extension}.contentType`,
        response.headers.get('content-type'),
        expectedType,
      );
      recorder.check(
        `api.base410.${extension}.contentLength`,
        Number(response.headers.get('content-length')),
        expectedBytes,
      );
      recorder.check(
        `api.base410.${extension}.bytes`,
        body.length,
        expectedBytes,
      );
      recorder.check(
        `api.base410.${extension}.sha256`,
        sha256(body),
        expectedSha,
      );
      apiEvidence[extension] = {
        path: `/api/client-map/assets/base410.${extension}`,
        status: response.status,
        contentType: response.headers.get('content-type'),
        bytes: body.length,
        sha256: sha256(body),
      };
    }
  } finally {
    await app.close();
  }
  recorder.check('api.serverErrors', serverErrors, []);
  recorder.check('api.missingAsset', getClientMapAsset('base420.dds'), null);

  return {
    schema: `${RF_W033_VERIFIER_SCHEMA}:evidence`,
    generatedAt: RF_W033_VERIFIER_GENERATED_AT,
    workItem: RF_W033_VERIFIER_WORK_ITEM,
    issue: RF_W033_VERIFIER_ISSUE,
    original: {
      clientBinary: {
        logicalPath: clientBinaryPath,
        bytes: clientBinary.length,
        sha256: sha256(clientBinary),
      },
      config: {
        logicalPath: configPath,
        bytes: configBuffer.length,
        sha256: sha256(configBuffer),
        defaults: parsedConfig,
      },
      ...EXPECTED_ORIGINAL,
    },
    authority: {
      499: authority499,
      410: authority410,
    },
    zones: collectedZones,
    compressedArrays: {
      499: {
        width: array499.width,
        height: array499.height,
        mipMapCount: array499.mipMapCount,
        fourCC: array499.fourCC,
        layerCount: array499.layerCount,
        levelBytes: array499.levels.map((level) => level.data.length),
      },
      410: {
        width: array410.width,
        height: array410.height,
        mipMapCount: array410.mipMapCount,
        fourCC: array410.fourCC,
        layerCount: array410.layerCount,
        levelBytes: array410.levels.map((level) => level.data.length),
      },
    },
    api: apiEvidence,
  };
}

function collectTextureAuthorityMatrix(recorder) {
  const rows = [];
  for (const textureCompressionEnabled of [false, true]) {
    for (const s3tcSupported of [false, true]) {
      for (const compressedTextureArraySupported of [false, true]) {
        for (const useResource of [false, true]) {
          const input = {
            textureCompressionEnabled,
            s3tcSupported,
            compressedTextureArraySupported,
            useResource,
          };
          const actual = resolveClientBaseMapTexturePolicy(input);
          const expected = expectedPolicy(input);
          const id = [
            `tc=${Number(textureCompressionEnabled)}`,
            `s3tc=${Number(s3tcSupported)}`,
            `array=${Number(compressedTextureArraySupported)}`,
            `resource=${Number(useResource)}`,
          ].join('-');
          recorder.check(`policy.${id}`, actual, expected);
          rows.push({
            id,
            input,
            output: actual,
          });
        }
      }
    }
  }

  const summary499 = clientMapSummary('499');
  const summary410 = clientMapSummary('410');
  const source499 = resolveClientBaseMapLayers(WORLDS.get('499'));
  const source410 = resolveClientBaseMapLayers(WORLDS.get('410'));
  recorder.check(
    'matrix.499.rendererLayers',
    source499.map((layer) => layer.sourceZoneId),
    [...EXPECTED_499_IDS],
  );
  recorder.check(
    'matrix.410.rendererLayers',
    source410.map((layer) => layer.sourceZoneId),
    ['410'],
  );
  const synthetic = resolveClientBaseMapLayers({
    id: '199',
    clientMap: {
      baseMapLayers: [{
        sourceZoneId: '100',
        assetUrl: '/api/client-map/assets/base100.png',
        ddsAssetUrl: 'https://invalid.example/base100.dds',
        worldRect: { minX: 0, minY: 0, maxX: 5000, maxY: 5000 },
      }],
    },
  });
  recorder.check(
    'matrix.ddsUrlRewrittenFromWhitelist',
    {
      assetUrl: synthetic[0].assetUrl,
      pngAssetUrl: synthetic[0].pngAssetUrl,
      ddsAssetUrl: synthetic[0].ddsAssetUrl,
    },
    {
      assetUrl: '/api/client-map/assets/base100.png',
      pngAssetUrl: '/api/client-map/assets/base100.png',
      ddsAssetUrl: '/api/client-map/assets/base100.dds',
    },
  );

  const failClosed = [
    {
      case: 'capability-gate-falls-to-png-before-fetch',
      gate: 'TextureCompression && S3TC && compressedTexImage3D',
      selectedEncoding: 'png',
      requestsAllowed: ['png'],
      runtimeFailureFallbackToOtherCodec: false,
    },
    {
      case: 'dds-fetch-http-error',
      selectedEncoding: 'dds',
      errorCode: 'CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED',
      textureReady: false,
      requestsAllowed: ['dds-failed-only'],
      runtimeFailureFallbackToOtherCodec: false,
    },
    {
      case: 'dds-invalid-container',
      selectedEncoding: 'dds',
      errorCode: 'CLIENT_BASE_MAP_DDS_INVALID',
      textureReady: false,
      requestsAllowed: ['dds-failed-only'],
      runtimeFailureFallbackToOtherCodec: false,
    },
    {
      case: 'dds-unsupported-format',
      selectedEncoding: 'dds',
      errorCode: 'CLIENT_BASE_MAP_DDS_FORMAT_UNSUPPORTED',
      textureReady: false,
      requestsAllowed: ['dds-failed-only'],
      runtimeFailureFallbackToOtherCodec: false,
    },
    {
      case: 'dds-upload-gl-error',
      selectedEncoding: 'dds',
      errorCode: 'CLIENT_BASE_MAP_DDS_TEXTURE_UPLOAD_FAILED',
      textureReady: false,
      requestsAllowed: ['dds-failed-only'],
      runtimeFailureFallbackToOtherCodec: false,
    },
  ];
  recorder.check(
    'matrix.failClosedCases',
    failClosed.map((entry) => entry.case),
    [
      'capability-gate-falls-to-png-before-fetch',
      'dds-fetch-http-error',
      'dds-invalid-container',
      'dds-unsupported-format',
      'dds-upload-gl-error',
    ],
  );

  return {
    schema: `${RF_W033_VERIFIER_SCHEMA}:texture-authority-matrix`,
    generatedAt: RF_W033_VERIFIER_GENERATED_AT,
    workItem: RF_W033_VERIFIER_WORK_ITEM,
    issue: RF_W033_VERIFIER_ISSUE,
    policyMatrix: rows,
    failClosedCases: failClosed,
    zones: {
      499: {
        runtimeLayerCount: source499.length,
        authorityLayerCount:
          summary499.baseMapTextureAuthority.zones.length,
        composition:
          summary499.baseMapTextureAuthority.composition,
        layers: source499.map((layer) => ({
          sourceZoneId: layer.sourceZoneId,
          assetUrl: layer.assetUrl,
          pngAssetUrl: layer.pngAssetUrl,
          ddsAssetUrl: layer.ddsAssetUrl,
        })),
      },
      410: {
        runtimeLayerCount: source410.length,
        authorityLayerCount:
          summary410.baseMapTextureAuthority.zones.length,
        composition:
          summary410.baseMapTextureAuthority.composition,
        layers: source410.map((layer) => ({
          sourceZoneId: layer.sourceZoneId,
          assetUrl: layer.assetUrl,
          pngAssetUrl: layer.pngAssetUrl,
          ddsAssetUrl: layer.ddsAssetUrl,
        })),
      },
    },
  };
}

function collectBrowserVerification(recorder) {
  const mismatches = verifyRfW033BrowserArtifacts(browserOutputDirectory);
  recorder.check('browser.readbackMismatches', mismatches, []);

  const actualFiles = fs.readdirSync(browserOutputDirectory).sort();
  const expectedFiles = buildRfW033ArtifactNames();
  recorder.check('browser.exactFileSet', actualFiles, expectedFiles);

  const manifest = JSON.parse(fs.readFileSync(
    path.join(browserOutputDirectory, 'manifest.json'),
    'utf8',
  ));
  const report = JSON.parse(fs.readFileSync(
    path.join(browserOutputDirectory, 'report.json'),
    'utf8',
  ));
  const diagnosticsDocument = JSON.parse(fs.readFileSync(
    path.join(browserOutputDirectory, 'browser-diagnostics.json'),
    'utf8',
  ));
  recorder.check(
    'browser.manifestExactSet',
    manifest.exactFileSet,
    expectedFiles,
  );
  recorder.check(
    'browser.manifestExpectedCount',
    manifest.expectedArtifactCount,
    expectedFiles.length,
  );
  recorder.check(
    'browser.manifestSelfExcluded',
    manifest.files.some((entry) => entry.path === 'manifest.json'),
    false,
  );
  const expectedManifestFiles = expectedFiles
    .filter((name) => name !== 'manifest.json')
    .map((name) => fileRecord(
      name,
      fs.readFileSync(path.join(browserOutputDirectory, name)),
    ));
  recorder.check(
    'browser.manifestFileRecords',
    manifest.files,
    expectedManifestFiles,
  );
  recorder.check('browser.reportSchema', report.schema, RF_W033_BROWSER_SCHEMA);
  recorder.check(
    'browser.reportStatus',
    report.status,
    'map-texture-authority-runtime-verified',
  );
  recorder.check('browser.reportWorkItem', report.workItem, RF_W033_WORK_ITEM);
  recorder.check('browser.reportIssue', report.issue, RF_W033_ISSUE);
  recorder.check(
    'browser.reportGeneratedAt',
    report.generatedAt,
    RF_W033_GENERATED_AT,
  );
  recorder.check(
    'browser.reportPreMapping',
    report.preMappedRelease,
    { ...RF_W033_PRE_MAPPING },
  );
  recorder.check(
    'browser.reportViewport',
    report.viewport,
    { ...RF_W033_VIEWPORT },
  );
  recorder.check(
    'browser.browserExecutable',
    report.browser?.executablePath,
    RF_W033_CHROME_PATH,
  );
  recorder.check(
    'browser.browserHeadless',
    report.browser?.headless,
    true,
  );
  recorder.check(
    'browser.summaryCore',
    {
      scenarios: report.summary?.scenarios,
      screenshots: report.summary?.screenshots,
      allChecksPassed: report.summary?.allChecksPassed,
      ddsSuccessScenarios: report.summary?.ddsSuccessScenarios,
      pngForcedScenarios: report.summary?.pngForcedScenarios,
      ddsFailClosedScenarios: report.summary?.ddsFailClosedScenarios,
      allTwoDMapPngRequestsPreserved:
        report.summary?.allTwoDMapPngRequestsPreserved,
      rendererInstancesPerScenario:
        report.summary?.rendererInstancesPerScenario,
      lobbyStageAndWorldRendererPreloadCount:
        report.summary?.lobbyStageAndWorldRendererPreloadCount,
    },
    {
      scenarios: 6,
      screenshots: 6,
      allChecksPassed: true,
      ddsSuccessScenarios: 2,
      pngForcedScenarios: 2,
      ddsFailClosedScenarios: 2,
      allTwoDMapPngRequestsPreserved: true,
      rendererInstancesPerScenario: 2,
      lobbyStageAndWorldRendererPreloadCount: true,
    },
  );
  recorder.check(
    'browser.manifestSummary',
    manifest.summary,
    report.summary,
  );
  recorder.check(
    'browser.scenarioCount',
    report.scenarios?.length,
    RF_W033_SCENARIOS.length,
  );
  recorder.check(
    'browser.diagnosticsScenarioCount',
    diagnosticsDocument.scenarios?.length,
    RF_W033_SCENARIOS.length,
  );

  const scenarioSummaries = [];
  let totalScenarioChecks = 0;
  for (let index = 0; index < RF_W033_SCENARIOS.length; index += 1) {
    const scenario = RF_W033_SCENARIOS[index];
    const record = report.scenarios[index];
    const diagnosticsRecord = diagnosticsDocument.scenarios[index];
    const screenshotPath = path.join(
      browserOutputDirectory,
      scenario.screenshot,
    );
    const screenshotBuffer = fs.readFileSync(screenshotPath);
    const dimensions = pngDimensions(screenshotBuffer);
    const colors = sampledColorCount(screenshotBuffer);
    const checkEntries = Object.entries(record.checks ?? {});
    const passedChecks = checkEntries.filter(([, value]) => value === true);
    totalScenarioChecks += passedChecks.length;

    recorder.check(`browser.${scenario.id}.id`, record.id, scenario.id);
    recorder.check(
      `browser.${scenario.id}.zoneId`,
      record.zoneId,
      scenario.zoneId,
    );
    recorder.check(
      `browser.${scenario.id}.encoding`,
      record.expectedEncoding,
      scenario.expectedEncoding,
    );
    recorder.check(
      `browser.${scenario.id}.checkCount`,
      checkEntries.length,
      25,
    );
    recorder.check(
      `browser.${scenario.id}.allChecksTrue`,
      passedChecks.length,
      25,
    );
    recorder.check(
      `browser.${scenario.id}.screenshotDimensions`,
      dimensions,
      {
        width: RF_W033_VIEWPORT.width,
        height: RF_W033_VIEWPORT.height,
      },
    );
    recorder.check(
      `browser.${scenario.id}.screenshotBytes`,
      screenshotBuffer.length,
      record.screenshot?.bytes,
    );
    recorder.check(
      `browser.${scenario.id}.screenshotSha256`,
      sha256(screenshotBuffer),
      record.screenshot?.sha256,
    );
    recorder.check(
      `browser.${scenario.id}.sampledColors`,
      colors,
      record.screenshot?.sampledColorCount,
    );
    recorder.checkTruthy(
      `browser.${scenario.id}.nonSolid`,
      colors > 1,
      `sampledColorCount=${colors}`,
    );
    recorder.check(
      `browser.${scenario.id}.withinRunStability`,
      record.withinRunPixelDiff?.changedPixels,
      0,
    );
    recorder.check(
      `browser.${scenario.id}.overlayIsolation`,
      {
        visibleCanvas: record.overlayState?.visibleCanvas,
        visibleOverlayCount: record.overlayState?.visibleOverlayCount,
        observerActive: record.overlayState?.observerActive,
      },
      {
        visibleCanvas: true,
        visibleOverlayCount: 0,
        observerActive: true,
      },
    );
    recorder.check(
      `browser.${scenario.id}.lobbyStage`,
      {
        worldId: record.lobbyStage?.worldId,
        ready: record.lobbyStage?.ready,
        loading: record.lobbyStage?.loading,
        fallback: record.lobbyStage?.fallback,
      },
      {
        worldId: scenario.zoneId,
        ready: true,
        loading: 0,
        fallback: 0,
      },
    );
    recorder.check(
      `browser.${scenario.id}.rendererInstances`,
      record.glCapability?.webgl2ContextCalls,
      RF_W033_BROWSER_RENDERER_INSTANCE_COUNT,
    );
    const expectedUrls = scenario.sourceZoneIds.map((zone) => (
      `/api/client-map/assets/base${zone}.${scenario.expectedEncoding}`
    ));
    recorder.check(
      `browser.${scenario.id}.rendererFetchCalls`,
      record.glCapability?.baseMapFetchCalls,
      Object.fromEntries(expectedUrls.map((url) => [url, 2])),
    );
    const cycles = RF_W033_BROWSER_RENDERER_INSTANCE_COUNT;
    const expectedDdsFetch = scenario.expectedEncoding === 'dds'
      ? scenario.layerCount * cycles
      : 0;
    const expectedPngFetch = scenario.expectedEncoding === 'png'
      ? scenario.layerCount * cycles
      : 0;
    recorder.check(
      `browser.${scenario.id}.ddsFetchCount`,
      record.network?.ddsFetch?.length,
      expectedDdsFetch,
    );
    recorder.check(
      `browser.${scenario.id}.ddsFetchStatus`,
      record.network?.ddsFetch?.every((entry) => (
        entry.status === scenario.expectedDdsFetchStatus
      )),
      true,
    );
    recorder.check(
      `browser.${scenario.id}.pngFetchCount`,
      record.network?.pngFetch?.length,
      expectedPngFetch,
    );
    recorder.check(
      `browser.${scenario.id}.pngImageCount`,
      record.network?.pngImage?.length,
      scenario.layerCount,
    );
    recorder.check(
      `browser.${scenario.id}.twoDMapPngOnly`,
      record.network?.pngImage?.every((entry) => (
        entry.status === 200
        && entry.contentType === 'image/png'
        && /^\/api\/client-map\/assets\/base\d{3}\.png$/.test(entry.pathname)
      )),
      true,
    );
    recorder.check(
      `browser.${scenario.id}.noOtherDds`,
      record.network?.ddsOther,
      [],
    );
    recorder.check(
      `browser.${scenario.id}.requestStats`,
      record.diagnostics?.stats,
      {
        baseMapRequestEvents: scenario.layerCount * 3,
        baseMapResponseEvents: scenario.layerCount * 3,
        baseMapRequestFailureEvents: 0,
      },
    );
    recorder.check(
      `browser.${scenario.id}.pageErrors`,
      record.diagnostics?.pageErrors,
      [],
    );
    recorder.check(
      `browser.${scenario.id}.requestFailures`,
      record.diagnostics?.requestFailures,
      [],
    );
    recorder.check(
      `browser.${scenario.id}.serverErrors`,
      record.serverErrors,
      [],
    );
    recorder.check(
      `browser.${scenario.id}.baseMapState`,
      {
        layerCount: record.baseMap?.layerCount,
        encoding: record.baseMap?.textureEncoding,
        format: record.baseMap?.textureFormat,
        mipMapCount: record.baseMap?.mipMapCount,
        textureReady: record.baseMap?.textureReady,
        uploadedLayerCount: record.baseMap?.uploadedLayerCount,
        failedLayerCount: record.baseMap?.failedLayerCount,
        failureFallbackAttempted:
          record.baseMap?.failureFallbackAttempted,
      },
      {
        layerCount: scenario.layerCount,
        encoding: scenario.expectedEncoding,
        format: scenario.expectedTextureFormat,
        mipMapCount: scenario.expectedMipMapCount,
        textureReady: scenario.expectedTextureReady,
        uploadedLayerCount:
          scenario.expectedTextureReady ? scenario.layerCount : 0,
        failedLayerCount:
          scenario.expectedTextureReady ? 0 : scenario.layerCount,
        failureFallbackAttempted: false,
      },
    );
    recorder.check(
      `browser.${scenario.id}.baseMapPolicy`,
      {
        reason: record.baseMap?.texturePolicy?.reason,
        ddsFailureFallback:
          record.baseMap?.texturePolicy?.ddsFailureFallback,
        useResourceControlsCodec:
          record.baseMap?.texturePolicy?.useResourceControlsCodec,
      },
      {
        reason: scenario.expectedPolicyReason,
        ddsFailureFallback: 'none',
        useResourceControlsCodec: false,
      },
    );
    recorder.check(
      `browser.${scenario.id}.diagnosticsId`,
      diagnosticsRecord?.id,
      scenario.id,
    );
    recorder.check(
      `browser.${scenario.id}.diagnosticsNetwork`,
      diagnosticsRecord?.network,
      record.network,
    );
    recorder.check(
      `browser.${scenario.id}.diagnosticsGlCapability`,
      diagnosticsRecord?.glCapability,
      record.glCapability,
    );
    scenarioSummaries.push({
      id: scenario.id,
      zoneId: scenario.zoneId,
      encoding: scenario.expectedEncoding,
      layerCount: scenario.layerCount,
      checksPassed: passedChecks.length,
      checksTotal: checkEntries.length,
      ddsFetch: record.network.ddsFetch.length,
      pngFetch: record.network.pngFetch.length,
      twoDMapPngImage: record.network.pngImage.length,
      rendererContexts: record.glCapability.webgl2ContextCalls,
      textureReady: record.baseMap.textureReady,
      textureFormat: record.baseMap.textureFormat,
      screenshot: {
        path: scenario.screenshot,
        width: dimensions.width,
        height: dimensions.height,
        bytes: screenshotBuffer.length,
        sha256: sha256(screenshotBuffer),
        sampledColorCount: colors,
      },
    });
  }
  recorder.check(
    'browser.totalScenarioChecks',
    totalScenarioChecks,
    RF_W033_SCENARIOS.length * 25,
  );

  const comparisons = [];
  for (const [leftId, rightId] of [
    ['499-dds', '499-png-forced'],
    ['410-dds', '410-png-forced'],
    ['499-dds', '499-dds-fail-closed'],
    ['410-dds', '410-dds-fail-closed'],
  ]) {
    const leftRecord = report.scenarios.find((entry) => entry.id === leftId);
    const rightRecord = report.scenarios.find((entry) => entry.id === rightId);
    const expectedComparison = report.codecComparisons.find((entry) => (
      entry.leftScenario === leftId && entry.rightScenario === rightId
    ));
    const leftBuffer = fs.readFileSync(path.join(
      browserOutputDirectory,
      leftRecord.screenshot.path,
    ));
    const rightBuffer = fs.readFileSync(path.join(
      browserOutputDirectory,
      rightRecord.screenshot.path,
    ));
    const recomputed = comparePng(leftBuffer, rightBuffer);
    recorder.check(
      `browser.comparison.${leftId}.${rightId}`,
      {
        leftScenario: expectedComparison?.leftScenario,
        rightScenario: expectedComparison?.rightScenario,
        leftScreenshot: expectedComparison?.leftScreenshot,
        rightScreenshot: expectedComparison?.rightScreenshot,
        ...recomputed,
      },
      expectedComparison,
    );
    recorder.checkTruthy(
      `browser.comparison.${leftId}.${rightId}.visible`,
      recomputed.dimensionsEqual
        && recomputed.changedPixels > 0
        && recomputed.stronglyChangedPixels > 0
        && recomputed.meanAbsoluteChannelDelta > 0,
      `changed=${recomputed.changedPixels} strong=${recomputed.stronglyChangedPixels} mean=${recomputed.meanAbsoluteChannelDelta}`,
    );
    comparisons.push({
      leftScenario: leftId,
      rightScenario: rightId,
      ...recomputed,
    });
  }

  return {
    schema: `${RF_W033_VERIFIER_SCHEMA}:browser-verification`,
    generatedAt: RF_W033_VERIFIER_GENERATED_AT,
    workItem: RF_W033_VERIFIER_WORK_ITEM,
    issue: RF_W033_VERIFIER_ISSUE,
    readbackMismatches: mismatches,
    exactFileSet: actualFiles,
    manifest: {
      path: 'gayax-web/output/rf-w033-map-texture-browser/manifest.json',
      bytes: fs.statSync(
        path.join(browserOutputDirectory, 'manifest.json'),
      ).size,
      sha256: sha256(fs.readFileSync(
        path.join(browserOutputDirectory, 'manifest.json'),
      )),
    },
    summary: report.summary,
    scenarioChecks: {
      passed: totalScenarioChecks,
      total: RF_W033_SCENARIOS.length * 25,
    },
    scenarios: scenarioSummaries,
    comparisons,
  };
}

async function collectKernel() {
  const recorder = createRecorder();
  const implementationContract = collectImplementationContract(recorder);
  const evidence = await collectEvidenceAndApi(recorder);
  const textureAuthorityMatrix = collectTextureAuthorityMatrix(recorder);
  const browserVerification = collectBrowserVerification(recorder);
  const assertions = recorder.rows();
  const summary = {
    checked: assertions.length,
    matched: assertions.filter((row) => row.passed).length,
    failed: assertions.filter((row) => !row.passed).length,
  };
  return {
    assertions,
    summary,
    evidence,
    implementationContract,
    textureAuthorityMatrix,
    browserVerification,
  };
}

function buildMarkdown(verification, kernel, artifactIdentities) {
  const lines = [
    '# RF-W033 地图纹理权威与 DDS/PNG 运行态切换独立验证',
    '',
    `- 工作项：\`${RF_W033_VERIFIER_WORK_ITEM}\`；Issue：\`${RF_W033_VERIFIER_ISSUE}\``,
    `- 状态：\`${verification.status}\``,
    `- 独立断言：\`${kernel.summary.matched}/${kernel.summary.checked}\``,
    `- 浏览器场景门禁：\`${kernel.browserVerification.scenarioChecks.passed}/${kernel.browserVerification.scenarioChecks.total}\``,
    `- 预映射建议：\`${RF_W033_VERIFIER_PRE_MAPPING.version} / ${RF_W033_VERIFIER_PRE_MAPPING.changeId}\``,
    '',
    '## 原版定位与实现要求',
    '',
    ...kernel.implementationContract.originalLocator.map((entry) => (
      `- ${entry}`
    )),
    '',
    ...kernel.implementationContract.requirements.map((entry) => (
      `- ${entry}`
    )),
    '',
    '## 原版与资产证据',
    '',
    `- \`gayax.bin\`：${kernel.evidence.original.clientBinary.bytes} B · \`${kernel.evidence.original.clientBinary.sha256}\``,
    `- \`gayax.ini\`：${kernel.evidence.original.config.bytes} B · \`${kernel.evidence.original.config.sha256}\``,
    `- 原版默认：\`${JSON.stringify(kernel.evidence.original.config.defaults)}\``,
    '- 499：11 层 `base400..base410.dds`，每层 699,192 B、1024×1024、DXT1、11 mips；compressed array 层数 11。',
    '- 410：1 层 `base410.dds`，699,192 B、1024×1024、DXT1、11 mips；`base410.png` 1,239,069 B、1024×1024。',
    `- API GET \`base410.dds\`：${kernel.evidence.api.dds.bytes} B / \`${kernel.evidence.api.dds.sha256}\`；\`base410.png\`：${kernel.evidence.api.png.bytes} B / \`${kernel.evidence.api.png.sha256}\`。`,
    '- `UseResource` 仅切磁盘/GRS 源根；编码只由 `TextureCompression && DXT1` 能力门控决定。',
    '',
    '## 纹理权威矩阵',
    '',
    '| TC | S3TC | array | UseResource | 选择 | 原因 | 失败回退 |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...kernel.textureAuthorityMatrix.policyMatrix.map(({ input, output }) => (
      `| ${input.textureCompressionEnabled} | ${input.s3tcSupported} | ${input.compressedTextureArraySupported} | ${input.useResource} | ${output.selectedEncoding} | \`${output.reason}\` | ${output.ddsFailureFallback} |`
    )),
    '',
    `- 能力不可用：请求前选 PNG；DDS fetch/解析/格式/上传失败：fail-closed，运行态不切 PNG（${kernel.textureAuthorityMatrix.failClosedCases.length} 类合同）。`,
    '- 499：`web-combined-parent-composition-policy`，`originalParentGroupProof=false`；410：`standalone-runtime-composition-policy`。',
    '- 2D Zone 主地图继续只消费 PNG `assetUrl`，3D terrain base-map 才消费 DDS/PNG 权威。',
    '',
    '## Chromium 六场景证据',
    '',
    '| 场景 | Zone | 编码 | 层 | Checks | DDS fetch | PNG fetch | 2D PNG Image | Renderer 上下文 | 纹理 | 截图 SHA-256 |',
    '| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |',
    ...kernel.browserVerification.scenarios.map((entry) => (
      `| \`${entry.id}\` | ${entry.zoneId} | ${entry.encoding} | ${entry.layerCount} | ${entry.checksPassed}/${entry.checksTotal} | ${entry.ddsFetch} | ${entry.pngFetch} | ${entry.twoDMapPngImage} | ${entry.rendererContexts} | ${entry.textureReady ? entry.textureFormat : 'fallback'} | \`${entry.screenshot.sha256.slice(0, 16)}…\` |`
    )),
    '',
    '- 大厅 3D 舞台与游戏世界各创建一个 WebGL2 renderer；每场景共 2 个上下文，目标编码请求精确为 2×层数，且无额外编码回退。',
    '- 六个场景均为 1440×900、非纯色、同冻结帧两次截图 `changedPixels=0`；每场景均有大厅舞台与游戏 renderer 共 2 个 WebGL2 上下文。',
    '- DDS 503 注入场景：console/HTTP 503 与失败层数精确匹配，`textureReady=false`、`failureFallbackAttempted=false`、PNG fetch=`0`。',
    '',
    '## 独立画面差异复算',
    '',
    '| A | B | 变化像素 | 强变化 | 平均通道差 | 最大通道差 |',
    '| --- | --- | ---: | ---: | ---: | ---: |',
    ...kernel.browserVerification.comparisons.map((entry) => (
      `| \`${entry.leftScenario}\` | \`${entry.rightScenario}\` | ${entry.changedPixels} | ${entry.stronglyChangedPixels} | ${entry.meanAbsoluteChannelDelta} | ${entry.maxChannelDelta} |`
    )),
    '',
    '## 验证门禁',
    '',
    `- 独立断言：\`${kernel.summary.matched}/${kernel.summary.checked}\`，失败 \`${kernel.summary.failed}\`。`,
    '- 原版 PE/INI 哈希、地址、门控与 `UseResource` 边界逐项对照。',
    '- 499/410 运行层、PNG/DDS URL、本地文件哈希、DDS 11 mips 与 11 层 compressed array 重算。',
    '- API GET `base410.dds/png` 与本机 HTTP 返回逐字节一致。',
    '- 浏览器 exact-set 10 文件、manifest 自排除、截图尺寸/哈希/颜色数、网络请求及像素差均独立复算。',
    '',
    '## 保留边界与残余',
    '',
    '- `499` canonical 11 层仅证明当前 Web combined-parent 组合政策；不构成原版父组或原版组合控制流证明。',
    '- `baseMapRenderAuthority`、W016 字段与 legacy 10 层记录保留为历史 provenance；运行真值为 `baseMapRuntime`。',
    ...kernel.implementationContract.residualsPreserved.map((entry) => (
      `- \`${entry.id}\`（${entry.disposition}）：${entry.note}`
    )),
    '- Web/SwiftShader 可见差异不等同原版客户端同机位像素等价；真实 GPU/移动端矩阵未覆盖。',
    '',
    '## 产物与复跑',
    '',
    ...artifactIdentities.map((entry) => (
      `- \`${entry.path}\` · ${entry.bytes} B · \`${entry.sha256}\``
    )),
    '',
    '```powershell',
    'node --test --test-reporter=spec test/rf-w033-map-texture-authority.test.js',
    'node scripts/qa-rf-w033-map-texture-browser.mjs --write',
    'node scripts/qa-rf-w033-map-texture-browser.mjs --verify',
    'node scripts/verify-rf-w033-map-texture-authority.mjs --write',
    'node scripts/verify-rf-w033-map-texture-authority.mjs --verify',
    '```',
    '',
  ];
  return `${lines.join('\n')}`;
}

function artifactFile(name, value) {
  const buffer = Buffer.from(
    typeof value === 'string'
      ? value
      : `${JSON.stringify(value, null, 2)}\n`,
  );
  return {
    fileName: name,
    buffer,
    record: fileRecord(name, buffer),
  };
}

export async function buildRfW033VerifierArtifacts() {
  const kernel = await collectKernel();
  const evidenceFile = artifactFile(EVIDENCE_NAME, kernel.evidence);
  const contractFile = artifactFile(
    CONTRACT_NAME,
    kernel.implementationContract,
  );
  const matrixFile = artifactFile(
    MATRIX_NAME,
    kernel.textureAuthorityMatrix,
  );
  const browserFile = artifactFile(
    BROWSER_NAME,
    kernel.browserVerification,
  );
  const verification = {
    schema: RF_W033_VERIFIER_SCHEMA,
    generatedAt: RF_W033_VERIFIER_GENERATED_AT,
    status: kernel.summary.failed === 0 ? 'passed' : 'failed',
    workItem: RF_W033_VERIFIER_WORK_ITEM,
    issue: RF_W033_VERIFIER_ISSUE,
    preMappedRelease: { ...RF_W033_VERIFIER_PRE_MAPPING },
    summary: kernel.summary,
    browserSummary: kernel.browserVerification.summary,
    scenarioChecks: kernel.browserVerification.scenarioChecks,
    assertions: kernel.assertions,
    inputArtifacts: [
      evidenceFile.record,
      contractFile.record,
      matrixFile.record,
      browserFile.record,
    ],
    residualsPreserved: kernel.implementationContract.residualsPreserved,
    boundaries: kernel.implementationContract.boundaries,
  };
  const verificationFile = artifactFile(VERIFICATION_NAME, verification);
  const firstSixFiles = [
    evidenceFile,
    contractFile,
    matrixFile,
    browserFile,
    verificationFile,
  ];
  const artifactIdentities = firstSixFiles.map((entry) => entry.record);
  const reportMarkdown = artifactFile(
    REPORT_NAME,
    buildMarkdown(verification, kernel, artifactIdentities),
  );
  const files = [...firstSixFiles, reportMarkdown];
  const exactFileSet = RF_W033_VERIFIER_ARTIFACT_NAMES;
  const manifest = {
    schema: RF_W033_VERIFIER_MANIFEST_SCHEMA,
    generatedAt: RF_W033_VERIFIER_GENERATED_AT,
    workItem: RF_W033_VERIFIER_WORK_ITEM,
    issue: RF_W033_VERIFIER_ISSUE,
    status: verification.status,
    preMappedRelease: { ...RF_W033_VERIFIER_PRE_MAPPING },
    exactFileSet,
    expectedArtifactCount: exactFileSet.length,
    manifestSelfExcluded: true,
    files: files.map((entry) => entry.record),
    summary: {
      ...kernel.summary,
      browserScenarios: RF_W033_SCENARIOS.length,
      scenarioChecksPassed:
        kernel.browserVerification.scenarioChecks.passed,
      scenarioChecksTotal:
        kernel.browserVerification.scenarioChecks.total,
      browserExactFiles: kernel.browserVerification.exactFileSet.length,
      ddsLayers499: 11,
      ddsLayers410: 1,
    },
    inputs: {
      browserManifest: kernel.browserVerification.manifest,
      sourceIdentities: kernel.implementationContract.sourceIdentities,
    },
    repro: {
      write: 'node scripts/verify-rf-w033-map-texture-authority.mjs --write',
      verify: 'node scripts/verify-rf-w033-map-texture-authority.mjs --verify',
    },
  };
  const manifestFile = artifactFile(MANIFEST_NAME, manifest);
  return {
    verification,
    files: [...files, manifestFile],
    manifest,
  };
}

export function verifyRfW033VerifierArtifacts(
  outputDirectory = defaultOutputDirectory,
  built = null,
) {
  if (!built) {
    throw new Error('verifyRfW033VerifierArtifacts 需要异步构建结果');
  }
  const mismatches = [];
  if (!fs.existsSync(outputDirectory)) {
    return [{ code: 'output-directory-missing' }];
  }
  const actualFiles = fs.readdirSync(outputDirectory).sort();
  if (JSON.stringify(actualFiles) !== JSON.stringify(
    built.files.map((entry) => entry.fileName).sort(),
  )) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: built.files.map((entry) => entry.fileName).sort(),
      actual: actualFiles,
    });
    return mismatches;
  }
  for (const entry of built.files) {
    const target = path.join(outputDirectory, entry.fileName);
    if (!fs.existsSync(target)) {
      mismatches.push({
        code: 'file-missing',
        path: entry.fileName,
      });
      continue;
    }
    const actual = fs.readFileSync(target);
    if (actual.length !== entry.buffer.length) {
      mismatches.push({
        code: 'file-bytes-mismatch',
        path: entry.fileName,
        expected: entry.buffer.length,
        actual: actual.length,
      });
    }
    if (sha256(actual) !== sha256(entry.buffer)) {
      mismatches.push({
        code: 'file-sha256-mismatch',
        path: entry.fileName,
      });
    }
  }
  return mismatches;
}

export async function writeRfW033VerifierArtifacts(
  outputDirectory = defaultOutputDirectory,
) {
  const built = await buildRfW033VerifierArtifacts();
  if (fs.existsSync(outputDirectory)) {
    const unexpected = fs.readdirSync(outputDirectory)
      .filter((name) => !RF_W033_VERIFIER_ARTIFACT_NAMES.includes(name));
    if (unexpected.length > 0) {
      throw new Error(
        `输出目录存在 exact-set 之外条目：${unexpected.join(', ')}`,
      );
    }
  }
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const entry of built.files) {
    fs.writeFileSync(
      path.join(outputDirectory, entry.fileName),
      entry.buffer,
    );
  }
  const mismatches = verifyRfW033VerifierArtifacts(
    outputDirectory,
    built,
  );
  if (mismatches.length > 0) {
    throw new Error(`verifier exact-set 回读失败：${JSON.stringify(mismatches)}`);
  }
  return {
    built,
    mismatches,
  };
}

function helpText() {
  return [
    '用法：',
    '  node scripts/verify-rf-w033-map-texture-authority.mjs --write',
    '  node scripts/verify-rf-w033-map-texture-authority.mjs --verify',
  ].join('\n');
}

function parseArgs(argv) {
  if (argv.length === 0 || argv.includes('--verify')) {
    return { mode: 'verify' };
  }
  if (argv.includes('--write')) return { mode: 'write' };
  if (argv.includes('--help') || argv.includes('-h')) {
    return { mode: 'help' };
  }
  throw new Error(`未知参数：${argv.join(' ')}\n${helpText()}`);
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.mode === 'help') {
    process.stdout.write(`${helpText()}\n`);
    return;
  }
  if (options.mode === 'write') {
    const { built, mismatches } = await writeRfW033VerifierArtifacts();
    const manifestEntry = built.files.find(
      (entry) => entry.fileName === MANIFEST_NAME,
    );
    process.stdout.write([
      '[verify-rf-w033-map-texture-authority] written',
      `status=${built.verification.status}`,
      `assertions=${built.verification.summary.matched}/${built.verification.summary.checked}`,
      `browserChecks=${built.verification.scenarioChecks.passed}/${built.verification.scenarioChecks.total}`,
      `exactFiles=${built.files.length}`,
      `mismatches=${mismatches.length}`,
      `manifest.sha256=${manifestEntry.record.sha256}`,
      '',
    ].join('\n'));
    return;
  }
  const built = await buildRfW033VerifierArtifacts();
  const mismatches = verifyRfW033VerifierArtifacts(
    defaultOutputDirectory,
    built,
  );
  if (mismatches.length > 0) {
    process.stderr.write(`只读回读失败：${JSON.stringify(mismatches)}\n`);
    process.exitCode = 1;
    return;
  }
  const manifestEntry = built.files.find(
    (entry) => entry.fileName === MANIFEST_NAME,
  );
  process.stdout.write([
    '[verify-rf-w033-map-texture-authority] readback-match',
    `status=${built.verification.status}`,
    `assertions=${built.verification.summary.matched}/${built.verification.summary.checked}`,
    `browserChecks=${built.verification.scenarioChecks.passed}/${built.verification.scenarioChecks.total}`,
    `exactFiles=${built.files.length}`,
    `mismatches=${mismatches.length}`,
    `manifest.sha256=${manifestEntry.record.sha256}`,
    '',
  ].join('\n'));
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W033 独立 verifier 失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
