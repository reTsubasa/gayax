#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RF_W079_GRID,
  RF_W079_MANIFEST_SCHEMA,
  RF_W079_OUTPUT_NAMES,
  RF_W079_SCHEMA,
  analyzeRawTerrainAudit,
  createRawTerrainAuditManifest,
  decodeRawGrid,
  renderRawTerrainAuditReport,
  sha256,
  stableJson,
  validateRawTerrainAudit,
  validateRawTerrainAuditManifest,
} from '../src/rf-w079-raw-terrain-coordinate-audit.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const defaultRawDirectory = path.join(
  webRoot,
  'imports',
  'gayax-etc-zones',
  'source',
  'raw',
);
const defaultServerZoned = path.join(
  os.tmpdir(),
  'gayax-re',
  'server',
  'home',
  'game',
  'newworld',
  'zoned',
);
const defaultDecompileRoot = path.join(os.tmpdir(), 'gayax-re', 'decompiled');
const defaultClientBinary = path.join(
  repoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const defaultIndoorFile = path.join(
  webRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'indoor.txt',
);
const defaultE122File = path.join(
  webRoot,
  'output',
  'reverse-e122-zone-split-resolution',
  'zone-data-contract.json',
);
const defaultE162File = path.join(
  webRoot,
  'output',
  'reverse-e162-terrain-grounding-reconciliation',
  'terrain-authority-matrix.json',
);
const defaultW074File = path.join(
  webRoot,
  'output',
  'reverse-rf-w074-terrain-map-authority',
  'terrain-map-authority-matrix.json',
);
const defaultOutputDirectory = path.join(
  webRoot,
  'output',
  'reverse-rf-w079-raw-terrain-coordinate-audit',
);

export const RF_W079_PINNED_INPUTS = Object.freeze({
  clientRaw220: {
    relativePath: 'v220.raw',
    logicalPath:
      'gayax-web/imports/gayax-etc-zones/source/raw/v220.raw',
    bytes: 821_762,
    sha256:
      '3aed8cd22bef7213aebeabcb1abcb08123270f5939af0a39f1bb4664454d372b',
  },
  clientRaw320: {
    relativePath: 'v320.raw',
    logicalPath:
      'gayax-web/imports/gayax-etc-zones/source/raw/v320.raw',
    bytes: 821_762,
    sha256:
      '9370c4aa730e112de03ecca0e499155dcf49be5d635874f36dc8c991ed91e1bd',
  },
  height220: {
    relativePath: 'height220.raw',
    logicalPath: 'VMDK:/game/newworld/zoned/height220.raw',
    bytes: 821_762,
    sha256:
      '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627',
  },
  height320: {
    relativePath: 'height320.raw',
    logicalPath: 'VMDK:/game/newworld/zoned/height320.raw',
    bytes: 821_762,
    sha256:
      '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1',
  },
  height007: {
    relativePath: 'height007.raw',
    logicalPath: 'VMDK:/game/newworld/zoned/height007.raw',
    bytes: 821_762,
    sha256:
      '987c834be91ad905f07b539d363290d4d0cef23744904811136afec35fd06c07',
  },
  height200: {
    relativePath: 'height200.raw',
    logicalPath: 'VMDK:/game/newworld/zoned/height200.raw',
    bytes: 821_762,
    sha256:
      'df5d35631a96ab037c060a69c60d4ccf0ca4799ed2551de1d673bfe8d40b3b5f',
  },
  height205: {
    relativePath: 'height205.raw',
    logicalPath: 'VMDK:/game/newworld/zoned/height205.raw',
    bytes: 821_762,
    sha256:
      '0ff15ac686a6c61546e1887147244ddd8e1be1451f794812cadb27f98905b64d',
  },
  height300: {
    relativePath: 'height300.raw',
    logicalPath: 'VMDK:/game/newworld/zoned/height300.raw',
    bytes: 821_762,
    sha256:
      'd70d7de1e3857c7b35967a7c571950f588118b03de095c344f3719782a60a3b4',
  },
  autorun46007: {
    relativePath: 'autorun.46007',
    logicalPath: 'VMDK:/game/newworld/zoned/autorun.46007',
    bytes: 1_387,
    sha256:
      'f661433f28c21a5321e8ca5d3395c2bd3248b20a530537f5a80485fdc6946b9d',
  },
  decompile57b2f0: {
    relativePath:
      'client-zone-special/gayax.bin__0057b2f0__FUN_0057b2f0.c',
    logicalPath: 'ghidra-export/FUN_0057B2F0.c',
    bytes: 1_574,
    sha256:
      'd9bfa2f44d103e9d3b6f87eb1b85d8e6fb105df51471aacee7f49ca33197c70c',
  },
  decompile5811f0: {
    relativePath:
      'client-terrain-58/gayax.bin__005811f0__FUN_005811f0.c',
    logicalPath: 'ghidra-export/FUN_005811F0.c',
    bytes: 2_918,
    sha256:
      'e03b7cc72e81507372bd897ba923d9acd2cfab02e16e63fa6425b86f882dbf5c',
  },
  clientBinary: {
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  indoorTxt: {
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/indoor.txt',
    bytes: 320,
    sha256:
      '06212a6ea4641c0a864b2449e8950204146c7e94d3e4c2b9b543c1ccaf030903',
  },
  e122ZoneData: {
    logicalPath:
      'gayax-web/output/reverse-e122-zone-split-resolution/zone-data-contract.json',
    bytes: 79_156,
    sha256:
      '9d2ef8915583ec9f94b344d5b27b591f4f4e5b72a7c2e20c477bfe1096fde71e',
  },
  e162TerrainAuthority: {
    logicalPath:
      'gayax-web/output/reverse-e162-terrain-grounding-reconciliation/terrain-authority-matrix.json',
    bytes: 77_974,
    sha256:
      'ab56d59fe6b086334dd8ea91d0e0f672a45a9f164db24ea45eac235bb9eaf62d',
  },
  w074TerrainMapAuthority: {
    logicalPath:
      'gayax-web/output/reverse-rf-w074-terrain-map-authority/terrain-map-authority-matrix.json',
    bytes: 60_741,
    sha256:
      'eadfbcf817bbb4fcfef694e82a1274be45ee59c0ac14b0b18cd39f684635eaa9',
  },
});

const DECOMPILE_TOKENS = Object.freeze({
  decompile57b2f0: Object.freeze([
    'iVar7 = (param_3 + -1) * iVar1 + unaff_retaddr',
    'FUN_005914f0(iVar4,iVar7,iVar1)',
    'param_3 = param_3 + -1',
    'param_2 = param_2 + iVar4',
    'FUN_00566a70(param_2,iVar1)',
  ]),
  decompile5811f0: Object.freeze([
    'fVar5 = ((*param_2 - fVar7) * (float)local_18) / local_30',
    'fVar6 = ((param_2[1] - local_34) * (float)local_18) / local_2c',
    'uVar12 = iVar10 * iVar8 + iVar11',
    'local_8 = (uint)*(ushort *)(iVar4 + 2 + (local_38 + uVar12) * 2)',
    'uVar3 = *(ushort *)(iVar4 + (local_38 + uVar12) * 2)',
    '(float10)_DAT_0066e990',
  ]),
});

function fail(message) {
  throw new Error(`[RF-W079 fail-closed] ${message}`);
}

function parsePinnedPath(root, spec) {
  if (root && spec.relativePath) {
    return path.join(root, spec.relativePath);
  }
  if (spec.logicalPath?.startsWith('gayax-web/')) {
    return path.join(repoRoot, spec.logicalPath);
  }
  return path.join(repoRoot, spec.logicalPath);
}

function readPinnedFile(filePath, key, spec) {
  if (!fs.existsSync(filePath)) {
    fail(`${key} 缺失：${filePath}`);
  }
  const buffer = fs.readFileSync(filePath);
  const actualSha256 = sha256(buffer);
  if (buffer.length !== spec.bytes || actualSha256 !== spec.sha256) {
    fail(
      `${key} 指纹不匹配：${buffer.length} B / ${actualSha256}；期望 ${spec.bytes} B / ${spec.sha256}`,
    );
  }
  return {
    key,
    role: key,
    logicalPath: spec.logicalPath,
    bytes: spec.bytes,
    sha256: actualSha256,
    filePath,
    buffer,
  };
}

function assertDecompileTokens(record, tokens) {
  const text = record.buffer.toString('utf8');
  for (const token of tokens) {
    if (!text.includes(token)) {
      fail(`${record.key} 反编译缺少锚点：${token}`);
    }
  }
}

export function parseIndoorText(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('indoor.txt 输入必须是 Buffer');
  }
  const lines = buffer.toString('latin1').replace(/\r/g, '').trim().split('\n');
  const rows = lines.filter(Boolean).map((line, index) => {
    const values = line.trim().split(/\s+/).map(Number);
    if (values.length !== 6 || !values.every(Number.isInteger)) {
      fail(`indoor.txt 第 ${index + 1} 行格式无效`);
    }
    const [zoneId, minX, minY, maxX, maxY, gridSize] = values;
    return {
      zoneId: String(zoneId),
      minX,
      minY,
      maxX,
      maxY,
      gridSize,
    };
  });
  const zone220 = rows.find((row) => row.zoneId === '220');
  const zone320 = rows.find((row) => row.zoneId === '320');
  if (
    !zone220
    || !zone320
    || zone220.gridSize !== RF_W079_GRID
    || zone320.gridSize !== RF_W079_GRID
    || zone220.minX !== -4_000
    || zone220.minY !== 5_500
    || zone220.maxX !== 1_000
    || zone220.maxY !== 10_500
    || zone320.minX !== 25_000
    || zone320.minY !== 25_000
    || zone320.maxX !== 30_000
    || zone320.maxY !== 30_000
  ) {
    fail('indoor.txt 的 220/320 矩形或网格漂移');
  }
  return rows;
}

export function parseAutorunZone7(buffer) {
  const text = buffer.toString('utf8');
  const flagsMatch = text.match(/FLAGS="-z\s+(\d+)"/u);
  const commandMatch = text.match(/\.\/zoned(\d+)\s+\$FLAGS/u);
  if (!flagsMatch || !commandMatch) {
    fail('autorun.46007 缺少 zoned7 / -z 7 启动锚点');
  }
  const flagsZoneId = Number(flagsMatch[1]);
  const commandZoneId = Number(commandMatch[1]);
  if (flagsZoneId !== 7 || commandZoneId !== 7) {
    fail(`autorun.46007 Zone 身份不符：${flagsZoneId}/${commandZoneId}`);
  }
  return {
    file: 'autorun.46007',
    zoneId: 7,
    flagsLine: flagsMatch[0],
    command: './zoned7 $FLAGS $PORT -l syslog.46007 2>&1',
  };
}

export function parseRfW079Args(argv, env = process.env) {
  const options = {
    write: false,
    verify: false,
    json: false,
    help: false,
    clientRawDirectory: defaultRawDirectory,
    serverZoned: defaultServerZoned,
    decompileRoot: defaultDecompileRoot,
    clientBinary: defaultClientBinary,
    indoorFile: defaultIndoorFile,
    e122File: defaultE122File,
    e162File: defaultE162File,
    w074File: defaultW074File,
    outputDirectory: defaultOutputDirectory,
  };
  const duplicateSensitive = new Set([
    '--client-raw-dir',
    '--server-zoned',
    '--decompile-root',
    '--client-binary',
    '--indoor-file',
    '--e122',
    '--e162',
    '--w074',
    '--output-dir',
  ]);
  const seen = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--write') options.write = true;
    else if (argument === '--verify') options.verify = true;
    else if (argument === '--json') options.json = true;
    else if (argument === '--help' || argument === '-h') options.help = true;
    else if (duplicateSensitive.has(argument)) {
      if (seen.has(argument)) fail(`重复参数：${argument}`);
      seen.add(argument);
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) fail(`${argument} 缺少路径`);
      const resolved = path.resolve(value);
      index += 1;
      if (argument === '--client-raw-dir') options.clientRawDirectory = resolved;
      else if (argument === '--server-zoned') options.serverZoned = resolved;
      else if (argument === '--decompile-root') options.decompileRoot = resolved;
      else if (argument === '--client-binary') options.clientBinary = resolved;
      else if (argument === '--indoor-file') options.indoorFile = resolved;
      else if (argument === '--e122') options.e122File = resolved;
      else if (argument === '--e162') options.e162File = resolved;
      else if (argument === '--w074') options.w074File = resolved;
      else if (argument === '--output-dir') options.outputDirectory = resolved;
    } else {
      fail(`未知参数：${argument}`);
    }
  }
  if (options.write && options.verify) {
    fail('--write 与 --verify 不能同时使用');
  }
  if (options.help && (options.write || options.verify || options.json || seen.size > 0)) {
    fail('--help 不能与其他参数组合');
  }
  if (options.write && options.json) {
    fail('--write 与 --json 不能同时使用');
  }
  return options;
}

