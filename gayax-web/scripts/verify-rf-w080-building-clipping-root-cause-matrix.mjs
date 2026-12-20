#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RF_W080_EVIDENCE_GRADE,
  RF_W080_MANIFEST_SCHEMA,
  RF_W080_OUTPUT_NAMES,
  RF_W080_OUTPUT_RELATIVE_PATH,
  RF_W080_SCHEMA,
  RF_W080_STATUS,
  analyzeBuildingClippingRootCauseMatrix,
  createRfW080Manifest,
  renderRfW080Markdown,
  sha256,
  stableJson,
  validateRfW080Manifest,
  validateRfW080Report,
} from '../src/rf-w080-building-clipping-root-cause-matrix.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const defaultWebRoot = path.resolve(scriptDirectory, '..');
const defaultRepoRoot = path.resolve(defaultWebRoot, '..');
const MATRIX_JSON = 'root-cause-matrix.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';

export const RF_W080_INPUT_SPECS = Object.freeze({
  w057Report: Object.freeze({
    path: 'gayax-web/output/rf-w057-all-zone-building-grounding/report.json',
    bytes: 5_633_569,
    sha256:
      '56dacfe7f43b57c6ae5037513676ac9737fa94308da2903f800384fff263bf25',
    kind: 'json',
  }),
  w071Report: Object.freeze({
    path:
      'gayax-web/output/forward-rf-w071-active-zone-map-alignment/report.json',
    bytes: 617_110,
    sha256:
      'd24686678ffc62e4cc95c5f2fd018a3e00e0f68a7b52e96d840559ebc6d81ed2',
    kind: 'json',
  }),
  w071Manifest: Object.freeze({
    path:
      'gayax-web/output/forward-rf-w071-active-zone-map-alignment/manifest.json',
    bytes: 507,
    sha256:
      '972b4feddec43aa858848ba5978fb66529265df7b7450d736918ca3bd5c88a5d',
    kind: 'json',
  }),
  w072Report: Object.freeze({
    path:
      'gayax-web/output/forward-rf-w072-building-penetration-browser-qa/report.json',
    bytes: 410_517,
    sha256:
      'c90debc4da9ffb9a229021dd6ed4eeda9fcaaea418c91e9af4723cd3273c7024',
    kind: 'json',
  }),
  w072ReportMarkdown: Object.freeze({
    path:
      'gayax-web/output/forward-rf-w072-building-penetration-browser-qa/report.md',
    bytes: 22_697,
    sha256:
      '44c49dfd7634776863f12370adc3ab4d7faafb176b08e77d5da111845341f296',
    kind: 'text',
  }),
  w072Manifest: Object.freeze({
    path:
      'gayax-web/output/forward-rf-w072-building-penetration-browser-qa/manifest.json',
    bytes: 3_118,
    sha256:
      'cb3a9b2c3404ed01ff2a13fcfa6a7ece4d8ce499dd4222f271d8bb0a73904fb3',
    kind: 'json',
  }),
  e192Matrix: Object.freeze({
    path:
      'gayax-web/output/reverse-e192-building-render-state-static/probe-mount-state-matrix.json',
    bytes: 319_519,
    sha256:
      '0a02166aa444de9c8330a4fcb909b7d89ad05a7be2f4edfdc3eebf61205498ae',
    kind: 'json',
  }),
  e192Descriptor: Object.freeze({
    path:
      'gayax-web/output/reverse-e192-building-render-state-static/descriptor-boundary-contract.json',
    bytes: 16_503,
    sha256:
      '3b611e432df549a24686d6eb77f1600ddfbcf1119ae644f280738460f0114ca4',
    kind: 'json',
  }),
  e192Evidence: Object.freeze({
    path:
      'gayax-web/output/reverse-e192-building-render-state-static/evidence.json',
    bytes: 8_221,
    sha256:
      '4f86ba1e129c19b60196387e9e933d226a76d86b6975acf020e6bb55d5e7d597',
    kind: 'json',
  }),
  e192Implementation: Object.freeze({
    path:
      'gayax-web/output/reverse-e192-building-render-state-static/implementation-contract.json',
    bytes: 9_682,
    sha256:
      '8c6812e6bf8262939b1a269eca5dc8d9469687cc7f1284cb541f47520e6620cd',
    kind: 'json',
  }),
  e192Manifest: Object.freeze({
    path:
      'gayax-web/output/reverse-e192-building-render-state-static/manifest.json',
    bytes: 3_159,
    sha256:
      '25d07951f221c4d5363b60e95c7f6aac32ba912b7af9608c13379b9d68f9ef09',
    kind: 'json',
  }),
  clientBinary: Object.freeze({
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    kind: 'binary',
  }),
  worldRenderer: Object.freeze({
    path: 'gayax-web/public/world-renderer.js',
    bytes: 597_457,
    sha256:
      '60631214f8f69d94ad415d60e8281bba9ca1e613b979cdd09cef5cb8a7422d79',
    kind: 'source',
  }),
  environmentNifState: Object.freeze({
    path: 'gayax-web/public/environment-nif-state.js',
    bytes: 24_826,
    sha256:
      '7a8d90767f368c72f88d11c4d77e84715b28ab6e1069fe1a84e296ae9fa15bcf',
    kind: 'source',
  }),
  environmentMesh: Object.freeze({
    path: 'gayax-web/src/environment-mesh.js',
    bytes: 38_148,
    sha256:
      '3c19c814ec9699172302f8e5285d137863620691f09f7c6ac123330f2166c117',
    kind: 'source',
  }),
  terrain: Object.freeze({
    path: 'gayax-web/src/terrain.js',
    bytes: 4_581,
    sha256:
      'f0f80460f0c6e991c14cd322bba0c705b9003917fe320a4a8d4c7abd5580886f',
    kind: 'source',
  }),
  terrainHeight: Object.freeze({
    path: 'gayax-web/src/terrain-height.js',
    bytes: 42_004,
    sha256:
      'fa5052eadbcc4f2469896e318e1179d54034562971a7a607bd1cc78b9c0bc1a3',
    kind: 'source',
  }),
  worlds: Object.freeze({
    path: 'gayax-web/src/worlds.js',
    bytes: 34_930,
    sha256:
      '0ffbe47e2bdbd8dee03263989f15d94dc809aad3726669bb0dd56459d2e7dee1',
    kind: 'source',
  }),
  server: Object.freeze({
    path: 'gayax-web/src/server.js',
    bytes: 70_842,
    sha256:
      '6bcc59000e789daf0f6febb32e10416602d9bebc0bf22038a1712aafb6b251e7',
    kind: 'source',
  }),
  environmentArchive: Object.freeze({
    path: 'gayax-web/imports/gayax-environment.json',
    bytes: 61_480_786,
    sha256:
      'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
    kind: 'binary',
  }),
  environmentManifest: Object.freeze({
    path: 'gayax-web/imports/gayax-environment.manifest.json',
    bytes: 44_933,
    sha256:
      '5aad54bb2050e6c609b213df734e3b112e623dbbe958635a249e006004914e87',
    kind: 'json',
  }),
  meshBridge02: Object.freeze({
    path:
      'gayax-web/imports/gayax-environment-assets/meshes/building-es-bridge02.json',
    bytes: 62_789,
    sha256:
      '627d010ca79a525bbbb3f43a800d2c2ea7e47789c42a74a49779b24ec529f7c2',
    kind: 'json',
  }),
  meshTitanBridge02: Object.freeze({
    path:
      'gayax-web/imports/gayax-environment-assets/meshes/building-es-titanbridge02.json',
    bytes: 294_124,
    sha256:
      '8a925864e1720ff07009b64d8bcdc82ed2526a95d610ca73e07b605c929e5cb2',
    kind: 'json',
  }),
  meshStone02: Object.freeze({
    path:
      'gayax-web/imports/gayax-environment-assets/meshes/building-es-stone02.json',
    bytes: 15_669,
    sha256:
      'dbf3e3b3f0433c82b724eaa1b30191ef78708bae22dff7a56a02bd8452ea4d02',
    kind: 'json',
  }),
  meshWell02: Object.freeze({
    path:
      'gayax-web/imports/gayax-environment-assets/meshes/group-el-well02.json',
    bytes: 357_198,
    sha256:
      '10d866836e1e1ff72ef3fb4bf98cc0646985d878753ec5021d35be1fb07a9e5d',
    kind: 'json',
  }),
  meshEp01: Object.freeze({
    path:
      'gayax-web/imports/gayax-environment-assets/meshes/group-ge-ep01.json',
    bytes: 37_314,
    sha256:
      '142359675712213b51a977378f71e0962f27c079bac661424cc7e68e964e35a7',
    kind: 'json',
  }),
});

