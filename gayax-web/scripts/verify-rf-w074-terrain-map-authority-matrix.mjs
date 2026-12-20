#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  parseClientTob,
  summarizeTobTypeCounts,
} from '../src/client-map-format.js';
import { parseClientDetailInfo } from '../src/client-detail-format.js';
import {
  RF_W074_DATE,
  RF_W074_GENERATED_AT,
  RF_W074_ISSUE,
  RF_W074_OUTPUT_NAMES,
  RF_W074_STATUS,
  RF_W074_WORK_ITEM,
  createRfW074Manifest,
  createTerrainMapAuthorityMatrix,
  parseIndoorText,
  parseZonesText,
  renderRfW074Report,
  sha256,
  stableJson,
  validateRfW074Manifest,
  validateTerrainMapAuthorityMatrix,
} from '../src/rf-w074-terrain-map-authority-matrix.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-rf-w074-terrain-map-authority',
);
const defaultClientRoot = path.join(
  repoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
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
const defaultDecompileFile = path.join(
  os.tmpdir(),
  'gayax-re',
  'decompiled',
  'client-zone-entry',
  'gayax.bin__0057a0e0__FUN_0057a0e0.c',
);

export const RF_W074_CLIENT_PACKAGE_PINS = Object.freeze([
  {
    key: 'etc',
    relativePath: 'Resource/Zone/etc.grs',
    bytes: 93_685_772,
    sha256: '48973be62323521fa30783deb1dfabf4dc3ae76f244e02fade05c3a03727589c',
    entryCount: 66,
  },
  {
    key: 'etcDds',
    relativePath: 'Resource/Zone/etc_dds.grs',
    bytes: 11_148_360,
    sha256: 'b0a93b6e7e17597b2df485c6eb412d141da67e832ecfe8ec99a1345087536578',
    entryCount: 229,
  },
  {
    key: 'etcPng',
    relativePath: 'Resource/Zone/etc_png.grs',
    bytes: 7_032_078,
    sha256: 'de6b943f6e2c86badc251f33adb883ecddec4228d68866d69301ba29f107639a',
    entryCount: 220,
  },
  {
    key: 'info',
    relativePath: 'Resource/Zone/info.grs',
    bytes: 464_083,
    sha256: 'aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23',
    entryCount: 39,
  },
  {
    key: 'mapPng',
    relativePath: 'Resource/Zone/map_png.grs',
    bytes: 51_799_414,
    sha256: 'c6ccd66b9a96e60d8b887404c92a1d95812c6297628d4b02df1b325a7efbfbc1',
    entryCount: 30,
  },
  {
    key: 'mapDds',
    relativePath: 'Resource/Zone/map_dds.grs',
    bytes: 140_533_142,
    sha256: '852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2',
    entryCount: 125,
  },
  {
    key: 'detailmap',
    relativePath: 'Resource/Zone/detailmap_dds.grs',
    bytes: 46_884_014,
    sha256: '204aecf0711c1d7bea53b2750fe5f9032a7f497f5ae8de6e3970dd7201b72e2d',
    entryCount: 268,
  },
  {
    key: 'detailinfo',
    relativePath: 'Resource/Zone/detailinfo_dds.grs',
    bytes: 64_166,
    sha256: 'b17c76d7f6300da0ea7617288846c80ac60f9480277b2a5d23575297642f6647',
    entryCount: 30,
  },
  {
    key: 'detail',
    relativePath: 'Resource/Zone/detail.grs',
    bytes: 185_075,
    sha256: '46e242657160949230427b4d218d814ff73bc7ad7f145704ff63904fd256db9e',
    entryCount: 3,
  },
  {
    key: 'lang936',
    relativePath: 'Resource/Lang/936.grs',
    bytes: 54_464,
    sha256: '3e8e8704f2ec54960fede111076cb69c242f6c3f863fe268e2863f46f178d81a',
    entryCount: null,
  },
]);

export const RF_W074_FROZEN_INPUT_PINS = Object.freeze([
  {
    key: 'clientBinary',
    role: 'original-client-pe32-binary',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  {
    key: 'zonesText',
    role: 'gbk-client-zone-selector-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  {
    key: 'indoorText',
    role: 'client-indoor-heightmap-rectangles',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/indoor.txt',
    bytes: 320,
    sha256: '06212a6ea4641c0a864b2449e8950204146c7e94d3e4c2b9b543c1ccaf030903',
  },
  {
    key: 'e162TerrainAuthority',
    role: 'frozen-e162-terrain-authority-matrix',
    logicalPath:
      'gayax-web/output/reverse-e162-terrain-grounding-reconciliation/terrain-authority-matrix.json',
    bytes: 77_974,
    sha256: 'ab56d59fe6b086334dd8ea91d0e0f672a45a9f164db24ea45eac235bb9eaf62d',
  },
  {
    key: 'specialZonesReport',
    role: 'frozen-grs-special-zone-resource-and-cross-path-report',
    logicalPath: 'gayax-web/output/reverse-map-grs-authority/special-zones-report.json',
    bytes: 255_397,
    sha256: '6ed654516b1f247e0d0db25f8f606ed1232310082bf4531f258035b5fe67921a',
  },
  {
    key: 'w071Report',
    role: 'frozen-rf-w071-active-zone-map-alignment-baseline',
    logicalPath: 'gayax-web/output/forward-rf-w071-active-zone-map-alignment/report.json',
    bytes: 617_110,
    sha256: 'd24686678ffc62e4cc95c5f2fd018a3e00e0f68a7b52e96d840559ebc6d81ed2',
  },
  {
    key: 'etcZonesArchive',
    role: 'frozen-client-etc-zone-resource-archive',
    logicalPath: 'gayax-web/imports/gayax-etc-zones.json',
    bytes: 737_790,
    sha256: '37dad360ca606391d9ef2f116ab91f0ead2ea9b032b608a2d232f9c004410177',
  },
  {
    key: 'serverTerrainMetadata',
    role: 'frozen-web-server-terrain-registry',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    bytes: 231_287,
    sha256: '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  },
  {
    key: 'clientTerrainMetadata',
    role: 'frozen-web-client-terrain-registry',
    logicalPath: 'gayax-web/imports/gayax-client-terrain.json',
    bytes: 171_146,
    sha256: 'a8054d0d89234fdc5da41b5098a723f7491fd8b6cf887e805aa638f45d66f086',
  },
]);

const DECOMPILE_PIN = Object.freeze({
  key: 'fun0057a0e0Decompile',
  role: 'live-ghidra-decompile-client-zone-entry',
  logicalPath: 'ghidra-export/FUN_0057A0E0.c',
  bytes: 18_213,
  sha256: 'ff64da752fad4db5f1f69b15a7866fade21b06342c2abc5b51335b9263bc18d7',
  tokens: Object.freeze([
    'FUN_00587060(param_2)',
    'FUN_00587080(param_2)',
    'operator_new(iVar9 * iVar9 * 2)',
    'FUN_0057b2f0(',
    'sprintf(local_104,s_v_d_raw_00808670,param_2)',
    's_Data_zone_z222_nif_00808634',
    's_Data_zone_z_03d_nif_00808620',
  ]),
});

const SERVER_EXPECTED = Object.freeze({
  height220: {
    logicalPath: 'VMDK:/game/newworld/zoned/height220.raw',
    bytes: 821_762,
    sha256: '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627',
  },
  height320: {
    logicalPath: 'VMDK:/game/newworld/zoned/height320.raw',
    bytes: 821_762,
    sha256: '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1',
  },
});

const EXPECTED_E162_RECOVERY = Object.freeze({
  120: 'height-and-tinfo-non-derivable',
  220: 'height-recoverable-tinfo-non-derivable',
  320: 'height-recoverable-tinfo-non-derivable',
  520: 'height-and-tinfo-non-derivable',
});

function fail(message) {
  throw new Error(`[RF-W074 fail-closed] ${message}`);
}

function readPinnedFile(filePath, spec) {
  if (!fs.existsSync(filePath)) {
    fail(`${spec.key} 缺失：${filePath}`);
  }
  const buffer = fs.readFileSync(filePath);
  const actualSha256 = sha256(buffer);
  if (buffer.length !== spec.bytes || actualSha256 !== spec.sha256) {
    fail(
      `${spec.key} 指纹不匹配：${buffer.length} B / ${actualSha256}`,
    );
  }
  return {
    buffer,
    pin: {
      key: spec.key,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      sha256: actualSha256,
    },
  };
}

function readPinnedPath(root, spec) {
  return readPinnedFile(path.join(root, spec.logicalPath), spec);
}

function loadGrsPackage(clientRoot, spec) {
  const filePath = path.join(clientRoot, spec.relativePath);
  const { buffer, index } = readGrsFile(filePath);
  const actualSha256 = sha256(buffer);
  if (
    buffer.length !== spec.bytes
    || actualSha256 !== spec.sha256
    || (spec.entryCount !== null && index.entries.length !== spec.entryCount)
  ) {
    fail(
      `客户端 GRS 指纹不匹配：${spec.relativePath}，${buffer.length} B，${index.entries.length} 条，${actualSha256}`,
    );
  }
  const entriesByLowerName = new Map(
    index.entries.map((entry) => [entry.name.toLowerCase(), entry]),
  );
  return {
    key: spec.key,
    relativePath: spec.relativePath,
    logicalPath: `Gayax辉煌客户端/Gayax辉煌客户端/${spec.relativePath}`,
    root: index.root,
    bytes: buffer.length,
    sha256: actualSha256,
    entryCount: index.entries.length,
    buffer,
    index,
    entriesByLowerName,
    keyStream: createKeyStream(),
  };
}

function decodePackageEntry(pkg, entry) {
  return decodeGrsResource(pkg.buffer, pkg.index, entry, pkg.keyStream);
}

function entryIdentity(pkg, entryName) {
  const entry = pkg.entriesByLowerName.get(entryName.toLowerCase()) ?? null;
  if (!entry) {
    return {
      entryName,
      present: false,
      bytes: null,
      storedBytes: null,
      sha256: null,
    };
  }
  const data = decodePackageEntry(pkg, entry);
  return {
    entryName: entry.name,
    present: true,
    bytes: data.length,
    storedBytes: entry.storedSize,
    sha256: sha256(data),
    data,
  };
}

function summarizeUint16Buffer(buffer, grid = 641) {
  const sampleCount = grid * grid;
  if (buffer.length !== sampleCount * 2) {
    fail(`uint16 raw 长度不符：${buffer.length} != ${sampleCount * 2}`);
  }
  const distinct = new Set();
  let minRaw = 0xffff;
  let maxRaw = 0;
  let sum = 0;
  let zeroCells = 0;
  let nonZeroCells = 0;
  for (let offset = 0; offset < buffer.length; offset += 2) {
    const value = buffer.readUInt16LE(offset);
    distinct.add(value);
    if (value < minRaw) minRaw = value;
    if (value > maxRaw) maxRaw = value;
    sum += value;
    if (value === 0) zeroCells += 1;
    else nonZeroCells += 1;
  }
  return {
    grid,
    cells: sampleCount,
    minRaw,
    maxRaw,
    sum,
    zeroCells,
    nonZeroCells,
    distinctValues: distinct.size,
  };
}

function readJsonPinned(root, spec) {
  const { buffer, pin } = readPinnedPath(root, spec);
  return {
    value: JSON.parse(buffer.toString('utf8')),
    pin,
  };
}

function assertExpectedCoreReports(e162, special, w071) {
  const zoneIds = Object.keys(EXPECTED_E162_RECOVERY);
  for (const zoneId of zoneIds) {
    const e162Row = e162.recoveryRows.find((row) => row.zoneId === zoneId);
    if (!e162Row) fail(`E162 缺少 Zone ${zoneId}`);
    if (
      e162Row.recoveryClass !== EXPECTED_E162_RECOVERY[zoneId]
      || e162Row.terrainAvailable !== false
      || e162Row.mutationAllowed !== false
    ) {
      fail(`E162 Zone ${zoneId} fail-closed 记录与冻结结论不符`);
    }
    const w071Row = w071.zones.find((row) => String(row.zoneId) === zoneId);
    if (!w071Row) fail(`W071 缺少 Zone ${zoneId}`);
    if (
      w071Row.status !== RF_W074_STATUS
      || w071Row.terrain?.available !== false
      || w071Row.terrain?.recoveryClass !== EXPECTED_E162_RECOVERY[zoneId]
      || w071Row.map?.w050?.activationState !== 'no-base-map'
      || w071Row.map?.w050?.mapSourceStatus !== 'terrain-fallback'
    ) {
      fail(`W071 Zone ${zoneId} 静态基线漂移`);
    }
  }
  const height220 = e162.rawVmdkInventory?.height220?.file;
  const height320 = e162.rawVmdkInventory?.height320?.file;
  if (
    height220?.sha256 !== SERVER_EXPECTED.height220.sha256
    || height320?.sha256 !== SERVER_EXPECTED.height320.sha256
    || e162.recoveryRows.find((row) => row.zoneId === '120')?.vmdkHeightPresent !== false
    || e162.recoveryRows.find((row) => row.zoneId === '520')?.vmdkHeightPresent !== false
    || e162.rawVmdkInventory?.activeInteriorMembership?.tinfoPresentIds?.some(
      (id) => zoneIds.includes(String(id)),
    )
  ) {
    fail('E162 VMDK 地形存在性与冻结矩阵不符');
  }
  for (const zoneId of ['220', '320']) {
    const specialRow = special.zones.find((row) => String(row.zoneId) === zoneId);
    if (!specialRow || specialRow.heightComparison?.exactRatio !== 0) {
      fail(`特殊区报告 Zone ${zoneId} 跨源零匹配证据缺失`);
    }
  }
}

function parserCheckDecompile(filePath) {
  const { buffer, pin } = readPinnedFile(filePath, DECOMPILE_PIN);
  const text = buffer.toString('utf8');
  for (const token of DECOMPILE_PIN.tokens) {
    if (!text.includes(token)) {
      fail(`FUN_0057A0E0 反编译缺少分支锚点：${token}`);
    }
  }
  return pin;
}

export function parseRfW074Args(argv, env = process.env) {
  const options = {
    write: false,
    verify: false,
    clientRoot: defaultClientRoot,
    serverZoned: defaultServerZoned,
    decompileFile: defaultDecompileFile,
    outputDirectory: defaultOutputDirectory,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--write') options.write = true;
    else if (arg === '--verify') options.verify = true;
    else if (arg === '--client-root') options.clientRoot = path.resolve(argv[++index] ?? '');
    else if (arg === '--server-zoned') options.serverZoned = path.resolve(argv[++index] ?? '');
    else if (arg === '--decompile-file') options.decompileFile = path.resolve(argv[++index] ?? '');
    else if (arg === '--output-dir') options.outputDirectory = path.resolve(argv[++index] ?? '');
    else fail(`未知参数：${arg}`);
  }
  if (options.write && options.verify) {
    fail('--write 与 --verify 不能同时使用；请先写后单独回读');
  }
  if (!options.clientRoot || !options.serverZoned || !options.outputDirectory) {
    fail('路径参数为空');
  }
  return options;
}

export function collectRfW074Evidence(options) {
  const frozenBuffers = new Map();
  const inputPins = [];
  for (const spec of RF_W074_FROZEN_INPUT_PINS) {
    const { buffer, pin } = readPinnedPath(repoRoot, spec);
    frozenBuffers.set(spec.key, buffer);
    inputPins.push(pin);
  }
  const decompilePin = parserCheckDecompile(options.decompileFile);
  inputPins.push(decompilePin);

  const packages = new Map();
  const clientPackages = [];
  for (const spec of RF_W074_CLIENT_PACKAGE_PINS) {
    const pkg = loadGrsPackage(options.clientRoot, spec);
    packages.set(spec.key, pkg);
    clientPackages.push({
      key: pkg.key,
      relativePath: pkg.relativePath,
      logicalPath: pkg.logicalPath,
      root: pkg.root,
      bytes: pkg.bytes,
      sha256: pkg.sha256,
      entryCount: pkg.entryCount,
    });
    inputPins.push({
      key: `clientPackage:${pkg.key}`,
      role: `original-client-grs-package:${pkg.relativePath}`,
      logicalPath: pkg.logicalPath,
      bytes: pkg.bytes,
      sha256: pkg.sha256,
    });
  }

  const e162 = JSON.parse(frozenBuffers.get('e162TerrainAuthority').toString('utf8'));
  const special = JSON.parse(frozenBuffers.get('specialZonesReport').toString('utf8'));
  const w071 = JSON.parse(frozenBuffers.get('w071Report').toString('utf8'));
  const etcZones = JSON.parse(frozenBuffers.get('etcZonesArchive').toString('utf8'));
  const serverTerrainMetadata = JSON.parse(
    frozenBuffers.get('serverTerrainMetadata').toString('utf8'),
  );
  const clientTerrainMetadata = JSON.parse(
    frozenBuffers.get('clientTerrainMetadata').toString('utf8'),
  );
  assertExpectedCoreReports(e162, special, w071);

  const zonesText = parseZonesText(frozenBuffers.get('zonesText'));
  const indoorText = parseIndoorText(frozenBuffers.get('indoorText'));
  if (zonesText.records.length !== 49 || indoorText.records.length !== 10) {
    fail(`selector 原始表行数漂移：zones=${zonesText.records.length}, indoor=${indoorText.records.length}`);
  }

  if (!fs.existsSync(options.serverZoned) || !fs.statSync(options.serverZoned).isDirectory()) {
    fail(`服务端 VMDK 提取目录缺失：${options.serverZoned}`);
  }
  const serverEntries = fs.readdirSync(options.serverZoned);
  const terrainNames = serverEntries.filter((name) => /^(height|tinfo)\d+\.raw$/i.test(name));
  if (terrainNames.length !== 104) {
    fail(`服务端 zoned terrain 文件数不符：${terrainNames.length} != 104`);
  }
  for (const zoneId of ['120', '220', '320', '520']) {
    if (fs.existsSync(path.join(options.serverZoned, `tinfo${zoneId}.raw`))) {
      fail(`Zone ${zoneId} 出现此前缺失的 tinfo${zoneId}.raw，需要重新裁决而非沿用旧结论`);
    }
  }
  for (const zoneId of ['120', '520']) {
    if (fs.existsSync(path.join(options.serverZoned, `height${zoneId}.raw`))) {
      fail(`Zone ${zoneId} 出现此前缺失的 height${zoneId}.raw，需要重新裁决`);
    }
  }

  const detailInfoPackage = packages.get('detailinfo');
  const detailInfoEntryNames = [];
  const detailInfoReferences = Object.fromEntries(
    ['120', '220', '320', '520'].map((zoneId) => [zoneId, []]),
  );
  for (const entry of detailInfoPackage.index.entries
    .filter((item) => /^\/\d+\.txt$/i.test(item.name))
    .sort((left, right) => left.name.localeCompare(right.name))) {
    const zoneId = entry.name.slice(1, -4);
    detailInfoEntryNames.push(zoneId);
    const parsed = parseClientDetailInfo(
      decodePackageEntry(detailInfoPackage, entry),
      entry.name,
    );
    const used = new Set(parsed.rows.flatMap((row) => row.values));
    for (const targetId of Object.keys(detailInfoReferences)) {
      if (used.has(Number(targetId))) {
        detailInfoReferences[targetId].push(zoneId);
      }
    }
  }
  if (detailInfoEntryNames.length !== 30) {
    fail(`detailinfo 旧区条目数不符：${detailInfoEntryNames.length}`);
  }

  const etcPackage = packages.get('etc');
  const infoPackage = packages.get('info');
  const mapPngPackage = packages.get('mapPng');
  const mapDdsPackage = packages.get('mapDds');
  const detailMapPackage = packages.get('detailmap');

  const zoneEvidence = [];
  for (const zoneId of ['120', '220', '320', '520']) {
    const selectorRecord = zonesText.records.find((record) => record.id === zoneId);
    if (!selectorRecord) fail(`zones.txt 缺少 Zone ${zoneId}`);
    const indoor = indoorText.records.find((record) => record.zoneId === zoneId) ?? null;
    const archivedZone = etcZones.zones.find((zone) => String(zone.zoneId) === zoneId);
    if (!archivedZone) fail(`etc-zones 归档缺少 Zone ${zoneId}`);

    const rawEntry = entryIdentity(etcPackage, `/v${zoneId}.raw`);
    let rawIdentity = {
      present: rawEntry.present,
      entryName: rawEntry.entryName,
      bytes: rawEntry.bytes,
      sha256: rawEntry.sha256,
      stats: null,
      coordinateAlignment: rawEntry.present ? 'unverified' : 'not-applicable',
      authoritativeCollision: false,
      archivedPath: null,
      archiveSha256Matches: null,
    };
    if (rawEntry.present) {
      const archivedRaw = archivedZone.raw;
      if (
        !archivedRaw
        || archivedRaw.bytes !== rawEntry.bytes
        || archivedRaw.sha256 !== rawEntry.sha256
      ) {
        fail(`Zone ${zoneId} 客户端 raw 与 etc-zones 归档不一致`);
      }
      const archivedPath = path.join(projectRoot, archivedRaw.path);
      const archivedBytes = fs.readFileSync(archivedPath);
      if (sha256(archivedBytes) !== rawEntry.sha256) {
        fail(`Zone ${zoneId} 归档 raw 文件指纹漂移`);
      }
      rawIdentity = {
        ...rawIdentity,
        stats: summarizeUint16Buffer(rawEntry.data),
        archivedPath: `gayax-web/${archivedRaw.path}`,
        archiveSha256Matches: true,
      };
    } else if (archivedZone.raw !== null) {
      fail(`Zone ${zoneId} 归档中存在 raw，但原版 etc.grs 缺失`);
    }

    const sceneNif = entryIdentity(etcPackage, `/z${zoneId}.NIF`);
    const auxiliaryNif = entryIdentity(etcPackage, `/v${zoneId}.NIF`);
    const tob = entryIdentity(infoPackage, `/z${zoneId}.tob`);
    if (!sceneNif.present || !tob.present) {
      fail(`Zone ${zoneId} 缺少场景 NIF 或 TOB`);
    }
    const parsedTob = parseClientTob(tob.data);
    const typeCounts = summarizeTobTypeCounts(parsedTob.records);

    let serverHeight = {
      present: false,
      logicalPath: SERVER_EXPECTED[`height${zoneId}`]?.logicalPath
        ?? `VMDK:/game/newworld/zoned/height${zoneId}.raw`,
      bytes: null,
      sha256: null,
      stats: null,
    };
    if (['220', '320'].includes(zoneId)) {
      const expected = SERVER_EXPECTED[`height${zoneId}`];
      const heightPath = path.join(options.serverZoned, `height${zoneId}.raw`);
      if (!fs.existsSync(heightPath)) {
        fail(`服务端 live 提取缺少 height${zoneId}.raw`);
      }
      const heightBytes = fs.readFileSync(heightPath);
      const heightSha256 = sha256(heightBytes);
      if (
        heightBytes.length !== expected.bytes
        || heightSha256 !== expected.sha256
      ) {
        fail(`服务端 height${zoneId}.raw 指纹不匹配：${heightBytes.length} B / ${heightSha256}`);
      }
      serverHeight = {
        present: true,
        logicalPath: expected.logicalPath,
        bytes: expected.bytes,
        sha256: heightSha256,
        stats: summarizeUint16Buffer(heightBytes),
      };
      inputPins.push({
        key: `serverHeight${zoneId}`,
        role: `live-vmdk-extracted-server-height-${zoneId}`,
        logicalPath: expected.logicalPath,
        bytes: expected.bytes,
        sha256: heightSha256,
      });
    }
    const serverTinfo = {
      present: false,
      logicalPath: `VMDK:/game/newworld/zoned/tinfo${zoneId}.raw`,
      bytes: null,
      sha256: null,
      stats: null,
    };

    const pngEntryName = `/base${zoneId}.png`;
    const ddsEntryName = `/base${zoneId}.dds`;
    const detailDdsEntryName = `/${zoneId}.dds`;
    const pngRawEntry = mapPngPackage.entriesByLowerName.get(pngEntryName.toLowerCase()) ?? null;
    const ddsRawEntry = mapDdsPackage.entriesByLowerName.get(ddsEntryName.toLowerCase()) ?? null;
    const detailRawEntry =
      detailMapPackage.entriesByLowerName.get(detailDdsEntryName.toLowerCase()) ?? null;
    const ownDetailInfoEntry = detailInfoPackage.entriesByLowerName.get(
      `/${zoneId}.txt`,
    );
    if (ownDetailInfoEntry) {
      fail(`Zone ${zoneId} 意外出现独立 detailinfo 文件，需要重新裁决`);
    }

    const specialRow = special.zones.find((row) => String(row.zoneId) === zoneId);
    const w071Row = w071.zones.find((row) => String(row.zoneId) === zoneId);
    zoneEvidence.push({
      zoneId,
      selectorRecord,
      indoor,
      server: {
        height: serverHeight,
        tinfo: serverTinfo,
      },
      client: {
        raw: rawIdentity,
        sceneNif: {
          entryName: sceneNif.entryName,
          present: true,
          bytes: sceneNif.bytes,
          sha256: sceneNif.sha256,
          archivedSha256Matches:
            archivedZone.nifSha256 === sceneNif.sha256
            && archivedZone.nifBytes === sceneNif.bytes,
        },
        auxiliaryNif: {
          entryName: auxiliaryNif.entryName,
          present: auxiliaryNif.present,
          bytes: auxiliaryNif.bytes,
          sha256: auxiliaryNif.sha256,
        },
        tob: {
          entryName: tob.entryName,
          present: true,
          bytes: tob.bytes,
          sha256: tob.sha256,
          recordCount: parsedTob.records.length,
          typeCounts,
        },
      },
      map: {
        main: {
          pngEntryName,
          pngPresent: Boolean(pngRawEntry),
          pngBytes: pngRawEntry?.size ?? null,
          ddsEntryName,
          ddsPresent: Boolean(ddsRawEntry),
          ddsBytes: ddsRawEntry?.size ?? null,
        },
        detail: {
          entryName: detailDdsEntryName,
          ddsPresent: Boolean(detailRawEntry),
          ddsBytes: detailRawEntry?.size ?? null,
          ddsSha256: detailRawEntry
            ? sha256(decodePackageEntry(detailMapPackage, detailRawEntry))
            : null,
          ownDetailInfoPresent: false,
          oldZoneReferences: detailInfoReferences[zoneId],
        },
      },
      crossPath: specialRow?.heightComparison
        ? {
            evidenceLevel: specialRow.heightComparison.evidenceLevel,
            comparedNonZero: specialRow.heightComparison.comparedNonZero,
            clientSampledNonZero: specialRow.heightComparison.clientSampledNonZero,
            exact: specialRow.heightComparison.exact,
            exactRatio: specialRow.heightComparison.exactRatio,
            within2: specialRow.heightComparison.within2,
            within2Ratio: specialRow.heightComparison.within2Ratio,
            meanAbsolute: specialRow.heightComparison.meanAbsolute,
            maxAbsolute: specialRow.heightComparison.maxAbsolute,
            source: 'frozen-special-zones-report',
          }
        : null,
      e162: {
        recoveryClass: e162.recoveryRows.find((row) => row.zoneId === zoneId).recoveryClass,
        terrainAvailable: false,
        mutationAllowed: false,
      },
      w071: {
        status: w071Row.status,
        blockers: w071Row.blockers,
        terrainAvailable: w071Row.terrain.available,
        mapSourceStatus: w071Row.map.w050.mapSourceStatus,
        activationState: w071Row.map.w050.activationState,
      },
    });
  }

  for (const metadata of [serverTerrainMetadata, clientTerrainMetadata]) {
    const ids = metadata.zones.map((zone) => String(zone.id));
    for (const zoneId of ['120', '220', '320', '520']) {
      if (ids.includes(zoneId)) {
        fail(`当前 Web terrain metadata 已登记 Zone ${zoneId}，需重新核对`);
      }
    }
  }

  const mapPngEntryNames = mapPngPackage.index.entries.map((entry) => entry.name);
  const mapDdsEntryNames = mapDdsPackage.index.entries.map((entry) => entry.name);
  const detailMapEntryNames = detailMapPackage.index.entries.map((entry) => entry.name);
  for (const zoneId of ['120', '220', '320', '520']) {
    if (mapPngEntryNames.some((name) => name.toLowerCase() === `/base${zoneId}.png`)) {
      fail(`map_png.grs 意外存在 /base${zoneId}.png`);
    }
    if (mapDdsEntryNames.some((name) => name.toLowerCase() === `/base${zoneId}.dds`)) {
      fail(`map_dds.grs 意外存在 /base${zoneId}.dds`);
    }
  }

  const originalLocator = {
    clientBinary: {
      logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
      bytes: 4_337_664,
      sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    },
    functions: [
      {
        id: 'FUN_0057A0E0',
        vaRange: '0x0057A0E0..0x0057AC03',
        functionBytes: 2_852,
        functionSha256:
          '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc',
        decompileArtifact: decompilePin,
        verifiedTokens: [...DECOMPILE_PIN.tokens],
        branchInterpretation:
          'bit1==0 -> direct-entry; inside direct-entry, bit2!=0 && bit1==0 allocates /vNNN.raw and calls FUN_0057B2F0',
      },
      {
        id: 'FUN_00587060',
        role: 'runtimeFlags bit1 getter (& 2)',
        source: 'E162/decompile call-site symbol',
      },
      {
        id: 'FUN_00587080',
        role: 'runtimeFlags bit2 getter (& 4)',
        source: 'decompile call-site symbol and R55/RRMAP0102 static evidence',
      },
    ],
    sourcePins: [
      'FUN_0057A0E0 live decompile artifact + binary span identity',
      'zones.txt runtimeFlags recomputed from type and flag lines',
      'etc.grs direct raw/NIF presence',
      'info.grs direct TOB presence',
    ],
  };

  return {
    inputPins: inputPins.sort((left, right) => left.logicalPath.localeCompare(right.logicalPath)),
    clientPackages,
    originalLocator,
    serverTerrainInventory: {
      logicalPath: 'Red Hat Linux.vmdk:/game/newworld/zoned',
      directoryEntryCount: serverEntries.length,
      terrainFileCount: terrainNames.length,
      heightCount: terrainNames.filter((name) => /^height/i.test(name)).length,
      tinfoCount: terrainNames.filter((name) => /^tinfo/i.test(name)).length,
      heightPresentIds: ['220', '320'],
      tinfoPresentIds: [],
      liveExtractionChecked: true,
    },
    detailInfoReferenceMatrix: {
      package: 'detailinfo_dds.grs',
      oldZoneEntryCount: detailInfoEntryNames.length,
      oldZoneIds: detailInfoEntryNames,
      ownFilesForTargetZones: {
        120: false,
        220: false,
        320: false,
        520: false,
      },
      referencesByTargetId: detailInfoReferences,
    },
    crossCheck: {
      frozenReports: [
        {
          id: 'E162',
          status: e162.status,
          summary: e162.summary,
          path: 'gayax-web/output/reverse-e162-terrain-grounding-reconciliation/terrain-authority-matrix.json',
        },
        {
          id: 'W071',
          status: w071.status,
          summary: w071.summary,
          path: 'gayax-web/output/forward-rf-w071-active-zone-map-alignment/report.json',
        },
      ],
      mapPool: {
        mapPngEntryCount: mapPngEntryNames.length,
        mapDdsEntryCount: mapDdsEntryNames.length,
        detailMapEntryCount: detailMapEntryNames.length,
        detailInfoEntryCount: detailInfoEntryNames.length,
        targetMainMapEntryCount: zoneEvidence.reduce(
          (count, zone) => count
            + Number(zone.map.main.pngPresent)
            + Number(zone.map.main.ddsPresent),
          0,
        ),
        targetDetailPoolIds: ['120', '220', '320'],
        targetDetailPoolAbsentIds: ['520'],
      },
      metadataRegistries: {
        serverTerrainIds: serverTerrainMetadata.zones.map((zone) => String(zone.id)),
        clientTerrainIds: clientTerrainMetadata.zones.map((zone) => String(zone.id)),
        targetRegisteredCount: 0,
      },
    },
    zones: zoneEvidence,
  };
}

export function buildRfW074Bundle(options = {}) {
  const evidence = collectRfW074Evidence(options);
  const matrix = createTerrainMapAuthorityMatrix(evidence);
  validateTerrainMapAuthorityMatrix(matrix);
  const reportText = renderRfW074Report(matrix);
  const manifest = createRfW074Manifest(matrix, { reportText });
  return {
    matrix,
    reportText,
    manifest,
    files: {
      'terrain-map-authority-matrix.json': Buffer.from(stableJson(matrix), 'utf8'),
      'report.md': Buffer.from(reportText, 'utf8'),
      'manifest.json': Buffer.from(stableJson(manifest), 'utf8'),
    },
  };
}

export function writeRfW074Artifacts(outputDirectory, bundle) {
  validateTerrainMapAuthorityMatrix(bundle.matrix);
  validateRfW074Manifest(bundle.manifest, bundle.files);
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const name of RF_W074_OUTPUT_NAMES) {
    const bytes = bundle.files[name];
    if (!Buffer.isBuffer(bytes)) fail(`待写产物缺失：${name}`);
    fs.writeFileSync(path.join(outputDirectory, name), bytes);
  }
  return {
    outputDirectory,
    files: RF_W074_OUTPUT_NAMES.map((name) => ({
      name,
      bytes: bundle.files[name].length,
      sha256: sha256(bundle.files[name]),
    })),
  };
}

export function verifyRfW074OutputDirectory(outputDirectory) {
  const files = {};
  for (const name of RF_W074_OUTPUT_NAMES) {
    const filePath = path.join(outputDirectory, name);
    if (!fs.existsSync(filePath)) fail(`待核验产物缺失：${filePath}`);
    files[name] = fs.readFileSync(filePath);
  }
  let matrix;
  let manifest;
  try {
    matrix = JSON.parse(files['terrain-map-authority-matrix.json'].toString('utf8'));
    manifest = JSON.parse(files['manifest.json'].toString('utf8'));
  } catch (error) {
    fail(`产物 JSON 解析失败：${error.message}`);
  }
  validateTerrainMapAuthorityMatrix(matrix);
  validateRfW074Manifest(manifest, files);
  const expectedReport = renderRfW074Report(matrix);
  if (files['report.md'].toString('utf8') !== expectedReport) {
    fail('report.md 与矩阵重渲染结果不一致');
  }
  const expectedMatrixBytes = Buffer.from(stableJson(matrix), 'utf8');
  if (!files['terrain-map-authority-matrix.json'].equals(expectedMatrixBytes)) {
    fail('terrain-map-authority-matrix.json 非规范序列化');
  }
  const expectedManifest = createRfW074Manifest(matrix, { reportText: expectedReport });
  if (!files['manifest.json'].equals(Buffer.from(stableJson(expectedManifest), 'utf8'))) {
    fail('manifest.json 非规范序列化或字段漂移');
  }
  return {
    status: matrix.status,
    statusReason: matrix.statusReason,
    workItem: matrix.workItem,
    issue: matrix.issue,
    round: matrix.round,
    productChangesApplied: matrix.productChangesApplied,
    terrainAvailable: matrix.terrainAvailable,
    summary: matrix.summary,
    files: RF_W074_OUTPUT_NAMES.map((name) => ({
      name,
      bytes: files[name].length,
      sha256: sha256(files[name]),
    })),
  };
}

export function runRfW074Cli(argv = process.argv.slice(2), io = console) {
  const options = parseRfW074Args(argv);
  if (options.verify) {
    const result = verifyRfW074OutputDirectory(options.outputDirectory);
    io.log(JSON.stringify(result, null, 2));
    return result;
  }
  const bundle = buildRfW074Bundle(options);
  if (options.write) {
    const written = writeRfW074Artifacts(options.outputDirectory, bundle);
    const verified = verifyRfW074OutputDirectory(options.outputDirectory);
    const result = { written, verified };
    io.log(JSON.stringify(result, null, 2));
    return result;
  }
  const result = {
    status: bundle.matrix.status,
    statusReason: bundle.matrix.statusReason,
    workItem: bundle.matrix.workItem,
    issue: bundle.matrix.issue,
    round: bundle.matrix.round,
    productChangesApplied: bundle.matrix.productChangesApplied,
    terrainAvailable: bundle.matrix.terrainAvailable,
    summary: bundle.matrix.summary,
    dryRun: true,
  };
  io.log(JSON.stringify(result, null, 2));
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(scriptPath)) {
  try {
    runRfW074Cli();
  } catch (error) {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  }
}