function readHeightCandidates(options) {
  if (!fs.existsSync(options.serverZoned)) {
    fail(`服务端 zoned 目录缺失：${options.serverZoned}`);
  }
  const entries = fs.readdirSync(options.serverZoned, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^height\d{3}\.raw$/u.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  const candidates = [];
  let nonGridCount = 0;
  for (const fileName of entries) {
    const filePath = path.join(options.serverZoned, fileName);
    const buffer = fs.readFileSync(filePath);
    if (buffer.length !== RF_W079_GRID * RF_W079_GRID * 2) {
      nonGridCount += 1;
      continue;
    }
    candidates.push({
      fileName,
      bytes: buffer.length,
      sha256: sha256(buffer),
      values: decodeRawGrid(buffer),
    });
  }
  if (candidates.length !== 46 || nonGridCount !== 7) {
    fail(
      `height 文件盘点漂移：grid641=${candidates.length} nonGrid=${nonGridCount}`,
    );
  }
  return {
    candidates,
    totalHeightFileCount: entries.length,
    grid641HeightFileCount: candidates.length,
    nonGridHeightFileCount: nonGridCount,
  };
}

export function collectRfW079Evidence(options) {
  const pins = {};
  pins.clientRaw220 = readPinnedFile(
    parsePinnedPath(options.clientRawDirectory, RF_W079_PINNED_INPUTS.clientRaw220),
    'clientRaw220',
    RF_W079_PINNED_INPUTS.clientRaw220,
  );
  pins.clientRaw320 = readPinnedFile(
    parsePinnedPath(options.clientRawDirectory, RF_W079_PINNED_INPUTS.clientRaw320),
    'clientRaw320',
    RF_W079_PINNED_INPUTS.clientRaw320,
  );
  for (const key of [
    'height220',
    'height320',
    'height007',
    'height200',
    'height205',
    'height300',
    'autorun46007',
  ]) {
    pins[key] = readPinnedFile(
      parsePinnedPath(options.serverZoned, RF_W079_PINNED_INPUTS[key]),
      key,
      RF_W079_PINNED_INPUTS[key],
    );
  }
  pins.decompile57b2f0 = readPinnedFile(
    parsePinnedPath(options.decompileRoot, RF_W079_PINNED_INPUTS.decompile57b2f0),
    'decompile57b2f0',
    RF_W079_PINNED_INPUTS.decompile57b2f0,
  );
  pins.decompile5811f0 = readPinnedFile(
    parsePinnedPath(options.decompileRoot, RF_W079_PINNED_INPUTS.decompile5811f0),
    'decompile5811f0',
    RF_W079_PINNED_INPUTS.decompile5811f0,
  );
  assertDecompileTokens(
    pins.decompile57b2f0,
    DECOMPILE_TOKENS.decompile57b2f0,
  );
  assertDecompileTokens(
    pins.decompile5811f0,
    DECOMPILE_TOKENS.decompile5811f0,
  );
  pins.clientBinary = readPinnedFile(
    options.clientBinary,
    'clientBinary',
    RF_W079_PINNED_INPUTS.clientBinary,
  );
  pins.indoorTxt = readPinnedFile(
    options.indoorFile,
    'indoorTxt',
    RF_W079_PINNED_INPUTS.indoorTxt,
  );
  pins.e122ZoneData = readPinnedFile(
    options.e122File,
    'e122ZoneData',
    RF_W079_PINNED_INPUTS.e122ZoneData,
  );
  pins.e162TerrainAuthority = readPinnedFile(
    options.e162File,
    'e162TerrainAuthority',
    RF_W079_PINNED_INPUTS.e162TerrainAuthority,
  );
  pins.w074TerrainMapAuthority = readPinnedFile(
    options.w074File,
    'w074TerrainMapAuthority',
    RF_W079_PINNED_INPUTS.w074TerrainMapAuthority,
  );

  const e122 = JSON.parse(pins.e122ZoneData.buffer.toString('utf8'));
  const targetZoneIds = new Set(['7', '200', '205', '220', '300', '320']);
  const e122ZoneRows = (e122.rows ?? []).filter((row) =>
    targetZoneIds.has(String(row.ZoneID)),
  );
  if (e122ZoneRows.length !== targetZoneIds.size) {
    fail(`E122 ZoneData 目标行缺失：${e122ZoneRows.length}/${targetZoneIds.size}`);
  }
  const e162 = JSON.parse(
    pins.e162TerrainAuthority.buffer.toString('utf8'),
  );
  const w074 = JSON.parse(pins.w074TerrainMapAuthority.buffer.toString('utf8'));
  if (
    e162.schema !== 'gayax.e162.terrain-authority-matrix.v1'
    || e162.status !== 'static-reconciliation-closed-runtime-open'
    || w074.schema !== 'gayax-rf-w074-terrain-map-authority-matrix-v1'
    || w074.status !== 'BLOCKED'
    || w074.productMutationAuthorized !== false
    || w074.terrainAvailable !== false
  ) {
    fail('E162/W074 冻结基线身份或 fail-closed 状态漂移');
  }
  const eig = new Map((e162.recoveryRows ?? []).map((row) => [String(row.zoneId), row]));
  const e162Baseline = {
    schema: e162.schema,
    status: e162.status,
    recoveryRows: ['220', '320'].map((zoneId) => {
      const row = eig.get(zoneId);
      if (!row) fail(`E162 缺少 Zone ${zoneId}`);
      return {
        zoneId,
        recoveryClass: row.recoveryClass,
        vmdkHeightPresent: row.vmdkHeightPresent,
        vmdkTinfoPresent: row.vmdkTinfoPresent,
        existingTinfoFile: row.existingTinfoFile,
        terrainAvailable: row.terrainAvailable,
        mutationAllowed: row.mutationAllowed,
      };
    }),
  };
  const w074Baseline = {
    schema: w074.schema,
    status: w074.status,
    productMutationAuthorized: w074.productMutationAuthorized,
    terrainAvailable: w074.terrainAvailable,
    zones: w074.zones
      .filter((zone) => ['220', '320'].includes(zone.zoneId))
      .map((zone) => ({
        zoneId: zone.zoneId,
        status: zone.status,
        authorityClosed: zone.authorityClosed,
        terrainAvailable: zone.terrainAvailable,
        mapClassification: zone.map?.classification ?? null,
      })),
  };

  const heightInventory = readHeightCandidates(options);
  const indoorRows = parseIndoorText(pins.indoorTxt.buffer);
  const autorunZone7 = parseAutorunZone7(pins.autorun46007.buffer);
  const pinList = Object.values(pins).map((pin) => ({
    key: pin.key,
    role: pin.role,
    logicalPath: pin.logicalPath,
    bytes: pin.bytes,
    sha256: pin.sha256,
  }));
  const originalLocators = {
    clientBinary: {
      logicalPath: pins.clientBinary.logicalPath,
      bytes: pins.clientBinary.bytes,
      sha256: pins.clientBinary.sha256,
    },
    functions: [
      {
        id: 'FUN_0057B2F0',
        role: 'client raw row-loader with reversed stored-row order',
        logicalPath: pins.decompile57b2f0.logicalPath,
        bytes: pins.decompile57b2f0.bytes,
        sha256: pins.decompile57b2f0.sha256,
      },
      {
        id: 'FUN_005811F0',
        role: 'client x-major bilinear terrain sampler',
        logicalPath: pins.decompile5811f0.logicalPath,
        bytes: pins.decompile5811f0.bytes,
        sha256: pins.decompile5811f0.sha256,
      },
    ],
    indoorText: {
      logicalPath: pins.indoorTxt.logicalPath,
      bytes: pins.indoorTxt.bytes,
      sha256: pins.indoorTxt.sha256,
    },
  };

  return {
    clientRaw220: decodeRawGrid(pins.clientRaw220.buffer),
    clientRaw320: decodeRawGrid(pins.clientRaw320.buffer),
    serverHeight220: decodeRawGrid(pins.height220.buffer),
    serverHeight320: decodeRawGrid(pins.height320.buffer),
    serverHeight300: decodeRawGrid(pins.height300.buffer),
    serverHeight205: decodeRawGrid(pins.height205.buffer),
    serverHeight200: decodeRawGrid(pins.height200.buffer),
    serverHeight007: decodeRawGrid(pins.height007.buffer),
    heightCandidates: heightInventory.candidates,
    heightInventory: {
      totalHeightFileCount: heightInventory.totalHeightFileCount,
      grid641HeightFileCount: heightInventory.grid641HeightFileCount,
      nonGridHeightFileCount: heightInventory.nonGridHeightFileCount,
    },
    inputPins: pinList,
    indoorRows,
    e122ZoneRows,
    autorunZone7,
    w074Baseline,
    e162Baseline,
    originalLocators,
  };
}

export function generateRfW079Bundle(options) {
  const evidence = collectRfW079Evidence(options);
  const audit = analyzeRawTerrainAudit(evidence);
  validateRawTerrainAudit(audit);
  const auditBytes = Buffer.from(stableJson(audit), 'utf8');
  const reportText = renderRawTerrainAuditReport(audit);
  const reportBytes = Buffer.from(reportText, 'utf8');
  const manifest = createRawTerrainAuditManifest(audit, {
    auditBytes,
    reportBytes,
  });
  const manifestBytes = Buffer.from(stableJson(manifest), 'utf8');
  validateRawTerrainAuditManifest(manifest, {
    'audit.json': auditBytes,
    'report.md': reportBytes,
  });
  return {
    evidence,
    audit,
    reportText,
    manifest,
    files: {
      'audit.json': auditBytes,
      'report.md': reportBytes,
      'manifest.json': manifestBytes,
    },
  };
}

function readBackBundle(outputDirectory, expectedFiles) {
  if (!fs.existsSync(outputDirectory) || !fs.statSync(outputDirectory).isDirectory()) {
    fail(`输出目录缺失：${outputDirectory}`);
  }
  const actualNames = fs.readdirSync(outputDirectory).sort();
  const expectedNames = [...RF_W079_OUTPUT_NAMES].sort();
  if (
    actualNames.length !== expectedNames.length
    || actualNames.some((name, index) => name !== expectedNames[index])
  ) {
    fail(
      `输出目录 exact-set 不符：actual=${actualNames.join(',')} expected=${expectedNames.join(',')}`,
    );
  }
  const files = {};
  for (const name of expectedNames) {
    const bytes = fs.readFileSync(path.join(outputDirectory, name));
    const expected = expectedFiles[name];
    if (!Buffer.isBuffer(expected) || !bytes.equals(expected)) {
      fail(`输出内容与确定性重建不一致：${name}`);
    }
    files[name] = bytes;
  }
  let audit;
  let manifest;
  try {
    audit = JSON.parse(files['audit.json'].toString('utf8'));
    manifest = JSON.parse(files['manifest.json'].toString('utf8'));
  } catch (error) {
    fail(`输出 JSON 无法解析：${error.message}`);
  }
  if (audit.schema !== RF_W079_SCHEMA) fail('audit.json schema 不匹配');
  if (manifest.schema !== RF_W079_MANIFEST_SCHEMA) fail('manifest.json schema 不匹配');
  validateRawTerrainAudit(audit);
  validateRawTerrainAuditManifest(manifest, files);
  return { audit, manifest, files };
}

export function writeRfW079Bundle(options) {
  const bundle = generateRfW079Bundle(options);
  fs.mkdirSync(options.outputDirectory, { recursive: true });
  for (const name of RF_W079_OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(options.outputDirectory, name),
      bundle.files[name],
    );
  }
  const readback = readBackBundle(options.outputDirectory, bundle.files);
  return {
    mode: 'write',
    ...bundle,
    readback,
  };
}