const W072_RUNTIME_PIN_KEYS = Object.freeze({
  worldRenderer: 'worldRenderer',
  environmentNifState: 'environmentNifState',
  environmentMesh: 'environmentMesh',
  terrain: 'terrain',
  terrainHeight: 'terrainHeight',
  worlds: 'worlds',
  server: 'server',
  environmentArchive: 'environmentArchive',
  environmentManifest: 'environmentManifest',
});

function fail(message) {
  throw new Error(message);
}

function isRegularFile(filePath) {
  try {
    return fs.lstatSync(filePath).isFile();
  } catch {
    return false;
  }
}

function readPinnedBytes(pin, repoRoot) {
  const absolutePath = path.resolve(repoRoot, ...pin.path.split('/'));
  if (!isRegularFile(absolutePath)) {
    fail(`RF-W080 固定输入缺失或不是普通文件：${pin.path}`);
  }
  const bytes = fs.readFileSync(absolutePath);
  if (bytes.length !== pin.bytes) {
    fail(
      `RF-W080 固定输入字节数漂移：${pin.path} actual=${bytes.length} expected=${pin.bytes}`,
    );
  }
  const digest = sha256(bytes);
  if (digest !== pin.sha256) {
    fail(
      `RF-W080 固定输入 SHA-256 漂移：${pin.path} actual=${digest} expected=${pin.sha256}`,
    );
  }
  return { bytes, absolutePath };
}