export function verifyRfW079Bundle(options) {
  const bundle = generateRfW079Bundle(options);
  const readback = readBackBundle(options.outputDirectory, bundle.files);
  return {
    mode: 'verify',
    ...bundle,
    readback,
  };
}

function summaryFromAudit(audit, mode, outputDirectory = null) {
  return {
    mode,
    status: audit.status,
    statusReason: audit.statusReason,
    staticOnly: audit.staticOnly,
    terrainAvailable: audit.terrainAvailable,
    promotionAllowed: audit.promotionAllowed,
    uniqueTransformProven: audit.uniqueTransformProven,
    files: [...RF_W079_OUTPUT_NAMES],
    outputDirectory,
    d4Best220:
      audit.conclusion.canonicalD4TransformMatches.zone220,
    d4Best320:
      audit.conclusion.canonicalD4TransformMatches.zone320,
    height220Best:
      audit.heightCandidateScan.clientRaw220.highestCorrelation.fileName,
    height220Correlation:
      audit.heightCandidateScan.clientRaw220.highestCorrelation.correlation,
    height320Best:
      audit.heightCandidateScan.clientRaw320.highestCorrelation.fileName,
    height320Correlation:
      audit.heightCandidateScan.clientRaw320.highestCorrelation.correlation,
  };
}

function printSummary(result, jsonMode = false) {
  const summary = summaryFromAudit(
    result.audit,
    result.mode,
    result.options?.outputDirectory ?? null,
  );
  if (jsonMode) {
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
    return;
  }
  const lines = [
    '[rf-w079] raw-terrain-coordinate-audit',
    `mode=${summary.mode}`,
    `status=${summary.status}`,
    `reason=${summary.statusReason}`,
    `terrainAvailable=${summary.terrainAvailable}`,
    `promotionAllowed=${summary.promotionAllowed}`,
    `uniqueTransformProven=${summary.uniqueTransformProven}`,
    `d4.zone220=${summary.d4Best220.bestTransform} exact=${summary.d4Best220.exact}/${summary.d4Best220.intersectionNonZero} within2=${summary.d4Best220.within2}`,
    `d4.zone320=${summary.d4Best320.bestTransform} exact=${summary.d4Best320.exact}/${summary.d4Best320.intersectionNonZero} within2=${summary.d4Best320.within2}`,
    `scan.v220=${summary.height220Best} corr=${summary.height220Correlation}`,
    `scan.v320=${summary.height320Best} corr=${summary.height320Correlation}`,
    `files=${summary.files.join(',')}`,
    summary.outputDirectory ? `outputDir=${summary.outputDirectory}` : null,
  ].filter(Boolean);
  process.stdout.write(`${lines.join('\n')}\n`);
}