function parseJsonBytes(bytes, label) {
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    fail(`RF-W080 ${label} JSON 无法解析：${error.message}`);
  }
}

function countPhysicalLines(bytes) {
  const text = bytes.toString('utf8');
  if (!text.length) return 0;
  const segments = text.split(/\r\n|\n|\r/u);
  return segments.at(-1) === '' ? segments.length - 1 : segments.length;
}

export function verifyRfW080PinnedFile(pin, repoRoot = defaultRepoRoot) {
  const { bytes, absolutePath } = readPinnedBytes(pin, repoRoot);
  return {
    id: null,
    path: pin.path,
    absolutePath,
    bytes: bytes.length,
    sha256: pin.sha256,
    matched: true,
  };
}

function verifyLivePin(id, pin, repoRoot, overrides = new Map()) {
  const overridePath = overrides.get(id);
  if (overridePath) {
    if (!isRegularFile(overridePath)) {
      fail(`RF-W080 live pin 缺失：${id} ${overridePath}`);
    }
    const bytes = fs.readFileSync(overridePath);
    if (bytes.length !== pin.bytes || sha256(bytes) !== pin.sha256) {
      fail(`RF-W080 live pin 漂移：${id} ${overridePath}`);
    }
    return {
      id,
      path: overridePath,
      bytes: bytes.length,
      sha256: pin.sha256,
      matched: true,
    };
  }
  const { bytes } = readPinnedBytes(pin, repoRoot);
  return {
    id,
    path: pin.path,
    bytes: bytes.length,
    sha256: pin.sha256,
    matched: true,
  };
}

function verifyW071SourcePins(w071, repoRoot) {
  const pins = Array.isArray(w071.sourcePins) ? w071.sourcePins : [];
  if (pins.length !== 24) {
    fail(`RF-W080 W071 sourcePins 应为 24，实际 ${pins.length}`);
  }
  for (const pin of pins) {
    if (
      typeof pin.path !== 'string'
      || !Number.isInteger(pin.bytes)
      || !/^[0-9a-f]{64}$/u.test(pin.sha256 ?? '')
    ) {
      fail(`RF-W080 W071 source pin 结构无效：${pin.id ?? pin.path}`);
    }
    readPinnedBytes(pin, repoRoot);
  }
  return {
    count: pins.length,
    allMatched: true,
    entries: pins.map((pin) => ({
      id: pin.id,
      path: pin.path,
      bytes: pin.bytes,
      sha256: pin.sha256,
      matched: true,
    })),
  };
}