function helpText() {
  return [
    'RF-W079 raw terrain coordinate audit',
    '',
    'Usage:',
    '  node gayax-web/scripts/verify-rf-w079-raw-terrain-coordinate-audit.mjs',
    '  node gayax-web/scripts/verify-rf-w079-raw-terrain-coordinate-audit.mjs --write',
    '  node gayax-web/scripts/verify-rf-w079-raw-terrain-coordinate-audit.mjs --verify',
    '  node gayax-web/scripts/verify-rf-w079-raw-terrain-coordinate-audit.mjs --json',
    '',
    'Modes:',
    '  no mode      Recompute and validate the audit without writing files',
    '  --write      Write audit.json, report.md and manifest.json, then read back',
    '  --verify     Recompute deterministically and reject tamper or extra files',
    '',
    'Options:',
    '  --client-raw-dir <dir>  Override archived v220/v320 raw directory',
    '  --server-zoned <dir>    Override extracted server zoned directory',
    '  --decompile-root <dir>  Override Ghidra decompile export root',
    '  --client-binary <path>  Override original client gayax.bin',
    '  --indoor-file <path>    Override indoor.txt',
    '  --e122 <path>           Override E122 zone-data-contract.json',
    '  --e162 <path>           Override E162 terrain-authority-matrix.json',
    '  --w074 <path>           Override RF-W074 matrix JSON',
    '  --output-dir <dir>      Override output bundle directory',
    '  --json                  Print machine-readable summary',
    '  --help                  Show this help',
    '',
  ].join('\n');
}

export function runRfW079Cli(argv) {
  const options = parseRfW079Args(argv);
  if (options.help) {
    process.stdout.write(helpText());
    return { exitCode: 0, mode: 'help' };
  }
  let result;
  if (options.write) {
    result = writeRfW079Bundle(options);
  } else if (options.verify) {
    result = verifyRfW079Bundle(options);
  } else {
    const bundle = generateRfW079Bundle(options);
    result = {
      ...bundle,
      mode: 'audit',
    };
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
    const result = runRfW079Cli(process.argv.slice(2));
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(
      `[rf-w079] ERROR: ${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 2;
  }
}