function verifyW072RuntimePins(w072, repoRoot) {
  const before = w072.runtime?.sourceHashesBefore;
  const after = w072.runtime?.sourceHashesAfter;
  if (
    !before
    || typeof before !== 'object'
    || Object.keys(before).length !== 9
    || w072.runtime?.sourceFilesUnchanged !== true
  ) {
    fail('RF-W080 W072 runtime sourceHashesBefore/After 边界无效');
  }
  const keys = Object.keys(before).sort();
  const expectedKeys = Object.keys(W072_RUNTIME_PIN_KEYS).sort();
  if (
    keys.length !== expectedKeys.length
    || keys.some((key, index) => key !== expectedKeys[index])
  ) {
    fail(`RF-W080 W072 runtime pin keys 不符：${keys.join(',')}`);
  }
  const entries = [];
  for (const runtimeKey of keys) {
    const embedded = before[runtimeKey];
    const specKey = W072_RUNTIME_PIN_KEYS[runtimeKey];
    const spec = RF_W080_INPUT_SPECS[specKey];
    if (
      embedded.path !== spec.path
      || embedded.bytes !== spec.bytes
      || embedded.sha256 !== spec.sha256
    ) {
      fail(`RF-W080 W072 runtime pin 与脚本 pin 不一致：${runtimeKey}`);
    }
    readPinnedBytes(embedded, repoRoot);
    entries.push({
      id: runtimeKey,
      path: embedded.path,
      bytes: embedded.bytes,
      sha256: embedded.sha256,
      matched: true,
    });
  }
  if (stableJson(before) !== stableJson(after)) {
    fail('RF-W080 W072 sourceHashesBefore 与 sourceHashesAfter 不一致');
  }
  return { count: entries.length, allMatched: true, entries };
}

function verifyE192Manifest(e192Manifest, repoRoot) {
  if (
    e192Manifest.schema !== 'gayax.e192.manifest.v1'
    || e192Manifest.issue !== 203
    || e192Manifest.round !== 178
    || e192Manifest.selfExcluded !== true
    || e192Manifest.fileCount !== 5
  ) {
    fail('RF-W080 E192 manifest 身份或自排除边界无效');
  }
  const expectedContentFiles = [
    'descriptor-boundary-contract.json',
    'evidence.json',
    'implementation-contract.json',
    'probe-mount-state-matrix.json',
  ];
  const actualContentFiles = Object.keys(e192Manifest.files ?? {}).sort();
  if (
    actualContentFiles.length !== expectedContentFiles.length
    || actualContentFiles.some(
      (name, index) => name !== expectedContentFiles[index],
    )
  ) {
    fail(
      `RF-W080 E192 manifest content files 不符：${actualContentFiles.join(',')}`,
    );
  }
  const baseDirectory = path.resolve(
    repoRoot,
    'gayax-web',
    'output',
    'reverse-e192-building-render-state-static',
  );
  const entries = [];
  for (const name of expectedContentFiles) {
    const pin = e192Manifest.files[name];
    const absolutePath = path.join(baseDirectory, name);
    if (!isRegularFile(absolutePath)) {
      fail(`RF-W080 E192 manifest 文件缺失：${name}`);
    }
    const bytes = fs.readFileSync(absolutePath);
    const digest = sha256(bytes);
    const lines = countPhysicalLines(bytes);
    if (
      bytes.length !== pin.bytes
      || digest !== pin.sha256
      || lines !== pin.lines
    ) {
      fail(
        `RF-W080 E192 manifest 复算不一致：${name} bytes=${bytes.length}/${pin.bytes} lines=${lines}/${pin.lines} sha=${digest}/${pin.sha256}`,
      );
    }
    entries.push({
      name,
      path: path.relative(repoRoot, absolutePath).replaceAll('\\', '/'),
      bytes: pin.bytes,
      lines: pin.lines,
      sha256: pin.sha256,
      matched: true,
    });
  }
  const manifestPin = RF_W080_INPUT_SPECS.e192Manifest;
  const manifestPath = path.resolve(
    repoRoot,
    ...manifestPin.path.split('/'),
  );
  if (!isRegularFile(manifestPath)) {
    fail('RF-W080 E192 manifest 输入缺失');
  }
  const manifestBytes = fs.readFileSync(manifestPath);
  if (
    manifestBytes.length !== manifestPin.bytes
    || sha256(manifestBytes) !== manifestPin.sha256
  ) {
    fail('RF-W080 E192 manifest 输入漂移');
  }
  return { count: entries.length, allMatched: true, entries };
}

function verifyE192MeshPins(e192Matrix, repoRoot) {
  const probes = Array.isArray(e192Matrix.probes) ? e192Matrix.probes : [];
  if (probes.length !== 5) {
    fail(`RF-W080 E192 probes 应为 5，实际 ${probes.length}`);
  }
  const entries = [];
  const seenAssets = new Set();
  for (const probe of probes) {
    if (seenAssets.has(probe.assetId)) {
      fail(`RF-W080 E192 asset 重复：${probe.assetId}`);
    }
    seenAssets.add(probe.assetId);
    const absolutePath = path.resolve(
      repoRoot,
      ...String(probe.packagePath).split('/'),
    );
    if (!isRegularFile(absolutePath)) {
      fail(`RF-W080 E192 mesh 缺失：${probe.packagePath}`);
    }
    const bytes = fs.readFileSync(absolutePath);
    const digest = sha256(bytes);
    if (
      bytes.length !== probe.package.bytes
      || digest !== probe.package.sha256
    ) {
      fail(
        `RF-W080 E192 mesh pin 漂移：${probe.assetId} bytes=${bytes.length}/${probe.package.bytes} sha=${digest}/${probe.package.sha256}`,
      );
    }
    entries.push({
      assetId: probe.assetId,
      path: probe.packagePath,
      bytes: probe.package.bytes,
      sha256: probe.package.sha256,
      matched: true,
    });
  }
  return { count: entries.length, allMatched: true, entries };
}

function verifyPublishedManifestFiles(
  manifest,
  baseDirectory,
  expectedCount,
  label,
) {
  const entries = Array.isArray(manifest.files) ? manifest.files : [];
  if (entries.length !== expectedCount) {
    fail(
      `RF-W080 ${label} manifest 文件数不符：actual=${entries.length} expected=${expectedCount}`,
    );
  }
  const seen = new Set();
  const rows = [];
  for (const entry of entries) {
    if (
      typeof entry.name !== 'string'
      || !entry.name
      || seen.has(entry.name)
      || !Number.isInteger(entry.bytes)
      || !/^[0-9a-f]{64}$/u.test(entry.sha256 ?? '')
    ) {
      fail(`RF-W080 ${label} manifest entry 无效：${entry.name}`);
    }
    seen.add(entry.name);
    const absolutePath = path.join(baseDirectory, entry.name);
    if (!isRegularFile(absolutePath)) {
      fail(`RF-W080 ${label} manifest 文件缺失：${entry.name}`);
    }
    const bytes = fs.readFileSync(absolutePath);
    const digest = sha256(bytes);
    if (bytes.length !== entry.bytes || digest !== entry.sha256) {
      fail(
        `RF-W080 ${label} manifest 文件漂移：${entry.name} bytes=${bytes.length}/${entry.bytes} sha=${digest}/${entry.sha256}`,
      );
    }
    rows.push({
      name: entry.name,
      bytes: entry.bytes,
      sha256: entry.sha256,
      matched: true,
    });
  }
  return { count: rows.length, allMatched: true, entries: rows };
}

export function collectRfW080Evidence(options) {
  const repoRoot = path.resolve(options.repoRoot);
  const loaded = {};
  const pinEntries = [];
  for (const [id, pin] of Object.entries(RF_W080_INPUT_SPECS)) {
    const { bytes } = readPinnedBytes(pin, repoRoot);
    loaded[id] = pin.kind === 'json' ? parseJsonBytes(bytes, id) : bytes;
    pinEntries.push({
      id,
      path: pin.path,
      bytes: bytes.length,
      sha256: pin.sha256,
      matched: true,
    });
  }
  const w057 = loaded.w057Report;
  const w071 = loaded.w071Report;
  const w072 = loaded.w072Report;
  const w072Manifest = loaded.w072Manifest;
  const w071Manifest = loaded.w071Manifest;
  const e192Matrix = loaded.e192Matrix;
  const e192Descriptor = loaded.e192Descriptor;
  const e192Manifest = loaded.e192Manifest;

  const w071ManifestResult = verifyPublishedManifestFiles(
    w071Manifest,
    path.resolve(
      repoRoot,
      'gayax-web',
      'output',
      'forward-rf-w071-active-zone-map-alignment',
    ),
    2,
    'W071',
  );
  const w072ManifestResult = verifyPublishedManifestFiles(
    w072Manifest,
    path.resolve(
      repoRoot,
      'gayax-web',
      'output',
      'forward-rf-w072-building-penetration-browser-qa',
    ),
    17,
    'W072',
  );
  const w071SourcePins = verifyW071SourcePins(w071, repoRoot);
  const w072RuntimePins = verifyW072RuntimePins(w072, repoRoot);
  const e192ManifestResult = verifyE192Manifest(e192Manifest, repoRoot);
  const e192MeshPins = verifyE192MeshPins(e192Matrix, repoRoot);
  const clientPin = RF_W080_INPUT_SPECS.clientBinary;
  const inputIntegrity = {
    pinnedInputCount: pinEntries.length,
    allPinnedInputsMatch: true,
    pins: pinEntries,
    clientBinary: {
      path: clientPin.path,
      bytes: clientPin.bytes,
      sha256: clientPin.sha256,
      matched: true,
    },
    w071SourcePinCount: w071SourcePins.count,
    w071SourcePinsMatch: w071SourcePins.allMatched,
    w071SourcePins: w071SourcePins.entries,
    w071ManifestFileCount: w071ManifestResult.count,
    w071ManifestMatch: w071ManifestResult.allMatched,
    w071ManifestFiles: w071ManifestResult.entries,
    w072RuntimePinCount: w072RuntimePins.count,
    w072RuntimePinsMatch: w072RuntimePins.allMatched,
    w072RuntimePins: w072RuntimePins.entries,
    w072ManifestFileCount: w072ManifestResult.count,
    w072ManifestMatch: w072ManifestResult.allMatched,
    w072ManifestFiles: w072ManifestResult.entries,
    e192ManifestFileCount: e192ManifestResult.count,
    e192ManifestMatch: e192ManifestResult.allMatched,
    e192ManifestFiles: e192ManifestResult.entries,
    e192MeshPinCount: e192MeshPins.count,
    e192MeshPinsMatch: e192MeshPins.allMatched,
    e192MeshPins: e192MeshPins.entries,
  };
  return {
    w057,
    w071,
    w072,
    e192Matrix,
    e192Descriptor,
    e192Manifest,
    inputIntegrity,
  };
}

export function generateRfW080Bundle(options) {
  const evidence = collectRfW080Evidence(options);
  const report = analyzeBuildingClippingRootCauseMatrix(evidence);
  validateRfW080Report(report);
  const reportText = renderRfW080Markdown(report);
  const matrixBytes = Buffer.from(stableJson(report), 'utf8');
  const reportBytes = Buffer.from(reportText, 'utf8');
  const manifest = createRfW080Manifest(report, {
    matrixBytes,
    reportBytes,
  });
  const manifestBytes = Buffer.from(stableJson(manifest), 'utf8');
  validateRfW080Manifest(manifest, {
    [MATRIX_JSON]: matrixBytes,
    [REPORT_MARKDOWN]: reportBytes,
  });
  return {
    evidence,
    report,
    reportText,
    manifest,
    files: {
      [MATRIX_JSON]: matrixBytes,
      [REPORT_MARKDOWN]: reportBytes,
      [MANIFEST_JSON]: manifestBytes,
    },
  };
}

function readBackBundle(outputDirectory, expectedFiles) {
  if (!fs.existsSync(outputDirectory) || !fs.statSync(outputDirectory).isDirectory()) {
    fail(`RF-W080 输出目录缺失：${outputDirectory}`);
  }
  const actualNames = fs.readdirSync(outputDirectory).sort();
  const expectedNames = [...RF_W080_OUTPUT_NAMES].sort();
  if (
    actualNames.length !== expectedNames.length
    || actualNames.some((name, index) => name !== expectedNames[index])
  ) {
    fail(
      `RF-W080 输出目录 exact-set 不符：actual=${actualNames.join(',')} expected=${expectedNames.join(',')}`,
    );
  }
  const files = {};
  for (const name of expectedNames) {
    const bytes = fs.readFileSync(path.join(outputDirectory, name));
    if (!Buffer.isBuffer(bytes) || !bytes.equals(expectedFiles[name])) {
      fail(`RF-W080 输出内容与确定性重建不一致：${name}`);
    }
    files[name] = bytes;
  }
  let report;
  let manifest;
  try {
    report = JSON.parse(files[MATRIX_JSON].toString('utf8'));
    manifest = JSON.parse(files[MANIFEST_JSON].toString('utf8'));
  } catch (error) {
    fail(`RF-W080 输出 JSON 无法解析：${error.message}`);
  }
  if (report.schema !== RF_W080_SCHEMA) fail('RF-W080 matrix schema 不匹配');
  if (manifest.schema !== RF_W080_MANIFEST_SCHEMA) {
    fail('RF-W080 manifest schema 不匹配');
  }
  validateRfW080Report(report);
  validateRfW080Manifest(manifest, files);
  return { report, manifest, files };
}

export function writeRfW080Bundle(options) {
  const bundle = generateRfW080Bundle(options);
  fs.mkdirSync(options.outputDirectory, { recursive: true });
  for (const name of RF_W080_OUTPUT_NAMES) {
    fs.writeFileSync(path.join(options.outputDirectory, name), bundle.files[name]);
  }
  const readback = readBackBundle(
    options.outputDirectory,
    bundle.files,
  );
  return {
    mode: 'write',
    ...bundle,
    readback,
  };
}

export function verifyRfW080Bundle(options) {
  const bundle = generateRfW080Bundle(options);
  const readback = readBackBundle(
    options.outputDirectory,
    bundle.files,
  );
  return {
    mode: 'verify',
    ...bundle,
    readback,
  };
}

function parsePositiveOutput(value) {
  if (typeof value !== 'string' || !value.trim()) {
    fail('RF-W080 路径参数不能为空');
  }
  return path.resolve(value);
}

export function parseRfW080Args(argv) {
  const options = {
    repoRoot: defaultRepoRoot,
    outputDirectory: path.join(
      defaultRepoRoot,
      ...RF_W080_OUTPUT_RELATIVE_PATH.split('/'),
    ),
    write: false,
    verify: false,
    json: false,
    help: false,
  };
  const seen = new Set();
  let helpRequested = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (seen.has(argument)) {
      fail(`RF-W080 重复参数：${argument}`);
    }
    seen.add(argument);
    if (argument === '--write') {
      options.write = true;
    } else if (argument === '--verify') {
      options.verify = true;
    } else if (argument === '--json') {
      options.json = true;
    } else if (argument === '--help') {
      options.help = true;
      helpRequested = true;
    } else if (argument === '--repo-root') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        fail('RF-W080 --repo-root 缺少路径');
      }
      index += 1;
      options.repoRoot = parsePositiveOutput(value);
      if (!seen.has('--output-dir')) {
        options.outputDirectory = path.join(
          options.repoRoot,
          ...RF_W080_OUTPUT_RELATIVE_PATH.split('/'),
        );
      }
    } else if (argument === '--output-dir') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        fail('RF-W080 --output-dir 缺少路径');
      }
      index += 1;
      options.outputDirectory = parsePositiveOutput(value);
    } else {
      fail(`RF-W080 未知参数：${argument}`);
    }
  }
  if (options.write && options.verify) {
    fail('RF-W080 --write 与 --verify 不能同时使用');
  }
  if (helpRequested && argv.length !== 1) {
    fail('RF-W080 --help 不能与其他参数同时使用');
  }
  return options;
}

function summaryFromReport(report, mode, outputDirectory = null) {
  return {
    mode,
    workItem: report.workItem,
    issue: report.issue,
    round: report.round,
    status: report.status,
    evidenceGrade: report.evidenceGrade,
    productChangesApplied: report.productChangesApplied,
    zones: report.summary.activeZones,
    probes: report.summary.probes,
    groundingCandidates: report.summary.groundingCandidates,
    browserAdjudicatedGroundingCandidates:
      report.summary.browserAdjudicatedGroundingCandidates,
    unadjudicatedGroundingCandidates:
      report.summary.unadjudicatedGroundingCandidates,
    e192RenderedShapes: report.summary.e192RenderedShapes,
    files: [...RF_W080_OUTPUT_NAMES],
    outputDirectory,
  };
}

function printSummary(result, jsonMode = false) {
  const summary = summaryFromReport(
    result.report,
    result.mode,
    result.options?.outputDirectory ?? null,
  );
  if (jsonMode) {
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
    return;
  }
  const lines = [
    '[rf-w080] building-clipping-root-cause-matrix',
    `mode=${summary.mode}`,
    `status=${summary.status}/${summary.evidenceGrade}`,
    `zones=${summary.zones} probes=${summary.probes}`,
    `groundingCandidates=${summary.groundingCandidates} browserAdjudicated=${summary.browserAdjudicatedGroundingCandidates} unadjudicated=${summary.unadjudicatedGroundingCandidates}`,
    `e192RenderedShapes=${summary.e192RenderedShapes}`,
    `productChangesApplied=${summary.productChangesApplied}`,
    `files=${summary.files.join(',')}`,
    summary.outputDirectory ? `outputDir=${summary.outputDirectory}` : null,
  ].filter(Boolean);
  process.stdout.write(`${lines.join('\n')}\n`);
}

function helpText() {
  return [
    'RF-W080 building clipping / grounding root-cause matrix QA',
    '',
    'Usage:',
    '  node gayax-web/scripts/verify-rf-w080-building-clipping-root-cause-matrix.mjs',
    '  node gayax-web/scripts/verify-rf-w080-building-clipping-root-cause-matrix.mjs --write',
    '  node gayax-web/scripts/verify-rf-w080-building-clipping-root-cause-matrix.mjs --verify',
    '  node gayax-web/scripts/verify-rf-w080-building-clipping-root-cause-matrix.mjs --json',
    '',
    'Modes:',
    '  no mode      Recompute and validate without writing files',
    '  --write      Write root-cause-matrix.json, report.md and manifest.json, then read back',
    '  --verify     Recompute deterministically and reject tamper or extra files',
    '',
    'Options:',
    '  --repo-root <dir>    Override repository root for pinned inputs',
    '  --output-dir <dir>   Override output bundle directory',
    '  --json               Print machine-readable summary',
    '  --help               Show this help',
    '',
  ].join('\n');
}

export function runRfW080Cli(argv) {
  const options = parseRfW080Args(argv);
  if (options.help) {
    process.stdout.write(helpText());
    return { exitCode: 0, mode: 'help' };
  }
  let result;
  if (options.write) {
    result = writeRfW080Bundle(options);
  } else if (options.verify) {
    result = verifyRfW080Bundle(options);
  } else {
    const bundle = generateRfW080Bundle(options);
    result = { ...bundle, mode: 'audit' };
  }
  result.options = options;
  printSummary(result, options.json);
  return {
    exitCode: 0,
    mode: result.mode,
    result,
  };
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(scriptPath)
) {
  try {
    const result = runRfW080Cli(process.argv.slice(2));
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(
      `[rf-w080] ERROR: ${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 2;
  }
}
