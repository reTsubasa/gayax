#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  classifyEnvironmentShapeVisibility,
  synthesizeRotatingParticleGeometry,
} from '../src/environment-mesh.js';
import { MODERN_ZONE_COMPOSITIONS } from '../src/environment-layout.js';
import { VEGETATION_USE_REAL_TREE } from '../src/vegetation-layout.js';
import { clientMapSummary, getClientMapAsset } from '../src/client-map.js';
import {
  getCanonicalVisualComposition499,
  getZoneAuthorityModel,
} from '../src/map-zone-authority.js';
import { WORLDS } from '../src/worlds.js';
import {
  CLIENT_BASE_MAP_ATLAS_MAX_LAYERS,
  CLIENT_MAP_LAYER_BLEND_WIDTH,
  clientMapLayerBlendWeight,
  resolveClientMapActiveLayerIndices,
  resolveClientBaseMapRuntimeSelection,
  resolveClientBaseMapLayers,
  resolveClientMapLayerWeights,
} from '../public/world-renderer.js';
import {
  ETC_ZONE_CANONICAL_SCENE_IDS,
  ETC_ZONE_ACTIVE_INTERIOR_IDS,
  ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID,
  ETC_ZONE_AUXILIARY_NIF_NAMES,
  ETC_ZONE_RAW_NAMES,
  ETC_ZONE_SERVER_ONLY_SHADOW_IDS,
  getEtcZoneSceneIdentity,
} from '../public/etc-zone-identity.js';
import {
  ETC_ZONE_EXTRA_BLOCK_TYPES,
  ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
  analyzeEtcRawHeight,
} from './import-gayax-etc-zones.js';
import { convertDdsToPng } from './import-gayax-character-assets.js';
import {
  parseClientDetailInfo,
  decodeClientDetailLayerMasks,
  parseClientDetailLayerMask,
  inspectClientDds,
  decodeClientDds,
  CLIENT_DETAIL_CANDIDATE_COMPOSITE,
} from '../src/client-detail-format.js';
import { clientDetailWorldLayout } from '../src/client-detail.js';
import { parseDdsHeader, parsePngHeader } from '../src/client-map-format.js';
import { decodePng } from '../src/magic-frame-analysis.js';
import {
  collectSceneLods,
  parseNif,
  textureIdFromSourceFile,
} from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsEntry,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 94,
  evidenceId: 'E136',
  issue: 94,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-closure-complete-runtime-open',
  title:
    'E136 map material, texture pipeline, seam neighborhood and runtime wiring static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const clientRoot = path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const scriptRelativePath =
  'gayax-web/scripts/verify-e136-map-material-pipeline.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e136-map-material-pipeline';
const outputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e136-map-material-pipeline',
);
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-94-RR-06-RR-07-RR-02-E136-地图材质纹理管线静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'asset-source-matrix.json',
  'evidence.json',
  'implementation-contract.json',
  'manifest.json',
  'material-pipeline-matrix.json',
  'seam-neighborhood-matrix.json',
]);
const declaredOutputNames = [...OUTPUT_NAMES].sort();
const initialOutputShape = inspectOutputDirectory();
if (
  initialOutputShape.directoryError !== null
  || initialOutputShape.unexpectedEntries.length !== 0
  || initialOutputShape.expectedNonRegularEntries.length !== 0
) {
  throw new Error(
    `pre-write output shape violation: ${JSON.stringify(initialOutputShape, null, 2)}`,
  );
}

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const normalizeNumber = (value) => (Object.is(value, -0) ? 0 : value);
const round = (value, digits = 6) => {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  return normalizeNumber(Math.round(Number(value) * factor) / factor);
};
const roundDeep = (value, digits = 6) => {
  if (Array.isArray(value)) return value.map((entry) => roundDeep(entry, digits));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        roundDeep(entry, digits),
      ]),
    );
  }
  return typeof value === 'number' ? round(value, digits) : value;
};
const canonicalJson = (value) => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => (
      `${JSON.stringify(key)}:${canonicalJson(value[key])}`
    )).join(',')}}`;
  }
  return JSON.stringify(value);
};
const hex = (value, width = 8) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`
);
const lineCount = (text) => (
  text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length
);
const numericSort = (left, right) => Number(left) - Number(right);
const sum = (values) => values.reduce((total, value) => total + value, 0);
const uniqueSortedNumbers = (values) => (
  [...new Set(values.map(Number))].sort(numericSort)
);
const sortedCountObject = (counts) => Object.fromEntries(
  [...counts.entries()].sort(([left], [right]) => numericSort(left, right)),
);
const increment = (map, key, amount = 1) => {
  map.set(key, (map.get(key) ?? 0) + amount);
};
const relativeLogicalPath = (absolutePath) => (
  path.relative(repoRoot, absolutePath).replaceAll('\\', '/')
);
const readJson = (relativePath) => JSON.parse(
  fs.readFileSync(path.join(repoRoot, relativePath), 'utf8'),
);

const assertions = [];
const assertionIds = new Set();
function check(id, condition, detail = '') {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  const passed = Boolean(condition);
  assertions.push({ id, pass: passed, detail: String(detail) });
  if (!passed) throw new Error(`${id}: ${detail}`);
}
function assertEqual(id, actual, expected, detail = null) {
  const passed = Object.is(actual, expected);
  check(
    id,
    passed,
    detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  check(
    id,
    canonicalJson(actual) === canonicalJson(expected),
    detail ?? `${actualText} == ${expectedText}`,
  );
}
function assertApprox(id, actual, expected, tolerance = 1e-6, detail = null) {
  const passed = (
    Number.isFinite(Number(actual))
    && Number.isFinite(Number(expected))
    && Math.abs(Number(actual) - Number(expected)) <= tolerance
  );
  check(
    id,
    passed,
    detail ?? `${actual} ~= ${expected} (tol ${tolerance})`,
  );
}

const ZONE_GRS_IDENTITIES = Object.freeze({
  100: [2_123_079, '9c52e1d15acf730ed3550afe50c289d0b48e06c84ef8902d444476395b30b33c'],
  101: [3_766_079, '115fe7f9402a114621bbf240d826f8265421a322a02286be5d4be9e8611a3579'],
  102: [3_749_649, '1f844ba0142731ee02c2b927a088421633514b31d822dee7631bbc3346e12ba1'],
  103: [3_568_919, '0ee5a087f8c40bbec320cd5b9ce6466859fd010a755f1704660eb115c9a3bb77'],
  104: [3_766_079, 'd5a5fd5c2ca3c622bc0f6739b2453c87f7254140af604cd682a13b985c9ff08c'],
  200: [4_996_219, '33d470e63e14df350cab49febbc7c02e2fbc3f2e8025a321b28b77948407271c'],
  201: [3_733_219, '354449ff5da1813c90ba8524f3b9e5564ef1be62447021edfc65b3b54fb75ef1'],
  202: [3_651_069, '794055a151335f82d94738c4e613aef4d3ffd886843194e0451d0774e4940ab8'],
  203: [3_651_069, '5bb0c69b995dd33f9e825d8c26c6eb232c365ff1f58ff56c97a337c4976acf3e'],
  204: [3_733_219, 'c281e34a1d64b33578bb8e488261b68f6c5addfc836a18626a6d2247f8048371'],
  300: [8_636_189, 'ab8da84821a7e5d945e62cabedf25bd4f26cd00f113cfa0c3ee4750f71314e53'],
  301: [8_685_479, 'f612e20fc58ea14d64a06dde9f622b9c2119419b96933f10bfb989da106f5d18'],
  302: [8_685_479, 'e8bc5f51ee0b4cdcf6cee0f752019066071a51a8ebc4ac9de105e39a0ee3262f'],
  303: [8_669_049, 'dae1d74b81057ff47bdafc4161f41378c9f61add1ea367f1c9c94660199d8552'],
  304: [8_636_285, 'a31bf1735ace5a2caa9dc6b1e837eeb89b25bdd4f0252a3149ee0069009f209f'],
  400: [8_481_489, '1fc0bdd677bd6b3c82c7c52da88ddf1954f2d91f6d09cf150cf000e4ed3c7bb7'],
  401: [8_669_049, 'd37d819401c3d4ffc9ffdb7c7fd5023dc1ee31ee5ccc1e5f7c6925ea8f1e1b0e'],
  402: [8_685_479, '1dd666b296173ca9ad73cae364a8188f26aacb6915753ea3eca6f8d35278ffa9'],
  403: [8_952_055, '249bb6df1648850a6029a6ec16a09fa4126c7b7249c1d1332bf46ef481c5e245'],
  404: [8_685_479, 'e939c40599275028e4f03e951068666c14319405c3e6af758e0f2907993136cd'],
  405: [8_088_879, '1d4c012a271937a2973babe3b151d6a4c0656a007a5a102363ac11542ac25f66'],
  406: [8_088_879, '20c73e14194fbc89c3be6a0252e6856ef61f27603f7022c1db009c2d23088d0c'],
  407: [9_915_619, 'edbf2e4441b9d97f282e84bd09a1cff4e2eb83083c9a6737b3ae0634478f098b'],
  408: [7_836_279, '8b15adec8611d8031cfcdfc3b4bd2ac9156fafc527149b0637f367a431d80e63'],
  409: [8_685_479, 'ccf84d6e1060f1cee252ede4b54e64645347a41a75f72c8020ff610f6d11f349'],
  410: [7_786_989, '0c8a80e540cc63da3aac9f2adf2b27e64fff6eca8c028aa03f14f419ad08c523'],
  500: [8_305_479, 'a56e83235401f2f97288128b10248d1a77fd315a7bbe82c16328670ad94f5ff9'],
  501: [7_042_479, '09d445b9475cef8f45087f1ac542c50167947125124c34906b6f8c28400b6b8d'],
  502: [7_042_479, 'c43483e02c1a67a396de9a5445c17e0e26e3f67504a11bd072a91db290e38b7d'],
  503: [7_042_479, '5338e67b23aa010cf869e9f419247758f19f20cbbd97e52ab05ffaa480a0d03a'],
});

const INPUT_SPECS = Object.freeze({
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(clientRoot, 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  clientIni: {
    role: 'canonical-windows-client-config',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini',
    filePath: path.join(clientRoot, 'gayax.ini'),
    bytes: 4_371,
    sha256: '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
    text: true,
  },
  detailHighGrs: {
    role: 'canonical-client-detail-highlight-and-env-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/detail.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'detail.grs'),
    bytes: 185_075,
    sha256: '46e242657160949230427b4d218d814ff73bc7ad7f145704ff63904fd256db9e',
  },
  mapPngGrs: {
    role: 'canonical-client-map-png-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/map_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'map_png.grs'),
    bytes: 51_799_414,
    sha256: 'c6ccd66b9a96e60d8b887404c92a1d95812c6297628d4b02df1b325a7efbfbc1',
  },
  mapDdsGrs: {
    role: 'canonical-client-map-dds-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/map_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'map_dds.grs'),
    bytes: 140_533_142,
    sha256: '852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2',
  },
  detailInfoDdsGrs: {
    role: 'canonical-client-detail-info-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/detailinfo_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'detailinfo_dds.grs'),
    bytes: 64_166,
    sha256: 'b17c76d7f6300da0ea7617288846c80ac60f9480277b2a5d23575297642f6647',
  },
  detailMapDdsGrs: {
    role: 'canonical-client-detail-map-dds-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/detailmap_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'detailmap_dds.grs'),
    bytes: 46_884_014,
    sha256: '204aecf0711c1d7bea53b2750fe5f9032a7f497f5ae8de6e3970dd7201b72e2d',
  },
  etcGrs: {
    role: 'canonical-client-etc-scene-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'etc.grs'),
    bytes: 93_685_772,
    sha256: '48973be62323521fa30783deb1dfabf4dc3ae76f244e02fade05c3a03727589c',
  },
  etcPngGrs: {
    role: 'canonical-client-etc-scene-png-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'etc_png.grs'),
    bytes: 7_032_078,
    sha256: 'de6b943f6e2c86badc251f33adb883ecddec4228d68866d69301ba29f107639a',
  },
  etcDdsGrs: {
    role: 'canonical-client-etc-scene-dds-fallback-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'Zone', 'etc_dds.grs'),
    bytes: 11_148_360,
    sha256: 'b0a93b6e7e17597b2df485c6eb412d141da67e832ecfe8ec99a1345087536578',
  },
  realtreeGrs: {
    role: 'canonical-client-speedtree-spt-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/realtree.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'realtree.grs'),
    bytes: 813_045,
    sha256: 'b6d1b823523904b65276c4c6fcf903ea8fd8b32e3accd025a9966af33454173f',
  },
  realtreePngGrs: {
    role: 'canonical-client-speedtree-empty-png-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/realtree_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'realtree_png.grs'),
    bytes: 89,
    sha256: 'f5312368f1a4174455737d467f80e960b4181f25d72363e863b84d8f03b511f7',
  },
  realtreeDdsGrs: {
    role: 'canonical-client-speedtree-dds-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/realtree_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'realtree_dds.grs'),
    bytes: 104_146_926,
    sha256: 'ff7883085c8591d8d71a44c852db1843c009e9200aadc3d2e90dd54b38d95705',
  },
  treesGrs: {
    role: 'canonical-client-trees-geometry-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/trees.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'trees.grs'),
    bytes: 3_184_287,
    sha256: 'd7c7da0cf0e99ca2848258d00b81e69d50a1a26a3f7e0c6d29ca0c8631aee476',
  },
  treesPngGrs: {
    role: 'canonical-client-trees-png-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/trees_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'trees_png.grs'),
    bytes: 4_554_802,
    sha256: 'f2c99699500d3af758982c83f359a1aae8f4f6eec1cc11d0130f4cb7af9dabe1',
  },
  treesDdsGrs: {
    role: 'canonical-client-trees-dds-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/trees_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'trees_dds.grs'),
    bytes: 2_946_900,
    sha256: '89af41e301ca88e1a9e7437f33cecf2bc31689552061acac0dd3308a473fb626',
  },
  grassGrs: {
    role: 'canonical-client-grass-geometry-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/grass.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'grass.grs'),
    bytes: 503_236,
    sha256: 'f41cfb3a27ead00882bb4ef6464c84db73a067b46baad822de8c4297e498f13e',
  },
  grassPngGrs: {
    role: 'canonical-client-grass-png-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/grass_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'grass_png.grs'),
    bytes: 9_989_890,
    sha256: '44ca7fb6dfeae4241db526a84dc8dd3158e4bc16d5ecf2ac91c268bdfcbc2e42',
  },
  grassDdsGrs: {
    role: 'canonical-client-grass-dds-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/grass_dds.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'grass_dds.grs'),
    bytes: 6_737_657,
    sha256: 'ba630d6f57ce8b7df7f718c727f37620f5c9d634dea519553c73e84c671dc565',
  },
  lang936Grs: {
    role: 'canonical-client-gbk-language-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936.grs',
    filePath: path.join(clientRoot, 'Resource', 'Lang', '936.grs'),
    bytes: 54_464,
    sha256: '3e8e8704f2ec54960fede111076cb69c242f6c3f863fe268e2863f46f178d81a',
  },
  buildingGrs: {
    role: 'canonical-client-building-geometry-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'building.grs'),
    bytes: 19_561_585,
    sha256: '494d53eca3485c1e606b3869585079f2178f187e7c9196ecfcd3326f71a51490',
  },
  objectsGrs: {
    role: 'canonical-client-objects-geometry-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'objects.grs'),
    bytes: 22_783_145,
    sha256: '7bf3cbb8476342d8ab8ef641a5c5829357a61df8f5e24733fbda717fdd4baf8d',
  },
  specialsGrs: {
    role: 'canonical-client-specials-geometry-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'specials.grs'),
    bytes: 25_584_414,
    sha256: '2569d3d698ae8107ab9c2ea38aaf8c60a4a6e3d8caab65130a2de22cbfbf12f2',
  },
  buildingPngGrs: {
    role: 'canonical-client-building-png-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'building_png.grs'),
    bytes: 5_152_426,
    sha256: '26cd687253f3e1e2a294c3dc408e314bee1d06dc73af02488fd804bf180deb59',
  },
  objectsPngGrs: {
    role: 'canonical-client-objects-png-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'objects_png.grs'),
    bytes: 21_386_765,
    sha256: '9b75a4501d91fea79963d94ed5ccca3f3d4f360b2f27718879234d4b4c4111a7',
  },
  specialsPngGrs: {
    role: 'canonical-client-specials-png-grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_png.grs',
    filePath: path.join(clientRoot, 'Resource', 'TObjects', 'specials_png.grs'),
    bytes: 13_194_613,
    sha256: '9ed989077d770d97ca34dd94182fbd0f05fd1bac7d539e828f69496b9507157e',
  },
  clientMapJson: {
    role: 'workspace-client-map-archive',
    logicalPath: 'gayax-web/imports/gayax-client-map.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-client-map.json'),
    bytes: 251_819,
    sha256: 'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
    json: true,
  },
  base410Dds: {
    role: 'original-client-zone410-base-map-dds',
    logicalPath: 'gayax-web/imports/gayax-client/map/base410.dds',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'map',
      'base410.dds',
    ),
    bytes: 699_192,
    sha256: '98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88',
  },
  base410Png: {
    role: 'workspace-zone410-base-map-png',
    logicalPath: 'gayax-web/imports/gayax-client/map/base410.png',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'map',
      'base410.png',
    ),
    bytes: 1_239_069,
    sha256: '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
  },
  clientDetailJson: {
    role: 'workspace-client-detail-archive',
    logicalPath: 'gayax-web/imports/gayax-client-detail.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-client-detail.json'),
    bytes: 7_385_445,
    sha256: 'b2cdc4558f4676a09e653cd6b239ec3ee9ea7dc34ecba4f433b6b20ffbaf3933',
    json: true,
  },
  environmentJson: {
    role: 'workspace-environment-material-archive',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-environment.json'),
    bytes: 61_480_786,
    sha256: 'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
    json: true,
  },
  etcZonesJson: {
    role: 'workspace-etc-interior-archive',
    logicalPath: 'gayax-web/imports/gayax-etc-zones.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-etc-zones.json'),
    bytes: 737_790,
    sha256: '37dad360ca606391d9ef2f116ab91f0ead2ea9b032b608a2d232f9c004410177',
    json: true,
  },
  contentJson: {
    role: 'workspace-game-content-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
    json: true,
  },
  zonesText: {
    role: 'extracted-client-gbk-zones-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'lang',
      '936',
      'zones.txt',
    ),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
    text: true,
  },
  ...Object.fromEntries(
    Object.entries(ZONE_GRS_IDENTITIES).map(([zoneId, [bytes, digest]]) => [
      `zoneGrs${zoneId}`,
      {
        role: `canonical-source-region-grs-${zoneId}`,
        logicalPath:
          `Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/${zoneId}.grs`,
        filePath: path.join(clientRoot, 'Resource', 'Zone', `${zoneId}.grs`),
        bytes,
        sha256: digest,
      },
    ]),
  ),
});

const inputArtifacts = {};
const parsedJsonInputs = {};
for (const [key, spec] of Object.entries(INPUT_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  const digest = sha256(buffer);
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, digest, spec.sha256);
  if (spec.json) parsedJsonInputs[key] = JSON.parse(buffer.toString('utf8'));
  inputArtifacts[key] = {
    key,
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    lines: spec.json || spec.text
      ? lineCount(buffer.toString('utf8'))
      : null,
    sha256: digest,
    encoding: spec.json || spec.text ? 'utf8' : 'binary',
  };
}

const {
  clientMapJson: clientMapArchive,
  clientDetailJson: clientDetailArchive,
  environmentJson: environmentArchive,
  etcZonesJson: etcArchive,
  contentJson: contentArchive,
} = parsedJsonInputs;

const SOURCE_SNAPSHOT_PATHS = Object.freeze([
  'gayax-web/src/client-map.js',
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/public/world-renderer.js',
  'gayax-web/src/client-detail.js',
  'gayax-web/src/client-detail-format.js',
  'gayax-web/src/environment-layout.js',
  'gayax-web/src/environment-mesh.js',
  'gayax-web/src/vegetation-layout.js',
  'gayax-web/src/worlds.js',
  'gayax-web/public/etc-zone-identity.js',
  'gayax-web/scripts/import-gayax-environment.js',
  'gayax-web/scripts/import-gayax-etc-zones.js',
  'gayax-web/src/nif-format.js',
  'gayax-web/src/client-map-format.js',
  'gayax-web/src/magic-frame-analysis.js',
  'gayax-web/scripts/grs.js',
  'gayax-web/scripts/map-seam-qa.mjs',
  'gayax-web/scripts/audit-zone-authority-drift.mjs',
  'gayax-web/output/vegetation-audit.json',
]);

const sourceTexts = new Map();
const sourceSnapshots = {};
for (const relativePath of SOURCE_SNAPSHOT_PATHS) {
  const absolutePath = path.join(repoRoot, relativePath);
  const buffer = fs.readFileSync(absolutePath);
  const text = buffer.toString('utf8');
  sourceSnapshots[relativePath] = {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  };
  sourceTexts.set(relativePath, text);
  check(
    `source.${relativePath}.present`,
    buffer.length > 0 && lineCount(text) > 0,
    `${buffer.length}B/${lineCount(text)}L`,
  );
}

function sourceAnchor(id, relativePath, needle, occurrence = 0) {
  const text = sourceTexts.get(relativePath);
  if (text === undefined) throw new Error(`missing source snapshot: ${relativePath}`);
  let cursor = 0;
  let found = -1;
  for (let index = 0; index <= occurrence; index += 1) {
    found = text.indexOf(needle, cursor);
    if (found < 0) {
      throw new Error(`${id}: needle not found in ${relativePath}: ${needle}`);
    }
    cursor = found + needle.length;
  }
  const before = text.slice(0, found);
  const line = before.split('\n').length;
  const column = found - before.lastIndexOf('\n');
  check(id, line > 0 && column > 0, `${relativePath}:${line}:${column}`);
  return {
    path: relativePath,
    line,
    column,
    needle,
    sourceSha256: sourceSnapshots[relativePath].sha256,
  };
}

const sourceAnchors = {
  environmentExtraBlocks: sourceAnchor(
    'anchor.environmentExtraBlocks',
    'gayax-web/src/environment-mesh.js',
    'export const ENVIRONMENT_EXTRA_BLOCK_TYPES = Object.freeze([',
  ),
  environmentShapeVisibility: sourceAnchor(
    'anchor.environmentShapeVisibility',
    'gayax-web/src/environment-mesh.js',
    'export function classifyEnvironmentShapeVisibility(shape) {',
  ),
  environmentParticleSynthesis: sourceAnchor(
    'anchor.environmentParticleSynthesis',
    'gayax-web/src/environment-mesh.js',
    'export function synthesizeRotatingParticleGeometry(geometry) {',
  ),
  environmentTextureResolution: sourceAnchor(
    'anchor.environmentTextureResolution',
    'gayax-web/src/environment-mesh.js',
    'const textureFile = resolveShapeTextureFile(shape);',
  ),
  environmentMaterialColor: sourceAnchor(
    'anchor.environmentMaterialColor',
    'gayax-web/src/environment-mesh.js',
    'const materialColor = !textureFile',
  ),
  environmentAlpha: sourceAnchor(
    'anchor.environmentAlpha',
    'gayax-web/src/environment-mesh.js',
    'const alpha = normalizeAlpha(shape);',
  ),
  environmentModernCompositions: sourceAnchor(
    'anchor.environmentModernCompositions',
    'gayax-web/src/environment-layout.js',
    'export const MODERN_ZONE_COMPOSITIONS = Object.freeze({',
  ),
  environmentImporterPackages: sourceAnchor(
    'anchor.environmentImporterPackages',
    'gayax-web/scripts/import-gayax-environment.js',
    'const PACKAGE_SPECS = Object.freeze({',
  ),
  environmentImporterPngCandidates: sourceAnchor(
    'anchor.environmentImporterPngCandidates',
    'gayax-web/scripts/import-gayax-environment.js',
    'const PNG_PACKAGE_KEYS = Object.freeze([',
  ),
  environmentImporterTextureCollision: sourceAnchor(
    'anchor.environmentImporterTextureCollision',
    'gayax-web/scripts/import-gayax-environment.js',
    'const collisionOwner = sources[0];',
  ),
  vegetationRealTreeFlag: sourceAnchor(
    'anchor.vegetationRealTreeFlag',
    'gayax-web/src/vegetation-layout.js',
    'export const VEGETATION_USE_REAL_TREE = false;',
  ),
  vegetationAuditFalseClaim: sourceAnchor(
    'anchor.vegetationAuditFalseClaim',
    'gayax-web/output/vegetation-audit.json',
    '"gayax.ini UseRealTree=false"',
  ),
  nifParser: sourceAnchor(
    'anchor.nifParser',
    'gayax-web/src/nif-format.js',
    'export function parseNif(buffer, {',
  ),
  nifTextureIdentity: sourceAnchor(
    'anchor.nifTextureIdentity',
    'gayax-web/src/nif-format.js',
    'export function textureIdFromSourceFile(fileName) {',
  ),
  nifSceneLods: sourceAnchor(
    'anchor.nifSceneLods',
    'gayax-web/src/nif-format.js',
    'export function collectSceneLods(parsed) {',
  ),
  grsDecodeResource: sourceAnchor(
    'anchor.grsDecodeResource',
    'gayax-web/scripts/grs.js',
    'export function decodeGrsResource(buffer, index, entry, keyStream = createKeyStream()) {',
  ),
  grsDecodeEntry: sourceAnchor(
    'anchor.grsDecodeEntry',
    'gayax-web/scripts/grs.js',
    'export function decodeGrsEntry(buffer, index, entry, keyStream = createKeyStream()) {',
  ),
  detailInfoParser: sourceAnchor(
    'anchor.detailInfoParser',
    'gayax-web/src/client-detail-format.js',
    'export function parseClientDetailInfo(buffer, label = \'detailinfo\') {',
  ),
  detailLayerMasks: sourceAnchor(
    'anchor.detailLayerMasks',
    'gayax-web/src/client-detail-format.js',
    'export function decodeClientDetailLayerMasks(buffer, label = \'lay\') {',
  ),
  detailDdsInspector: sourceAnchor(
    'anchor.detailDdsInspector',
    'gayax-web/src/client-detail-format.js',
    'export function inspectClientDds(buffer, label = \'DDS\') {',
  ),
  detailDdsDecoder: sourceAnchor(
    'anchor.detailDdsDecoder',
    'gayax-web/src/client-detail-format.js',
    'export function decodeClientDds(buffer, label = \'DDS\') {',
  ),
  detailCompositeCandidate: sourceAnchor(
    'anchor.detailCompositeCandidate',
    'gayax-web/src/client-detail-format.js',
    'export const CLIENT_DETAIL_CANDIDATE_COMPOSITE = Object.freeze({',
  ),
  detailWorldLayout: sourceAnchor(
    'anchor.detailWorldLayout',
    'gayax-web/src/client-detail.js',
    'export function clientDetailWorldLayout(baseMapLayers) {',
  ),
  ddsHeaderParser: sourceAnchor(
    'anchor.ddsHeaderParser',
    'gayax-web/src/client-map-format.js',
    'export function parseDdsHeader(buffer, label = \'DDS\') {',
  ),
  pngHeaderParser: sourceAnchor(
    'anchor.pngHeaderParser',
    'gayax-web/src/client-map-format.js',
    'export function parsePngHeader(buffer, label = \'PNG\') {',
  ),
  pngDecoder: sourceAnchor(
    'anchor.pngDecoder',
    'gayax-web/src/magic-frame-analysis.js',
    'export function decodePng(buffer) {',
  ),
  rendererRuntimeSelection: sourceAnchor(
    'anchor.rendererRuntimeSelection',
    'gayax-web/public/world-renderer.js',
    'export function resolveClientBaseMapRuntimeSelection(world) {',
  ),
  rendererRuntimeLayers: sourceAnchor(
    'anchor.rendererRuntimeLayers',
    'gayax-web/public/world-renderer.js',
    'const runtimeLayers = world?.clientMap?.baseMapRuntime?.layers;',
  ),
  rendererBlendWidth: sourceAnchor(
    'anchor.rendererBlendWidth',
    'gayax-web/public/world-renderer.js',
    'export const CLIENT_MAP_LAYER_BLEND_WIDTH = 220;',
  ),
  rendererAtlasMax: sourceAnchor(
    'anchor.rendererAtlasMax',
    'gayax-web/public/world-renderer.js',
    'export const CLIENT_BASE_MAP_ATLAS_MAX_LAYERS = 12;',
  ),
  rendererShaderBlend: sourceAnchor(
    'anchor.rendererShaderBlend',
    'gayax-web/public/world-renderer.js',
    'const float blendHalfWidth = ${CLIENT_MAP_LAYER_BLEND_WIDTH.toFixed(1)};',
  ),
  rendererShaderLoop: sourceAnchor(
    'anchor.rendererShaderLoop',
    'gayax-web/public/world-renderer.js',
    'for (int activeIndex = 0; activeIndex < 12; activeIndex += 1) {',
  ),
  rendererS3tcGate: sourceAnchor(
    'anchor.rendererS3tcGate',
    'gayax-web/public/world-renderer.js',
    'const s3tc = gl.getExtension(\'WEBGL_compressed_texture_s3tc\');',
  ),
  rendererCompressedUpload: sourceAnchor(
    'anchor.rendererCompressedUpload',
    'gayax-web/public/world-renderer.js',
    'gl.compressedTexImage3D(',
  ),
  rendererDetailDxt1: sourceAnchor(
    'anchor.rendererDetailDxt1',
    'gayax-web/public/world-renderer.js',
    'expectedFourCC: \'DXT1\',',
  ),
  rendererDecalDxt5: sourceAnchor(
    'anchor.rendererDecalDxt5',
    'gayax-web/public/world-renderer.js',
    'expectedFourCC: \'DXT5\',',
  ),
  rendererLightingDxt1: sourceAnchor(
    'anchor.rendererLightingDxt1',
    'gayax-web/public/world-renderer.js',
    'expectedFourCC: \'DXT1\',',
    1,
  ),
  rendererDetailFailure: sourceAnchor(
    'anchor.rendererDetailFailure',
    'gayax-web/public/world-renderer.js',
    'state.lastRebuildStage = \'detail-upload-failed\';',
  ),
  rendererDecalFailure: sourceAnchor(
    'anchor.rendererDecalFailure',
    'gayax-web/public/world-renderer.js',
    'const decalComplete = state.textureLayers.decalAssets.length === 0',
  ),
  rendererShaderLighting: sourceAnchor(
    'anchor.rendererShaderLighting',
    'gayax-web/public/world-renderer.js',
    'if (lightingLayer >= 0) {',
  ),
  rendererShaderBaseDetail: sourceAnchor(
    'anchor.rendererShaderBaseDetail',
    'gayax-web/public/world-renderer.js',
    'layerColor *= baseDetail;',
  ),
  rendererShaderDecalMix: sourceAnchor(
    'anchor.rendererShaderDecalMix',
    'gayax-web/public/world-renderer.js',
    'layerColor * micro,',
  ),
  rendererShaderDecalAlpha: sourceAnchor(
    'anchor.rendererShaderDecalAlpha',
    'gayax-web/public/world-renderer.js',
    'clamp(decal.a, 0.0, 1.0)',
  ),
  rendererShaderMaskGate: sourceAnchor(
    'anchor.rendererShaderMaskGate',
    'gayax-web/public/world-renderer.js',
    'if (mask.r > 0u && info.g > 0u && decalLayers.x >= 0) {',
  ),
  rendererLightingFallback: sourceAnchor(
    'anchor.rendererLightingFallback',
    'gayax-web/public/world-renderer.js',
    'const lightingLayerIndices = (',
  ),
  clientMapStaleAuthority: sourceAnchor(
    'anchor.clientMapStaleAuthority',
    'gayax-web/src/client-map.js',
    'activationState: \'deferred-renderer-cutover\',',
  ),
  clientMapStaleOwner: sourceAnchor(
    'anchor.clientMapStaleOwner',
    'gayax-web/src/client-map.js',
    'activationOwner: \'E123\',',
  ),
  authorityStalePlan: sourceAnchor(
    'anchor.authorityStalePlan',
    'gayax-web/src/map-zone-authority.js',
    'rendererActivated: false,',
  ),
  authorityUnresolvedU03: sourceAnchor(
    'anchor.authorityUnresolvedU03',
    'gayax-web/src/map-zone-authority.js',
    'id: \'RF-W016-U03\',',
  ),
  authorityUnresolvedU06: sourceAnchor(
    'anchor.authorityUnresolvedU06',
    'gayax-web/src/map-zone-authority.js',
    'id: \'RF-W016-U06\',',
  ),
  etcExtraBlocks: sourceAnchor(
    'anchor.etcExtraBlocks',
    'gayax-web/scripts/import-gayax-etc-zones.js',
    'export const ETC_ZONE_EXTRA_BLOCK_TYPES = Object.freeze([',
  ),
  etcRawHeight: sourceAnchor(
    'anchor.etcRawHeight',
    'gayax-web/scripts/import-gayax-etc-zones.js',
    'export function analyzeEtcRawHeight(buffer, label = \'RAW\') {',
  ),
  etcConvert: sourceAnchor(
    'anchor.etcConvert',
    'gayax-web/scripts/import-gayax-etc-zones.js',
    'function convertZoneScene({',
  ),
  seamSharedBoundary: sourceAnchor(
    'anchor.seamSharedBoundary',
    'gayax-web/scripts/map-seam-qa.mjs',
    'function sharedBoundary(left, right) {',
  ),
};

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/asset-source-matrix.json`,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/implementation-contract.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/material-pipeline-matrix.json`,
    `${outputDirectoryRelative}/seam-neighborhood-matrix.json`,
    reportRelativePath,
  ],
  notModified: [
    'product runtime source code',
    'client binary, GRS packages, map assets, interiors, or terrain assets',
    'gayax-web/data',
    'gayax-web/imports',
    'existing reports, shared indexes, or unrelated working-tree changes',
    'Git history, branches, or index',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM boot or guest execution',
    'GUI or browser rendering',
    'server/runtime process start',
    'Worker/agent spawning',
    'Git writes',
  ],
});

function verifiedGrsBuffer(specKey) {
  const spec = INPUT_SPECS[specKey];
  if (!spec) throw new Error(`missing GRS input spec: ${specKey}`);
  const { buffer, index } = readGrsFile(spec.filePath);
  if (buffer.length !== spec.bytes || sha256(buffer) !== spec.sha256) {
    throw new Error(`GRS boundary drift: ${specKey}`);
  }
  return { buffer, index, spec };
}

function grsEntriesByName(index) {
  return new Map(index.entries.map((entry) => [
    entry.name.replaceAll('\\', '/').toLowerCase(),
    entry,
  ]));
}

function grsEntriesByBasename(index) {
  const result = new Map();
  for (const entry of index.entries) {
    const name = entry.name.replaceAll('\\', '/').split('/').pop().toLowerCase();
    if (!result.has(name)) result.set(name, entry);
  }
  return result;
}

const countValues = (values) => {
  const counts = new Map();
  for (const value of values) increment(counts, value);
  return sortedCountObject(counts);
};

function resolveEnvironmentMaterialColor(material) {
  if (!material || typeof material !== 'object') return null;
  const source = Array.isArray(material.diffuse) && material.diffuse.length >= 3
    ? material.diffuse
    : Array.isArray(material.ambient) && material.ambient.length >= 3
      ? material.ambient
      : null;
  if (!source) return null;
  const color = source.slice(0, 3).map(Number);
  if (color.some((value) => !Number.isFinite(value))) return null;
  return color.map((value) => Math.max(0, Math.min(1, value)));
}

function resolveEnvironmentShapeTextureFile(shape) {
  const base = shape.textureInfo?.base?.file ?? null;
  if (base?.pngFileName) return base;
  for (const slot of shape.textureInfo?.slots ?? []) {
    if (slot?.file?.pngFileName) return slot.file;
  }
  return null;
}

function geometryOutputCounts(geometry) {
  if (geometry?.particleSystem?.kind === 'rotating-particles') {
    const synthesized = synthesizeRotatingParticleGeometry(geometry);
    if (!synthesized) {
      return {
        sourceVertexCount: geometry.vertexCount,
        sourceTriangleCount: geometry.triangleCount,
        outputVertexCount: 0,
        outputTriangleCount: 0,
      };
    }
    return geometryOutputCounts(synthesized);
  }
  const vertexCount = geometry.vertexCount;
  const invalidVertices = new Set(geometry.invalidPositionVertexIndices ?? []);
  const uvSet = geometry.uvSets?.[0] ?? null;
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    if (geometry.hasNormals) {
      const offset = vertex * 3;
      if (
        !Number.isFinite(geometry.normals[offset])
        || !Number.isFinite(geometry.normals[offset + 1])
        || !Number.isFinite(geometry.normals[offset + 2])
      ) {
        invalidVertices.add(vertex);
      }
    }
    if (uvSet) {
      const offset = vertex * 2;
      if (
        !Number.isFinite(uvSet[offset])
        || !Number.isFinite(uvSet[offset + 1])
      ) {
        invalidVertices.add(vertex);
      }
    }
  }
  const used = new Uint8Array(vertexCount);
  let outputTriangleCount = 0;
  for (let triangle = 0; triangle < geometry.triangleCount; triangle += 1) {
    const offset = triangle * 3;
    const a = geometry.indices[offset];
    const b = geometry.indices[offset + 1];
    const c = geometry.indices[offset + 2];
    if (
      invalidVertices.has(a)
      || invalidVertices.has(b)
      || invalidVertices.has(c)
    ) {
      continue;
    }
    used[a] = 1;
    used[b] = 1;
    used[c] = 1;
    outputTriangleCount += 1;
  }
  let outputVertexCount = 0;
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    if (used[vertex] && !invalidVertices.has(vertex)) outputVertexCount += 1;
  }
  return {
    sourceVertexCount: vertexCount,
    sourceTriangleCount: geometry.triangleCount,
    outputVertexCount,
    outputTriangleCount,
  };
}

function analyzeEnvironmentNif(buffer, label) {
  const parsed = parseNif(buffer, {
    extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  });
  const lods = collectSceneLods(parsed);
  const firstLodShapes = lods.slice(0, 1).flatMap((lod) => lod.shapes);
  const shapes = firstLodShapes.map((shape) => {
    const textureFile = resolveEnvironmentShapeTextureFile(shape);
    const materialColor = !textureFile
      ? resolveEnvironmentMaterialColor(shape.material)
      : null;
    const counts = geometryOutputCounts(shape.geometry);
    const alphaDecoded = shape.alpha?.decoded ?? {};
    const opacity = Math.max(
      0,
      Math.min(1, Number(shape.material?.alpha ?? 1)),
    );
    return {
      blockIndex: shape.blockIndex,
      name: shape.name || null,
      visibilityReason: classifyEnvironmentShapeVisibility(shape),
      textureFile,
      materialColor,
      materialResolved: Boolean(shape.material),
      opacity: Number.isFinite(opacity) ? opacity : 1,
      alphaTest: Boolean(alphaDecoded.test),
      alphaBlend: Boolean(alphaDecoded.blend),
      clampMode: shape.textureInfo?.base?.clampMode ?? 3,
      filterMode: shape.textureInfo?.base?.filterMode ?? 2,
      uvSet: shape.textureInfo?.base?.uvSet ?? 0,
      stencilDrawMode: shape.stencil?.drawMode ?? null,
      ...counts,
    };
  });
  return {
    label,
    blockCount: parsed.blockCount,
    parsedBlockCount: parsed.blocks.filter((block) => block.parsed).length,
    typeCounts: { ...parsed.typeCounts },
    shapes,
  };
}

const ENVIRONMENT_PACKAGE_SPECS = Object.freeze([
  Object.freeze({
    key: 'building',
    inputKey: 'buildingGrs',
    pngKey: 'buildingPng',
    pngInputKey: 'buildingPngGrs',
    entryCount: 126,
    pngEntryCount: 632,
  }),
  Object.freeze({
    key: 'objects',
    inputKey: 'objectsGrs',
    pngKey: 'objectsPng',
    pngInputKey: 'objectsPngGrs',
    entryCount: 351,
    pngEntryCount: 497,
  }),
  Object.freeze({
    key: 'specials',
    inputKey: 'specialsGrs',
    pngKey: 'specialsPng',
    pngInputKey: 'specialsPngGrs',
    entryCount: 191,
    pngEntryCount: 626,
  }),
  Object.freeze({
    key: 'trees',
    inputKey: 'treesGrs',
    pngKey: 'treesPng',
    pngInputKey: 'treesPngGrs',
    entryCount: 44,
    pngEntryCount: 91,
  }),
  Object.freeze({
    key: 'grass',
    inputKey: 'grassGrs',
    pngKey: 'grassPng',
    pngInputKey: 'grassPngGrs',
    entryCount: 46,
    pngEntryCount: 45,
  }),
]);
const ENVIRONMENT_PNG_ORDER = Object.freeze(
  ENVIRONMENT_PACKAGE_SPECS.map((spec) => spec.pngKey),
);

function loadEnvironmentPackages() {
  const geometry = new Map();
  const png = new Map();
  for (const spec of ENVIRONMENT_PACKAGE_SPECS) {
    const geometryRecord = verifiedGrsBuffer(spec.inputKey);
    assertEqual(
      `environment.package.${spec.key}.entries`,
      geometryRecord.index.entries.length,
      spec.entryCount,
    );
    geometry.set(spec.key, {
      key: spec.key,
      spec,
      ...geometryRecord,
      entriesByBasename: grsEntriesByBasename(geometryRecord.index),
    });
    const pngRecord = verifiedGrsBuffer(spec.pngInputKey);
    assertEqual(
      `environment.pngPackage.${spec.pngKey}.entries`,
      pngRecord.index.entries.length,
      spec.pngEntryCount,
    );
    png.set(spec.pngKey, {
      key: spec.pngKey,
      spec,
      ...pngRecord,
      entriesByBasename: grsEntriesByBasename(pngRecord.index),
    });
  }
  return { geometry, png };
}

const environmentAllModels = [
  ...environmentArchive.models,
  ...(environmentArchive.vegetation?.models ?? []),
];
const environmentModelsById = new Map(
  environmentAllModels.map((model) => [model.assetId, model]),
);
const environmentGroupsById = new Map(
  environmentArchive.groups.map((group) => [group.assetId, group]),
);
const environmentModelAssetIds = new Set(
  environmentArchive.assets
    .filter((asset) => asset.role !== 'group')
    .map((asset) => asset.id),
);
const environmentGroupAssetIds = new Set(
  environmentArchive.assets
    .filter((asset) => asset.role === 'group')
    .map((asset) => asset.id),
);
assertJsonEqual(
  'environment.models.exactAssetIds',
  [...environmentModelAssetIds].sort(),
  [...environmentModelsById.keys()].sort(),
);
assertJsonEqual(
  'environment.groups.exactAssetIds',
  [...environmentGroupAssetIds].sort(),
  [...environmentGroupsById.keys()].sort(),
);

function environmentAssetComponents(asset) {
  if (asset.role === 'group') {
    const group = environmentGroupsById.get(asset.id);
    return group.components.map((component) => ({
      componentId:
        `${component.type}:${component.id}:${component.componentIndex}`,
      packageKey: component.model?.packageKey ?? null,
      normalizedEntryName: component.model?.normalizedEntryName ?? null,
      texturePackageKey: component.model?.texturePackageKey ?? null,
    }));
  }
  const model = environmentModelsById.get(asset.id);
  return [{
    componentId: asset.source?.components?.[0]?.componentId ?? model.assetId,
    packageKey: model.packageKey,
    normalizedEntryName: model.normalizedEntryName,
    texturePackageKey: model.texturePackageKey,
  }];
}

function directEnvironmentClosure() {
  const packages = loadEnvironmentPackages();
  const keyStream = createKeyStream();
  const analyzedNifCache = new Map();
  const sourceTextureCache = new Map();
  const outputTextureRegistry = new Map();
  const outputTextureDescriptors = new Map();
  const referencedSourceNames = new Set();
  const weightedBlockTypes = new Map();
  let totalComponents = 0;
  let weightedBlocks = 0;
  let sourceShapes = 0;
  let skippedVisibility = 0;
  let skippedUntextured = 0;
  let skippedEmpty = 0;
  let outputShapes = 0;
  let texturedShapes = 0;
  let materialColoredShapes = 0;
  let vertices = 0;
  let triangles = 0;
  let materialColorTriangles = 0;
  let materialResolvedShapes = 0;
  const skippedVisibilityByReason = new Map();
  const alphaTestCounts = { true: 0, false: 0 };
  const alphaBlendCounts = { true: 0, false: 0 };
  let alphaBothCount = 0;
  let opacityBelowOneCount = 0;
  const wrapCounts = new Map();
  const filterCounts = new Map();
  const uvSetCounts = new Map();
  const stencilDrawModeCounts = new Map();
  const materialColoredByAsset = [];
  const materialColoredByKind = new Map();
  const assetSummaryReconciliation = [];
  const assetTextureDescriptorReconciliation = [];

  function sourceTextureRecord(packageKey, normalized) {
    const cacheKey = `${packageKey}:${normalized}`;
    if (sourceTextureCache.has(cacheKey)) {
      return sourceTextureCache.get(cacheKey);
    }
    const pkg = packages.png.get(packageKey);
    const entry = pkg?.entriesByBasename.get(normalized);
    if (!entry) return null;
    const decoded = decodeGrsResource(
      pkg.buffer,
      pkg.index,
      entry,
      keyStream,
    );
    const header = parsePngHeader(decoded, entry.name);
    const record = {
      packageKey,
      pkg,
      entry,
      decoded,
      bytes: decoded.length,
      sha256: sha256(decoded),
      width: header.width,
      height: header.height,
    };
    sourceTextureCache.set(cacheKey, record);
    return record;
  }

  function resolveEnvironmentTexture(preferredPackageKey, textureFile) {
    const requestedOutput = String(textureFile.pngFileName)
      .trim()
      .toLowerCase();
    const normalized = String(textureFile.sourcePngFileName)
      .trim()
      .toLowerCase();
    referencedSourceNames.add(normalized);
    const candidateKeys = ENVIRONMENT_PNG_ORDER.filter((packageKey) => (
      packages.png.get(packageKey).entriesByBasename.has(normalized)
    ));
    if (candidateKeys.length === 0) {
      throw new Error(`direct environment texture missing: ${normalized}`);
    }
    const sources = candidateKeys.map((packageKey) => (
      sourceTextureRecord(packageKey, normalized)
    ));
    const selected = sources.find(
      (source) => source.packageKey === preferredPackageKey,
    ) ?? sources[0];
    const allBytesEqual = sources.every(
      (source) => source.sha256 === sources[0].sha256,
    );
    const collisionOwner = sources[0];
    const outputFileName = (
      sources.length === 1
      || allBytesEqual
      || selected.packageKey === collisionOwner.packageKey
    )
      ? requestedOutput
      : `${selected.packageKey.toLowerCase()}__${requestedOutput}`;
    const aliasStatus = outputFileName === normalized
      ? 'identity'
      : outputFileName === requestedOutput
        ? 'sanitized-alias'
        : 'package-collision-alias';
    const identity = normalized;
    const existingIdentity = outputTextureRegistry.get(outputFileName);
    if (existingIdentity && existingIdentity !== identity) {
      throw new Error(
        `direct environment texture alias collision: ${outputFileName}`,
      );
    }
    outputTextureRegistry.set(outputFileName, identity);
    const descriptor = {
      fileName: outputFileName,
      sourceFileName: normalized,
      sourceNifFileName: textureFile.normalizedFileName,
      aliasApplied: aliasStatus !== 'identity',
      aliasStatus,
      width: selected.width,
      height: selected.height,
      bytes: selected.bytes,
      sha256: selected.sha256,
      sourcePackage: selected.packageKey,
      sourcePath: path
        .relative(clientRoot, selected.pkg.spec.filePath)
        .replaceAll('\\', '/'),
      sourceEntryName: selected.entry.name,
      sourceIndexHashHex: selected.entry.hash.toString('hex'),
    };
    if (!outputTextureDescriptors.has(outputFileName)) {
      outputTextureDescriptors.set(outputFileName, descriptor);
    }
    return descriptor;
  }

  for (const asset of environmentArchive.assets) {
    const components = environmentAssetComponents(asset);
    totalComponents += components.length;
    let assetWeightedBlocks = 0;
    let assetSourceShapes = 0;
    let assetRenderedComponents = 0;
    let assetSkippedVisibility = 0;
    let assetSkippedUntextured = 0;
    let assetSkippedEmpty = 0;
    let assetOutputShapes = 0;
    let assetTexturedShapes = 0;
    let assetMaterialColoredShapes = 0;
    let assetMaterialColorTriangles = 0;
    let assetVertices = 0;
    let assetTriangles = 0;
    let assetFailedComponents = 0;
    const assetVisibilityReasons = new Map();
    const assetTextures = new Map();
    for (const component of components) {
      const cacheKey =
        `${component.packageKey}:${component.normalizedEntryName}`;
      if (!analyzedNifCache.has(cacheKey)) {
        const pkg = packages.geometry.get(component.packageKey);
        const entry = pkg?.entriesByBasename.get(
          component.normalizedEntryName,
        );
        if (!entry) {
          throw new Error(`direct environment NIF missing: ${cacheKey}`);
        }
        const decoded = decodeGrsResource(
          pkg.buffer,
          pkg.index,
          entry,
          keyStream,
        );
        analyzedNifCache.set(
          cacheKey,
          analyzeEnvironmentNif(decoded, entry.name),
        );
      }
      const analyzed = analyzedNifCache.get(cacheKey);
      assetWeightedBlocks += analyzed.blockCount;
      weightedBlocks += analyzed.blockCount;
      for (const [type, count] of Object.entries(analyzed.typeCounts)) {
        increment(weightedBlockTypes, type, count);
      }
      assetSourceShapes += analyzed.shapes.length;
      sourceShapes += analyzed.shapes.length;
      let componentPrimitives = 0;
      const preferredTexturePackageKey =
        component.texturePackageKey
        ?? (asset.role === 'group' ? 'buildingPng' : null);
      for (const shape of analyzed.shapes) {
        if (shape.visibilityReason) {
          assetSkippedVisibility += 1;
          skippedVisibility += 1;
          increment(assetVisibilityReasons, shape.visibilityReason);
          increment(skippedVisibilityByReason, shape.visibilityReason);
          continue;
        }
        if (
          !shape.textureFile
          && (!shape.materialColor)
        ) {
          assetSkippedUntextured += 1;
          skippedUntextured += 1;
          continue;
        }
        if (shape.outputTriangleCount === 0) {
          assetSkippedEmpty += 1;
          skippedEmpty += 1;
          continue;
        }
        let texture = null;
        if (shape.textureFile) {
          texture = resolveEnvironmentTexture(
            preferredTexturePackageKey,
            shape.textureFile,
          );
        }
        componentPrimitives += 1;
        assetOutputShapes += 1;
        outputShapes += 1;
        assetVertices += shape.outputVertexCount;
        vertices += shape.outputVertexCount;
        assetTriangles += shape.outputTriangleCount;
        triangles += shape.outputTriangleCount;
        if (texture) {
          assetTexturedShapes += 1;
          texturedShapes += 1;
          if (!assetTextures.has(texture.fileName)) {
            assetTextures.set(texture.fileName, texture);
          }
        } else {
          assetMaterialColoredShapes += 1;
          materialColoredShapes += 1;
          assetMaterialColorTriangles += shape.outputTriangleCount;
          materialColorTriangles += shape.outputTriangleCount;
        }
        if (shape.materialResolved) materialResolvedShapes += 1;
        alphaTestCounts[String(shape.alphaTest)] += 1;
        const blend = shape.alphaBlend
          || (!texture && shape.opacity < 1);
        alphaBlendCounts[String(blend)] += 1;
        if (shape.alphaTest && blend) alphaBothCount += 1;
        if (shape.opacity < 1) opacityBelowOneCount += 1;
        increment(wrapCounts, shape.clampMode);
        increment(filterCounts, shape.filterMode);
        increment(uvSetCounts, shape.uvSet);
        increment(stencilDrawModeCounts, String(shape.stencilDrawMode));
      }
      if (componentPrimitives > 0) assetRenderedComponents += 1;
    }
    const directSummary = {
      sourceComponents: components.length,
      renderedComponents: assetRenderedComponents,
      failedComponents: assetFailedComponents,
      sourceBlocks: assetWeightedBlocks,
      sourceShapes: assetSourceShapes,
      outputShapes: assetOutputShapes,
      texturedShapes: assetTexturedShapes,
      materialColoredShapes: assetMaterialColoredShapes,
      materialColorTriangles: assetMaterialColorTriangles,
      skippedVisibilityShapes: assetSkippedVisibility,
      skippedVisibilityReasons: {
        'ni-av-object-app-culled':
          assetVisibilityReasons.get('ni-av-object-app-culled') ?? 0,
        'collision-branch-name':
          assetVisibilityReasons.get('collision-branch-name') ?? 0,
      },
      skippedUntexturedShapes: assetSkippedUntextured,
      skippedEmptyShapes: assetSkippedEmpty,
      textureCount: assetTextures.size,
      vertexCount: assetVertices,
      triangleCount: assetTriangles,
    };
    const archiveSummary = asset.summary ?? {};
    const matchedFields = [];
    const mismatchedFields = [];
    for (const [key, value] of Object.entries(directSummary)) {
      if (canonicalJson(archiveSummary[key]) === canonicalJson(value)) {
        matchedFields.push(key);
      } else {
        mismatchedFields.push({
          key,
          direct: value,
          archive: archiveSummary[key] ?? null,
        });
      }
    }
    assetSummaryReconciliation.push({
      assetId: asset.id,
      matched: mismatchedFields.length === 0,
      matchedFieldCount: matchedFields.length,
      mismatchedFields,
    });
    const directTextureList = [...assetTextures.values()]
      .sort((left, right) => left.fileName.localeCompare(right.fileName));
    const archiveTextureList = [...(asset.textures ?? [])]
      .sort((left, right) => left.fileName.localeCompare(right.fileName));
    const textureFields = [
      'fileName',
      'sourceFileName',
      'sourceNifFileName',
      'aliasApplied',
      'aliasStatus',
      'width',
      'height',
      'bytes',
      'sha256',
    ];
    const directTextureProjection = directTextureList.map((texture) => (
      Object.fromEntries(textureFields.map((field) => [field, texture[field]]))
    ));
    const archiveTextureProjection = archiveTextureList.map((texture) => (
      Object.fromEntries(textureFields.map((field) => [field, texture[field]]))
    ));
    assetTextureDescriptorReconciliation.push({
      assetId: asset.id,
      textureCount: directTextureList.length,
      matched:
        canonicalJson(directTextureProjection)
        === canonicalJson(archiveTextureProjection),
    });
    if (assetMaterialColoredShapes > 0) {
      materialColoredByAsset.push({
        assetId: asset.id,
        kind: asset.kind,
        materialColoredShapes: assetMaterialColoredShapes,
        sourceShapes: assetSourceShapes,
        outputShapes: assetOutputShapes,
      });
      increment(
        materialColoredByKind,
        asset.kind,
        assetMaterialColoredShapes,
      );
    }
  }

  const mismatchedAssetSummaries = assetSummaryReconciliation.filter(
    (entry) => !entry.matched,
  );
  const mismatchedAssetTextures = assetTextureDescriptorReconciliation.filter(
    (entry) => !entry.matched,
  );
  const directTextureProjection = [...outputTextureDescriptors.values()]
    .sort((left, right) => left.fileName.localeCompare(right.fileName))
    .map((texture) => ({
      fileName: texture.fileName,
      sourceFileName: texture.sourceFileName,
      aliasApplied: texture.aliasApplied,
      aliasStatus: texture.aliasStatus,
      width: texture.width,
      height: texture.height,
      bytes: texture.bytes,
      sha256: texture.sha256,
      sourcePackage: texture.sourcePackage,
      sourcePath: texture.sourcePath,
      sourceEntryName: texture.sourceEntryName,
      sourceIndexHashHex: texture.sourceIndexHashHex,
    }));
  const archiveTextureProjection = [...environmentArchive.textures]
    .sort((left, right) => left.fileName.localeCompare(right.fileName))
    .map((texture) => ({
      fileName: texture.fileName,
      sourceFileName: texture.sourceFileName,
      aliasApplied: texture.aliasApplied,
      aliasStatus: texture.aliasStatus,
      width: texture.width,
      height: texture.height,
      bytes: texture.bytes,
      sha256: texture.sha256,
      sourcePackage: texture.sourcePackage,
      sourcePath: texture.sourcePath,
      sourceEntryName: texture.sourceEntryName,
      sourceIndexHashHex: texture.sourceIndexHashHex,
    }));
  const archiveAliasCounts = countValues(
    environmentArchive.textures.map((texture) => texture.aliasStatus),
  );
  const directAliasCounts = countValues(
    directTextureProjection.map((texture) => texture.aliasStatus),
  );
  const textureDescriptorMismatches = [];
  const archiveDescriptorByFile = new Map(
    archiveTextureProjection.map((entry) => [entry.fileName, entry]),
  );
  for (const entry of directTextureProjection) {
    const archiveEntry = archiveDescriptorByFile.get(entry.fileName);
    if (canonicalJson(entry) !== canonicalJson(archiveEntry)) {
      textureDescriptorMismatches.push({
        fileName: entry.fileName,
        direct: entry,
        archive: archiveEntry ?? null,
      });
    }
  }
  if (archiveTextureProjection.length !== directTextureProjection.length) {
    textureDescriptorMismatches.push({
      fileName: null,
      directCount: directTextureProjection.length,
      archiveCount: archiveTextureProjection.length,
    });
  }
  const referencedSourceCount = referencedSourceNames.size;
  const geometryTypeCounts = sortedCountObject(weightedBlockTypes);
  const materialProfile = {
    materialResolvedShapes,
    emittedMaterialCount: outputShapes,
    alphaTestShapes: alphaTestCounts.true,
    alphaBlendShapes: alphaBlendCounts.true,
    alphaTestAndBlendShapes: alphaBothCount,
    opacityBelowOneShapes: opacityBelowOneCount,
    wrapCounts: sortedCountObject(wrapCounts),
    filterCounts: sortedCountObject(filterCounts),
    uvSetCounts: sortedCountObject(uvSetCounts),
    stencilDrawModeCounts: Object.fromEntries(
      [...stencilDrawModeCounts.entries()].sort(([left], [right]) => (
        left.localeCompare(right)
      )),
    ),
  };

  assertJsonEqual(
    'environment.assets.count',
    {
      total: environmentArchive.assets.length,
      components: totalComponents,
    },
    {
      total: 626,
      components: 1399,
    },
  );
  assertEqual('environment.weightedBlocks', weightedBlocks, 187_889);
  assertEqual('environment.canonicalNifs', analyzedNifCache.size, 586);
  assertJsonEqual(
    'environment.weightedBlockTypes',
    geometryTypeCounts,
    {
      NiNode: 57_121,
      NiTriShape: 53_187,
      NiTriShapeData: 50_782,
      NiStringExtraData: 12_174,
      NiMaterialProperty: 3_436,
      NiSourceTexture: 2_400,
      NiTexturingProperty: 2_371,
      NiVertexColorProperty: 1_706,
      NiZBufferProperty: 1_423,
      NiTriStrips: 952,
      NiTriStripsData: 945,
      NiKeyframeController: 289,
      NiKeyframeData: 289,
      NiAlphaProperty: 234,
      NiStencilProperty: 98,
      NiLODNode: 87,
      NiRotatingParticles: 82,
      NiParticleSystemController: 82,
      NiParticleGrowFade: 82,
      NiRotatingParticlesData: 82,
      NiPixelData: 31,
      NiDirectionalLight: 16,
      NiPalette: 9,
      NiFlipController: 4,
      NiUVController: 2,
      NiUVData: 2,
      NiShadeProperty: 1,
      NiGeomMorpherController: 1,
      NiMorphData: 1,
    },
  );
  assertEqual('environment.sourceShapes', sourceShapes, 54_221);
  assertEqual('environment.skippedVisibility', skippedVisibility, 42_950);
  assertEqual(
    'environment.skippedVisibility.appCulled',
    skippedVisibilityByReason.get('ni-av-object-app-culled') ?? 0,
    42_935,
  );
  assertEqual(
    'environment.skippedVisibility.collision',
    skippedVisibilityByReason.get('collision-branch-name') ?? 0,
    15,
  );
  assertEqual('environment.skippedUntextured', skippedUntextured, 0);
  assertEqual('environment.skippedEmpty', skippedEmpty, 1);
  assertEqual('environment.outputShapes', outputShapes, 11_270);
  assertEqual('environment.texturedShapes', texturedShapes, 11_245);
  assertEqual('environment.materialColoredShapes', materialColoredShapes, 25);
  assertEqual('environment.vertices', vertices, 1_039_923);
  assertEqual('environment.triangles', triangles, 706_168);
  assertEqual(
    'environment.materialColorTriangles',
    materialColorTriangles,
    2_232,
  );
  assertEqual(
    'environment.assetSummaries.matched',
    626 - mismatchedAssetSummaries.length,
    626,
  );
  assertEqual(
    'environment.assetTextures.matched',
    626 - mismatchedAssetTextures.length,
    626,
  );
  assertEqual(
    'environment.textures.archiveCount',
    environmentArchive.textures.length,
    1_269,
  );
  assertEqual(
    'environment.textures.referencedSourceNames',
    referencedSourceCount,
    1_266,
  );
  assertJsonEqual(
    'environment.textures.aliasCounts',
    archiveAliasCounts,
    {
      identity: 1257,
      'package-collision-alias': 8,
      'sanitized-alias': 4,
    },
  );
  check(
    'environment.textures.sourceCacheCoverage',
    sourceTextureCache.size >= referencedSourceCount,
    `${sourceTextureCache.size} package/source cache keys for ${referencedSourceCount} source names`,
  );
  assertEqual(
    'environment.textures.directOutputCount',
    outputTextureDescriptors.size,
    1_269,
  );
  assertEqual(
    'environment.textures.descriptorMismatches',
    textureDescriptorMismatches.length,
    0,
    JSON.stringify(textureDescriptorMismatches.slice(0, 2)),
  );
  assertJsonEqual(
    'environment.materialProfile',
    materialProfile,
    {
      materialResolvedShapes: 11_270,
      emittedMaterialCount: 11_270,
      alphaTestShapes: 2_072,
      alphaBlendShapes: 321,
      alphaTestAndBlendShapes: 122,
      opacityBelowOneShapes: 90,
      wrapCounts: { 3: 11_270 },
      filterCounts: { 0: 1, 1: 3_092, 2: 8_177 },
      uvSetCounts: { 0: 10_454, 1: 816 },
      stencilDrawModeCounts: { null: 9_242, 3: 2_028 },
    },
  );
  assertJsonEqual(
    'environment.materialColoredByKind',
    sortedCountObject(materialColoredByKind),
    { building: 5, 'building-group': 2, object: 1, special: 17 },
  );
  assertJsonEqual(
    'environment.materialColoredAssets',
    materialColoredByAsset.sort((left, right) => (
      left.assetId.localeCompare(right.assetId)
    )).map(({ assetId, materialColoredShapes: count, sourceShapes: shapes }) => ({
      assetId,
      materialColoredShapes: count,
      sourceShapes: shapes,
    })),
    [
      {
        assetId: 'building-es-ougar02',
        materialColoredShapes: 2,
        sourceShapes: 22,
      },
      {
        assetId: 'building-es-ramia01',
        materialColoredShapes: 2,
        sourceShapes: 26,
      },
      {
        assetId: 'building-es-smithy',
        materialColoredShapes: 1,
        sourceShapes: 297,
      },
      {
        assetId: 'group-el-toch',
        materialColoredShapes: 1,
        sourceShapes: 10,
      },
      {
        assetId: 'group-es-smithy',
        materialColoredShapes: 1,
        sourceShapes: 435,
      },
      {
        assetId: 'object-ge-fire02',
        materialColoredShapes: 1,
        sourceShapes: 4,
      },
      {
        assetId: 'special-el-dg-enter',
        materialColoredShapes: 4,
        sourceShapes: 137,
      },
      {
        assetId: 'special-es-dggate01',
        materialColoredShapes: 2,
        sourceShapes: 211,
      },
      {
        assetId: 'special-es-milestone',
        materialColoredShapes: 3,
        sourceShapes: 3,
      },
      {
        assetId: 'special-fes-castle',
        materialColoredShapes: 8,
        sourceShapes: 727,
      },
    ],
  );
  assertEqual(
    'environment.package.manifestCount',
    environmentArchive.packages.length,
    10,
  );
  const packageReconciliation = environmentArchive.packages.map((entry) => ({
    key: entry.key,
    entryCount: entry.entryCount,
    bytes: entry.bytes,
    sha256: entry.sha256,
  }));
  assertEqual(
    'environment.package.reconciledCount',
    packageReconciliation.length,
    10,
  );

  return {
    schema: 1,
    source: 'direct-per-zone-grs-environment-recompute',
    packages: packageReconciliation,
    counts: {
      assets: environmentArchive.assets.length,
      components: totalComponents,
      canonicalNifs: analyzedNifCache.size,
      weightedBlocks,
      sourceShapes,
      skippedVisibilityShapes: skippedVisibility,
      skippedUntexturedShapes: skippedUntextured,
      skippedEmptyShapes: skippedEmpty,
      outputShapes,
      texturedShapes,
      materialColoredShapes,
      materialColorTriangles,
      vertices,
      triangles,
      weightedBlockTypes: geometryTypeCounts,
    },
    materials: materialProfile,
    materialColoredAssets: materialColoredByAsset,
    materialColoredByKind: sortedCountObject(materialColoredByKind),
    textures: {
      archiveCount: environmentArchive.textures.length,
      directOutputCount: outputTextureDescriptors.size,
      referencedSourceNames: referencedSourceCount,
      decodedSourceTextures: sourceTextureCache.size,
      aliasCounts: directAliasCounts,
      archiveAliasCounts,
      packageEntryCounts: Object.fromEntries(
        ENVIRONMENT_PACKAGE_SPECS.map((spec) => [
          spec.pngKey,
          packages.png.get(spec.pngKey).index.entries.length,
        ]),
      ),
      descriptorReconciliation: {
        archiveTextures: archiveTextureProjection.length,
        directOutputAliases: directTextureProjection.length,
        mismatches: textureDescriptorMismatches,
      },
    },
    reconciliation: {
      assetSummariesMatched: 626 - mismatchedAssetSummaries.length,
      assetSummariesTotal: 626,
      assetTextureListsMatched: 626 - mismatchedAssetTextures.length,
      assetTextureListsTotal: 626,
      mismatchedAssetSummaries,
      mismatchedAssetTextures,
    },
    assertions: {
      allAssetSummariesMatched: mismatchedAssetSummaries.length === 0,
      allAssetTextureListsMatched: mismatchedAssetTextures.length === 0,
      weightedBlockTypesMatched: JSON.stringify(geometryTypeCounts),
      textureDescriptorsMatched: textureDescriptorMismatches.length === 0,
    },
  };
}

const environmentDirect = directEnvironmentClosure();

function popcountHexMask(mask) {
  let value = parseClientDetailLayerMask(mask);
  let count = 0;
  while (value > 0n) {
    count += Number(value & 1n);
    value >>= 1n;
  }
  return count;
}

function directDetailClosure() {
  const keyStream = createKeyStream();
  const infoPackage = verifiedGrsBuffer('detailInfoDdsGrs');
  const detailPackage = verifiedGrsBuffer('detailMapDdsGrs');
  const mapDdsPackage = verifiedGrsBuffer('mapDdsGrs');
  const detailHighPackage = verifiedGrsBuffer('detailHighGrs');

  const infoEntries = infoPackage.index.entries
    .map((entry) => {
      const match = /^\/(\d{3})\.txt$/i.exec(entry.name);
      return match ? { zoneId: match[1], entry } : null;
    })
    .filter(Boolean)
    .sort((left, right) => numericSort(left.zoneId, right.zoneId));
  assertEqual('detail.info.entryCount', infoEntries.length, 30);
  const infoByZone = new Map();
  for (const { zoneId, entry } of infoEntries) {
    const raw = decodeGrsResource(
      infoPackage.buffer,
      infoPackage.index,
      entry,
      keyStream,
    );
    assertEqual(`detail.info.${zoneId}.bytes`, raw.length, 2_100);
    const parsed = parseClientDetailInfo(raw, entry.name);
    infoByZone.set(zoneId, {
      zoneId,
      entryName: entry.name,
      bytes: raw.length,
      sha256: sha256(raw),
      parsed,
    });
  }

  const detailEntries = detailPackage.index.entries
    .map((entry) => {
      const match = /^\/(\d+)\.dds$/i.exec(entry.name);
      return match ? { id: Number(match[1]), entry } : null;
    })
    .filter(Boolean)
    .sort((left, right) => left.id - right.id);
  assertEqual('detail.textures.entryCount', detailEntries.length, 268);
  const detailTextureIds = new Set();
  const detailFormatCounts = new Map();
  for (const { id, entry } of detailEntries) {
    const raw = decodeGrsResource(
      detailPackage.buffer,
      detailPackage.index,
      entry,
      keyStream,
    );
    const header = inspectClientDds(raw, entry.name);
    assertEqual(`detail.texture.${id}.width`, header.width, 512);
    assertEqual(`detail.texture.${id}.height`, header.height, 512);
    assertEqual(`detail.texture.${id}.mips`, header.mipMapCount, 10);
    assertEqual(`detail.texture.${id}.bytes`, header.bytes, 174_904);
    detailTextureIds.add(id);
    increment(detailFormatCounts, header.fourCC);
  }
  assertJsonEqual(
    'detail.textures.formats',
    sortedCountObject(detailFormatCounts),
    { DXT1: 268 },
  );

  const mapDdsEntries = mapDdsPackage.index.entries;
  assertEqual('detail.mapDds.entryCount', mapDdsEntries.length, 125);
  const mapDdsBaseIds = [];
  const mapDdsDecalKeys = new Set();
  const mapDdsLightingIds = new Set();
  const mapDdsFormatCounts = new Map();
  let base410DdsFromArchive = null;
  for (const entry of mapDdsEntries) {
    const raw = decodeGrsResource(
      mapDdsPackage.buffer,
      mapDdsPackage.index,
      entry,
      keyStream,
    );
    const header = inspectClientDds(raw, entry.name);
    increment(mapDdsFormatCounts, header.fourCC);
    if (/^\/base\d{3}\.dds$/i.test(entry.name)) {
      assertEqual(`detail.mapDds.base.${entry.name}.width`, header.width, 1024);
      assertEqual(`detail.mapDds.base.${entry.name}.height`, header.height, 1024);
      assertEqual(`detail.mapDds.base.${entry.name}.mips`, header.mipMapCount, 11);
      assertEqual(`detail.mapDds.base.${entry.name}.format`, header.fourCC, 'DXT1');
      assertEqual(`detail.mapDds.base.${entry.name}.bytes`, header.bytes, 699_192);
      mapDdsBaseIds.push(Number(entry.name.match(/base(\d{3})/i)[1]));
      if (entry.name.toLowerCase() === '/base410.dds') {
        base410DdsFromArchive = raw;
      }
    } else if (/^\/decal(\d{3})_([1-4])\.dds$/i.test(entry.name)) {
      const match = /^\/decal(\d{3})_([1-4])\.dds$/i.exec(entry.name);
      assertEqual(`detail.mapDds.decal.${entry.name}.width`, header.width, 1024);
      assertEqual(`detail.mapDds.decal.${entry.name}.height`, header.height, 1024);
      assertEqual(`detail.mapDds.decal.${entry.name}.mips`, header.mipMapCount, 11);
      assertEqual(`detail.mapDds.decal.${entry.name}.format`, header.fourCC, 'DXT5');
      assertEqual(`detail.mapDds.decal.${entry.name}.bytes`, header.bytes, 1_398_256);
      mapDdsDecalKeys.add(`${match[1]}_${match[2]}`);
    } else if (/^\/lg(\d{3})\.dds$/i.test(entry.name)) {
      const match = /^\/lg(\d{3})\.dds$/i.exec(entry.name);
      assertEqual(`detail.mapDds.lighting.${entry.name}.width`, header.width, 1024);
      assertEqual(`detail.mapDds.lighting.${entry.name}.height`, header.height, 1024);
      assertEqual(`detail.mapDds.lighting.${entry.name}.mips`, header.mipMapCount, 11);
      assertEqual(`detail.mapDds.lighting.${entry.name}.format`, header.fourCC, 'DXT1');
      assertEqual(`detail.mapDds.lighting.${entry.name}.bytes`, header.bytes, 699_192);
      mapDdsLightingIds.add(match[1]);
    } else {
      throw new Error(`unclassified map_dds entry: ${entry.name}`);
    }
  }
  assertEqual('detail.mapDds.baseCount', mapDdsBaseIds.length, 30);
  assertEqual('detail.mapDds.decalCount', mapDdsDecalKeys.size, 76);
  assertEqual('detail.mapDds.lightingCount', mapDdsLightingIds.size, 19);
  assertJsonEqual(
    'detail.mapDds.formatCounts',
    sortedCountObject(mapDdsFormatCounts),
    { DXT1: 49, DXT5: 76 },
  );
  assertEqual(
    'detail.base410.archiveMatchesInputDds',
    sha256(base410DdsFromArchive),
    INPUT_SPECS.base410Dds.sha256,
  );
  assertEqual('detail.base410.archiveDdsBytes', base410DdsFromArchive.length, 699_192);

  const mapPngPackage = verifiedGrsBuffer('mapPngGrs');
  const mapPng410Entry = mapPngPackage.index.entries.find(
    (entry) => entry.name.toLowerCase() === '/base410.png',
  );
  if (!mapPng410Entry) throw new Error('map_png.grs missing /base410.png');
  const base410PngFromArchive = decodeGrsResource(
    mapPngPackage.buffer,
    mapPngPackage.index,
    mapPng410Entry,
    keyStream,
  );
  assertEqual(
    'detail.base410.archiveMatchesInputPng',
    sha256(base410PngFromArchive),
    INPUT_SPECS.base410Png.sha256,
  );
  const base410PngHeader = parsePngHeader(
    base410PngFromArchive,
    mapPng410Entry.name,
  );
  assertJsonEqual(
    'detail.base410.pngHeader',
    {
      width: base410PngHeader.width,
      height: base410PngHeader.height,
      bitDepth: base410PngHeader.bitDepth,
      colorType: base410PngHeader.colorType,
    },
    { width: 1024, height: 1024, bitDepth: 8, colorType: 2 },
  );

  const highEntries = new Map(
    detailHighPackage.index.entries.map((entry) => [
      entry.name.toLowerCase(),
      entry,
    ]),
  );
  assertEqual('detail.high.entryCount', highEntries.size, 3);
  const highEnv = decodeGrsResource(
    detailHighPackage.buffer,
    detailHighPackage.index,
    highEntries.get('/env.txt'),
    keyStream,
  );
  const highDds = decodeGrsResource(
    detailHighPackage.buffer,
    detailHighPackage.index,
    highEntries.get('/high.dds'),
    keyStream,
  );
  const highPng = decodeGrsResource(
    detailHighPackage.buffer,
    detailHighPackage.index,
    highEntries.get('/high.png'),
    keyStream,
  );
  const highDdsHeader = parseDdsHeader(highDds, '/high.dds');
  const highPngHeader = parsePngHeader(highPng, '/high.png');
  assertJsonEqual(
    'detail.high.resources',
    {
      envBytes: highEnv.length,
      envPrefix: highEnv.toString('latin1', 0, 4),
      ddsBytes: highDds.length,
      ddsWidth: highDdsHeader.width,
      ddsHeight: highDdsHeader.height,
      ddsFourCC: highDdsHeader.fourCC,
      ddsMips: highDdsHeader.mipMapCount,
      pngBytes: highPng.length,
      pngWidth: highPngHeader.width,
      pngHeight: highPngHeader.height,
      pngColorType: highPngHeader.colorType,
    },
    {
      envBytes: 4_853,
      envPrefix: '# 10',
      ddsBytes: 87_536,
      ddsWidth: 256,
      ddsHeight: 256,
      ddsFourCC: 'DXT3',
      ddsMips: 9,
      pngBytes: 92_494,
      pngWidth: 256,
      pngHeight: 256,
      pngColorType: 2,
    },
  );

  const detailInfoSummary = {
    zones: infoByZone.size,
    rows: 0,
    fields: 0,
    baseNonZero: 0,
    baseIds: new Map(),
    layerNonZero: [0, 0, 0, 0],
  };
  const referencedDetailIds = new Set();
  for (const { parsed } of infoByZone.values()) {
    detailInfoSummary.rows += parsed.rowCount;
    detailInfoSummary.fields += parsed.rowCount * 5;
    for (const row of parsed.rows) {
      if (row.baseDetailId !== 0) {
        detailInfoSummary.baseNonZero += 1;
        increment(detailInfoSummary.baseIds, row.baseDetailId);
        referencedDetailIds.add(row.baseDetailId);
      }
      row.layerDetailIds.forEach((detailId, channelIndex) => {
        if (detailId !== 0) {
          detailInfoSummary.layerNonZero[channelIndex] += 1;
          referencedDetailIds.add(detailId);
        }
      });
    }
  }
  assertEqual('detail.info.rows', detailInfoSummary.rows, 3_000);
  assertEqual('detail.info.fields', detailInfoSummary.fields, 15_000);
  assertEqual('detail.info.baseNonZero', detailInfoSummary.baseNonZero, 3_000);
  assertJsonEqual(
    'detail.info.baseIds',
    sortedCountObject(detailInfoSummary.baseIds),
    { 157: 2_000, 160: 500, 163: 500 },
  );
  assertJsonEqual(
    'detail.info.layerNonZero',
    detailInfoSummary.layerNonZero,
    [1_724, 1_626, 1_162, 688],
  );
  assertEqual('detail.referencedTextureCount', referencedDetailIds.size, 137);
  assertEqual(
    'detail.unreferencedTextureCount',
    detailTextureIds.size - referencedDetailIds.size,
    131,
  );
  for (const id of referencedDetailIds) {
    if (!detailTextureIds.has(id)) {
      throw new Error(`detailinfo references missing texture ${id}`);
    }
  }

  const detailArchiveZones = new Map(
    clientDetailArchive.zones.map((zone) => [String(zone.zoneId), zone]),
  );
  const activeMaskBits = [0, 0, 0, 0];
  const enabledMacroCells = [0, 0, 0, 0];
  let chunksWithLayerMask = 0;
  let chunksWithEnabledLayer = 0;
  let chunksWithMissingDecalAndMask = 0;
  let layerMaskArchiveMismatches = 0;
  let zoneLayEntryTotal = 0;
  const zoneMaskSummaries = [];
  const directEnabledByZone = new Map();
  const directDecalKeysByZone = new Map();
  const directDetailIdsByZone = new Map();

  for (const zoneId of Object.keys(ZONE_GRS_IDENTITIES).sort(numericSort)) {
    const zonePackage = verifiedGrsBuffer(`zoneGrs${zoneId}`);
    const layEntries = zonePackage.index.entries
      .map((entry) => {
        const match = /^\/lay(\d{4})(\d{4})\.raw$/i.exec(entry.name);
        return match
          ? { chunkX: Number(match[1]), chunkY: Number(match[2]), entry }
          : null;
      })
      .filter(Boolean);
    assertEqual(`detail.zone.${zoneId}.layCount`, layEntries.length, 100);
    zoneLayEntryTotal += layEntries.length;
    const xs = [...new Set(layEntries.map((entry) => entry.chunkX))]
      .sort(numericSort);
    const ys = [...new Set(layEntries.map((entry) => entry.chunkY))]
      .sort(numericSort);
    assertEqual(`detail.zone.${zoneId}.columns`, xs.length, 10);
    assertEqual(`detail.zone.${zoneId}.rows`, ys.length, 10);
    assertEqual(
      `detail.zone.${zoneId}.gridSpanX`,
      xs.at(-1) - xs[0] + 1,
      10,
    );
    assertEqual(
      `detail.zone.${zoneId}.gridSpanY`,
      ys.at(-1) - ys[0] + 1,
      10,
    );
    const info = infoByZone.get(zoneId);
    if (!info) throw new Error(`detailinfo missing zone ${zoneId}`);
    const rows = layEntries.map(({ chunkX, chunkY, entry }) => {
      const localChunkX = chunkX - xs[0];
      const localChunkY = chunkY - ys[0];
      const raw = decodeGrsResource(
        zonePackage.buffer,
        zonePackage.index,
        entry,
        keyStream,
      );
      assertEqual(
        `detail.zone.${zoneId}.${entry.name}.decodedBytes`,
        raw.length,
        64,
      );
      return {
        rowIndex: localChunkX + localChunkY * 10,
        localChunkX,
        localChunkY,
        chunkX,
        chunkY,
        entryName: entry.name,
        layerMasks: decodeClientDetailLayerMasks(raw, entry.name),
      };
    }).sort((left, right) => left.rowIndex - right.rowIndex);
    const archiveZone = detailArchiveZones.get(zoneId);
    const archiveChunksByRow = new Map(
      (archiveZone?.chunks ?? []).map((chunk) => [chunk.rowIndex, chunk]),
    );
    let zoneEnabledChunkCount = 0;
    const zoneDecalKeys = new Set();
    const zoneDetailIds = new Set();
    for (let rowIndex = 0; rowIndex < 100; rowIndex += 1) {
      const row = rows[rowIndex];
      assertEqual(
        `detail.zone.${zoneId}.row.${rowIndex}.order`,
        row.rowIndex,
        rowIndex,
      );
      const infoRow = info.parsed.rows[rowIndex];
      if (infoRow.baseDetailId > 0) zoneDetailIds.add(infoRow.baseDetailId);
      const popcounts = row.layerMasks.map(popcountHexMask);
      for (let channelIndex = 0; channelIndex < 4; channelIndex += 1) {
        activeMaskBits[channelIndex] += popcounts[channelIndex];
        if (infoRow.layerDetailIds[channelIndex] > 0) {
          enabledMacroCells[channelIndex] += popcounts[channelIndex];
          zoneDetailIds.add(infoRow.layerDetailIds[channelIndex]);
        }
      }
      const anyMask = popcounts.some((count) => count > 0);
      const anyEnabled = popcounts.some(
        (count, channelIndex) => (
          count > 0 && infoRow.layerDetailIds[channelIndex] > 0
        ),
      );
      if (anyMask) chunksWithLayerMask += 1;
      if (anyEnabled) {
        chunksWithEnabledLayer += 1;
        zoneEnabledChunkCount += 1;
      }
      const allZoneDecalsAvailable = [1, 2, 3, 4].every((channel) => (
        mapDdsDecalKeys.has(`${zoneId}_${channel}`)
      ));
      if (anyMask && !allZoneDecalsAvailable) {
        chunksWithMissingDecalAndMask += 1;
      }
      if (anyEnabled) {
        for (let channel = 1; channel <= 4; channel += 1) {
          const key = `${zoneId}_${channel}`;
          if (mapDdsDecalKeys.has(key)) zoneDecalKeys.add(key);
        }
      }
      const archiveChunk = archiveChunksByRow.get(rowIndex);
      if (
        !archiveChunk
        || canonicalJson(archiveChunk.layerMasks)
          !== canonicalJson(row.layerMasks)
        || archiveChunk.baseDetailId !== infoRow.baseDetailId
        || canonicalJson(archiveChunk.layers.map((layer) => layer.detailId))
          !== canonicalJson(infoRow.layerDetailIds)
      ) {
        layerMaskArchiveMismatches += 1;
      }
    }
    directEnabledByZone.set(zoneId, zoneEnabledChunkCount);
    directDecalKeysByZone.set(zoneId, [...zoneDecalKeys].sort());
    directDetailIdsByZone.set(zoneId, [...zoneDetailIds].sort(numericSort));
    zoneMaskSummaries.push({
      zoneId,
      layEntries: layEntries.length,
      chunksWithEnabledLayer: zoneEnabledChunkCount,
      detailIds: [...zoneDetailIds].sort(numericSort),
      decalKeys: [...zoneDecalKeys].sort(),
    });
  }

  assertEqual('detail.lay.entryTotal', zoneLayEntryTotal, 3_000);
  assertEqual('detail.lay.archiveMismatches', layerMaskArchiveMismatches, 0);
  assertJsonEqual(
    'detail.lay.activeMaskBits',
    activeMaskBits,
    [52_417, 48_463, 32_969, 13_571],
  );
  assertJsonEqual(
    'detail.lay.enabledCells',
    enabledMacroCells,
    [52_264, 48_096, 32_153, 12_691],
  );
  assertEqual('detail.lay.chunksWithMask', chunksWithLayerMask, 1_700);
  assertEqual('detail.lay.chunksEnabled', chunksWithEnabledLayer, 1_663);
  assertEqual(
    'detail.lay.chunksMissingDecalAndMask',
    chunksWithMissingDecalAndMask,
    0,
  );
  assertJsonEqual(
    'detail.archive.summaryReconciliation',
    {
      zones: clientDetailArchive.summary.zones,
      infoEntries: clientDetailArchive.summary.infoEntries,
      infoRows: clientDetailArchive.summary.infoRows,
      infoFields: clientDetailArchive.summary.infoFields,
      detailTextures: clientDetailArchive.summary.detailTextures,
      referencedDetailTextures:
        clientDetailArchive.summary.referencedDetailTextures,
      unreferencedDetailTextures:
        clientDetailArchive.summary.unreferencedDetailTextures,
      baseDetailNonZeroFields:
        clientDetailArchive.summary.baseDetailNonZeroFields,
      layerDetailNonZeroFields:
        clientDetailArchive.summary.layerDetailNonZeroFields,
      activeMaskBitsByChannel:
        clientDetailArchive.summary.activeMaskBitsByChannel,
      enabledMacroCellsByChannel:
        clientDetailArchive.summary.enabledMacroCellsByChannel,
      chunksWithLayerMask: clientDetailArchive.summary.chunksWithLayerMask,
      chunksWithEnabledLayer:
        clientDetailArchive.summary.chunksWithEnabledLayer,
    },
    {
      zones: 30,
      infoEntries: 30,
      infoRows: 3_000,
      infoFields: 15_000,
      detailTextures: 268,
      referencedDetailTextures: 137,
      unreferencedDetailTextures: 131,
      baseDetailNonZeroFields: 3_000,
      layerDetailNonZeroFields: [1_724, 1_626, 1_162, 688],
      activeMaskBitsByChannel: [52_417, 48_463, 32_969, 13_571],
      enabledMacroCellsByChannel: [52_264, 48_096, 32_153, 12_691],
      chunksWithLayerMask: 1_700,
      chunksWithEnabledLayer: 1_663,
    },
  );

  const expectedWorldLayouts = {
    199: { detail: 49, decal: 20, lighting: 5, enabled: 364 },
    299: { detail: 77, decal: 20, lighting: 5, enabled: 484 },
    399: { detail: 83, decal: 20, lighting: 5, enabled: 473 },
    410: { detail: 1, decal: 0, lighting: 0, enabled: 0 },
    499: { detail: 1, decal: 0, lighting: 0, enabled: 0 },
    599: { detail: 32, decal: 16, lighting: 4, enabled: 342 },
  };
  const worldLayouts = {};
  for (const worldZoneId of Object.keys(expectedWorldLayouts).sort(numericSort)) {
    const world = WORLDS.get(worldZoneId);
    const layers = world?.clientMap?.baseMapRuntime?.layers
      ?? world?.clientMap?.baseMapLayers
      ?? [];
    const runtimeLayout = clientDetailWorldLayout(layers);
    const sourceZoneIds = layers.map((layer) => String(layer.sourceZoneId));
    const detailIds = new Set();
    const decalKeys = new Set();
    const lightingZoneIds = new Set();
    let enabled = 0;
    for (const zoneId of sourceZoneIds) {
      for (const id of directDetailIdsByZone.get(zoneId) ?? []) {
        detailIds.add(id);
      }
      for (const key of directDecalKeysByZone.get(zoneId) ?? []) {
        decalKeys.add(key);
      }
      if (mapDdsLightingIds.has(zoneId)) lightingZoneIds.add(zoneId);
      enabled += directEnabledByZone.get(zoneId) ?? 0;
    }
    const directStats = {
      detail: detailIds.size,
      decal: decalKeys.size,
      lighting: lightingZoneIds.size,
      enabled,
    };
    const runtimeStats = {
      detail: runtimeLayout.stats.detailTextureCount,
      decal: runtimeLayout.stats.decalTextureCount,
      lighting: runtimeLayout.stats.lightingTextureCount,
      enabled: runtimeLayout.stats.enabledChunkCount,
    };
    assertJsonEqual(
      `detail.world.${worldZoneId}.archiveReconcilesDirect`,
      runtimeStats,
      directStats,
    );
    assertJsonEqual(
      `detail.world.${worldZoneId}.expected`,
      directStats,
      expectedWorldLayouts[worldZoneId],
    );
    worldLayouts[worldZoneId] = {
      sourceZoneIds,
      layerCount: layers.length,
      direct: directStats,
      runtime: runtimeStats,
      currentDetailIds: runtimeLayout.detailTextureIds.length
        ? runtimeLayout.detailTextureIds
        : [],
      currentDecalKeys: runtimeLayout.decalKeys,
      currentLightingZoneIds: runtimeLayout.lightingZoneIds,
    };
  }

  return {
    schema: 1,
    source: 'direct-detailinfo-grs-and-per-zone-lay-recompute',
    info: {
      entries: infoEntries.length,
      rows: detailInfoSummary.rows,
      fields: detailInfoSummary.fields,
      baseNonZero: detailInfoSummary.baseNonZero,
      baseIdCounts: sortedCountObject(detailInfoSummary.baseIds),
      layerNonZero: detailInfoSummary.layerNonZero,
    },
    textures: {
      detailEntries: detailEntries.length,
      referenced: referencedDetailIds.size,
      unreferenced: detailTextureIds.size - referencedDetailIds.size,
      formats: sortedCountObject(detailFormatCounts),
      mapDds: {
        entries: mapDdsEntries.length,
        base: mapDdsBaseIds.length,
        decals: mapDdsDecalKeys.size,
        lighting: mapDdsLightingIds.size,
        formats: sortedCountObject(mapDdsFormatCounts),
      },
      detailHigh: {
        entries: highEntries.size,
        envBytes: highEnv.length,
        envSha256: sha256(highEnv),
        ddsBytes: highDds.length,
        ddsSha256: sha256(highDds),
        ddsHeader: highDdsHeader,
        pngBytes: highPng.length,
        pngSha256: sha256(highPng),
        pngHeader: highPngHeader,
      },
      base410: {
        archiveDdsSha256: sha256(base410DdsFromArchive),
        archivePngSha256: sha256(base410PngFromArchive),
        pngHeader: base410PngHeader,
      },
    },
    masks: {
      zones: zoneMaskSummaries.length,
      layEntries: zoneLayEntryTotal,
      activeMaskBitsByChannel: activeMaskBits,
      enabledMacroCellsByChannel: enabledMacroCells,
      chunksWithLayerMask,
      chunksWithEnabledLayer,
      chunksWithMissingDecalAndMask,
      archiveMismatches: layerMaskArchiveMismatches,
      zonesSummary: zoneMaskSummaries,
    },
    worldLayouts,
    compositeCandidate: CLIENT_DETAIL_CANDIDATE_COMPOSITE,
    staticBoundary: {
      binaryConfirmed: [
        'four layer-mask channels and 64 macro cells per chunk',
        'detailinfo field ordering and 3000 chunk rows',
        'DDS entries, dimensions, mip counts, and FourCC families',
        'material slot/wrapper structure and runtime shader implementation',
      ],
      unresolved: {
        'E136-R02':
          'Exact original fixed-function ColorOp/AlphaOp composition after the per-layer texture stages',
        'E136-R03':
          'Complete fixed-function material/NIF state including specular, emissive, glossiness, applyMode, stencil, z-buffer, and vertex-color behavior',
      },
    },
  };
}

const detailDirect = directDetailClosure();

function sharedSeamBoundary(left, right, tolerance = 0.5) {
  if (
    Math.abs(left.maxX - right.minX) <= tolerance
    || Math.abs(right.maxX - left.minX) <= tolerance
  ) {
    const coordinate = Math.abs(left.maxX - right.minX) <= tolerance
      ? left.maxX
      : right.maxX;
    const from = Math.max(left.minY, right.minY);
    const to = Math.min(left.maxY, right.maxY);
    if (to - from > tolerance) {
      return { axis: 'x', coordinate, segment: [from, to] };
    }
  }
  if (
    Math.abs(left.maxY - right.minY) <= tolerance
    || Math.abs(right.maxY - left.minY) <= tolerance
  ) {
    const coordinate = Math.abs(left.maxY - right.minY) <= tolerance
      ? left.maxY
      : right.maxY;
    const from = Math.max(left.minX, right.minX);
    const to = Math.min(left.maxX, right.maxX);
    if (to - from > tolerance) {
      return { axis: 'y', coordinate, segment: [from, to] };
    }
  }
  return null;
}

function sharedSeamSampleRows(from, to, count) {
  const first = Math.ceil(from);
  const last = Math.floor(to);
  const stride = Math.max(1, Math.floor((last - first + 1) / count));
  const rows = [];
  for (let value = first; value <= last; value += stride) rows.push(value);
  return rows;
}

function sharedSeamRgbDifference(left, leftIndex, right, rightIndex) {
  const leftOffset = leftIndex * 4;
  const rightOffset = rightIndex * 4;
  return (
    Math.abs(left.data[leftOffset] - right.data[rightOffset])
    + Math.abs(left.data[leftOffset + 1] - right.data[rightOffset + 1])
    + Math.abs(left.data[leftOffset + 2] - right.data[rightOffset + 2])
  ) / 3;
}

function directBase410AndSeamClosure() {
  const ddsBuffer = fs.readFileSync(INPUT_SPECS.base410Dds.filePath);
  const pngBuffer = fs.readFileSync(INPUT_SPECS.base410Png.filePath);
  const dds = decodeClientDds(ddsBuffer, INPUT_SPECS.base410Dds.logicalPath);
  const png = decodePng(pngBuffer);
  assertEqual('base410.width', dds.width, 1024);
  assertEqual('base410.height', dds.height, 1024);
  assertEqual('base410.png.width', png.width, 1024);
  assertEqual('base410.png.height', png.height, 1024);
  assertEqual('base410.fourCC', dds.fourCC, 'DXT1');
  assertEqual('base410.mips', dds.mipMapCount, 11);
  const totalPixels = dds.width * dds.height;
  assertEqual('base410.png.dataLength', png.data.length, totalPixels * 4);
  let exactRgbPixels = 0;
  let rgbAbsoluteDifferenceSum = 0;
  let maxRgbChannelDifference = 0;
  let alphaAbsoluteDifferenceSum = 0;
  let maxAlphaDifference = 0;
  for (let pixel = 0; pixel < totalPixels; pixel += 1) {
    let rgbEqual = true;
    for (let channel = 0; channel < 3; channel += 1) {
      const offset = pixel * 4 + channel;
      const difference = Math.abs(dds.rgba[offset] - png.data[offset]);
      if (difference !== 0) rgbEqual = false;
      rgbAbsoluteDifferenceSum += difference;
      maxRgbChannelDifference = Math.max(
        maxRgbChannelDifference,
        difference,
      );
    }
    if (rgbEqual) exactRgbPixels += 1;
    const alphaDifference = Math.abs(
      dds.rgba[pixel * 4 + 3] - png.data[pixel * 4 + 3],
    );
    alphaAbsoluteDifferenceSum += alphaDifference;
    maxAlphaDifference = Math.max(maxAlphaDifference, alphaDifference);
  }
  const exactRgbRatio = exactRgbPixels / totalPixels;
  const meanAbsoluteRgbDifference =
    rgbAbsoluteDifferenceSum / (totalPixels * 3);
  const rendererSource = sourceTexts.get('gayax-web/public/world-renderer.js');
  const clientMapSource = sourceTexts.get('gayax-web/src/client-map.js');
  const rendererAcceptsPng = rendererSource.includes('base\\d{3}\\.png');
  const rendererAcceptsDds = rendererSource.includes('base\\d{3}\\.dds');
  const apiExposesDds = clientMapSource.includes('base${map.id}.dds');
  const aligned = rendererAcceptsPng && rendererAcceptsDds && apiExposesDds;
  assertEqual('base410.exactRgbPixels', exactRgbPixels, 4_672);
  assertEqual('base410.exactRgbRatio', exactRgbRatio, 0.00445556640625);
  assertEqual(
    'base410.exactRgbPercent',
    (exactRgbPixels / totalPixels) * 100,
    0.445556640625,
  );
  assertApprox(
    'base410.meanAbsoluteRgbDifference',
    meanAbsoluteRgbDifference,
    2.530264218648275,
    1e-12,
  );
  assertEqual('base410.maxRgbChannelDifference', maxRgbChannelDifference, 101);
  assertEqual(
    'base410.alphaAbsoluteDifferenceSum',
    alphaAbsoluteDifferenceSum,
    0,
  );
  assertEqual('base410.maxAlphaDifference', maxAlphaDifference, 0);
  assertEqual('base410.rendererAcceptsPng', rendererAcceptsPng, true);
  assertEqual('base410.rendererAcceptsDds', rendererAcceptsDds, false);
  assertEqual('base410.apiExposesDds', apiExposesDds, true);
  assertEqual('base410.aligned', aligned, false);

  const mapArchive410 = clientMapArchive.maps.find(
    (map) => String(map.id) === '410',
  );
  assertEqual(
    'base410.archiveMapDdsHash',
    mapArchive410.baseDds.file.sha256,
    INPUT_SPECS.base410Dds.sha256,
  );
  assertEqual(
    'base410.archiveMapPngHash',
    mapArchive410.basePng.file.sha256,
    INPUT_SPECS.base410Png.sha256,
  );

  const mapsById = new Map(
    clientMapArchive.maps.map((map) => [String(map.id), map]),
  );
  const decodedMapCache = new Map();
  function decodedMap(zoneId) {
    const id = String(zoneId);
    if (decodedMapCache.has(id)) return decodedMapCache.get(id);
    const record = mapsById.get(id);
    const decoded = decodePng(
      fs.readFileSync(path.join(projectRoot, record.basePng.file.path)),
    );
    decodedMapCache.set(id, decoded);
    return decoded;
  }
  function inspectSeam(worldZoneId, leftLayer, rightLayer, boundary) {
    const leftId = String(leftLayer.sourceZoneId);
    const rightId = String(rightLayer.sourceZoneId);
    const left = decodedMap(leftId);
    const right = decodedMap(rightId);
    const leftLayerRect = leftLayer.rect;
    const rightLayerRect = rightLayer.rect;
    const seamValues = [];
    const leftBaseline = [];
    const rightBaseline = [];
    if (boundary.axis === 'x') {
      const rows = sharedSeamSampleRows(
        boundary.segment[0],
        boundary.segment[1],
        128,
      );
      for (const worldY of rows) {
        const leftY = Math.max(
          0,
          Math.min(
            left.height - 1,
            Math.round(
              ((worldY - leftLayerRect.minY)
                / (leftLayerRect.maxY - leftLayerRect.minY))
                * (left.height - 1),
            ),
          ),
        );
        const rightY = Math.max(
          0,
          Math.min(
            right.height - 1,
            Math.round(
              ((worldY - rightLayerRect.minY)
                / (rightLayerRect.maxY - rightLayerRect.minY))
                * (right.height - 1),
            ),
          ),
        );
        seamValues.push(sharedSeamRgbDifference(
          left,
          leftY * left.width + left.width - 1,
          right,
          rightY * right.width,
        ));
        leftBaseline.push(sharedSeamRgbDifference(
          left,
          leftY * left.width + left.width - 8,
          left,
          leftY * left.width + left.width - 1,
        ));
        rightBaseline.push(sharedSeamRgbDifference(
          right,
          rightY * right.width,
          right,
          rightY * right.width + 7,
        ));
      }
    } else {
      const columns = sharedSeamSampleRows(
        boundary.segment[0],
        boundary.segment[1],
        128,
      );
      for (const worldX of columns) {
        const leftX = Math.max(
          0,
          Math.min(
            left.width - 1,
            Math.round(
              ((worldX - leftLayerRect.minX)
                / (leftLayerRect.maxX - leftLayerRect.minX))
                * (left.width - 1),
            ),
          ),
        );
        const rightX = Math.max(
          0,
          Math.min(
            right.width - 1,
            Math.round(
              ((worldX - rightLayerRect.minX)
                / (rightLayerRect.maxX - rightLayerRect.minX))
                * (right.width - 1),
            ),
          ),
        );
        seamValues.push(sharedSeamRgbDifference(
          left,
          (left.height - 1) * left.width + leftX,
          right,
          rightX,
        ));
        leftBaseline.push(sharedSeamRgbDifference(
          left,
          (left.height - 8) * left.width + leftX,
          left,
          (left.height - 1) * left.width + leftX,
        ));
        rightBaseline.push(sharedSeamRgbDifference(
          right,
          rightX,
          right,
          7 * right.width + rightX,
        ));
      }
    }
    const seamMean = seamValues.reduce(
      (sumValue, value) => sumValue + value,
      0,
    ) / seamValues.length;
    const baselines = [...leftBaseline, ...rightBaseline];
    const baselineMean = baselines.reduce(
      (sumValue, value) => sumValue + value,
      0,
    ) / baselines.length;
    const mismatchRatio = seamMean / Math.max(1, baselineMean);
    return {
      worldZoneId: String(worldZoneId),
      layers: [leftId, rightId],
      axis: boundary.axis,
      coordinate: boundary.coordinate,
      segment: boundary.segment,
      samples: seamValues.length,
      rawSeamMeanAbsRgb: round(seamMean, 2),
      rawSeamMaxAbsRgb: round(Math.max(...seamValues), 2),
      nearbyEdgeGradientMeanAbsRgb: round(baselineMean, 2),
      mismatchRatio: round(mismatchRatio, 2),
      highContrast: mismatchRatio >= 2,
    };
  }
  function collectSeams(worlds) {
    const seams = [];
    for (const world of worlds) {
      for (let left = 0; left < world.layers.length; left += 1) {
        for (let right = left + 1; right < world.layers.length; right += 1) {
          const boundary = sharedSeamBoundary(
            world.layers[left].rect,
            world.layers[right].rect,
          );
          if (!boundary) continue;
          seams.push(inspectSeam(
            world.worldZoneId,
            world.layers[left],
            world.layers[right],
            boundary,
          ));
        }
      }
    }
    return seams;
  }
  function summarizeSeams(seams) {
    const ratios = seams.map((seam) => seam.mismatchRatio).sort(numericSort);
    return {
      seams: seams.length,
      worlds: new Set(seams.map((seam) => seam.worldZoneId)).size,
      highContrast: seams.filter((seam) => seam.highContrast).length,
      maximum: ratios.at(-1) ?? 0,
      median: ratios[Math.floor(ratios.length / 2)] ?? 0,
    };
  }
  const legacyWorlds = clientMapArchive.worldBaseMaps.map((world) => ({
    worldZoneId: String(world.worldZoneId),
    layers: world.layers.map((layer) => ({
      sourceZoneId: String(layer.sourceZoneId),
      rect: { ...layer.worldRect },
    })),
  }));
  const legacySeams = collectSeams(legacyWorlds);
  const legacySummary = summarizeSeams(legacySeams);
  assertJsonEqual(
    'seams.legacy.summary',
    legacySummary,
    {
      seams: 29,
      worlds: 5,
      highContrast: 11,
      maximum: 21.95,
      median: 1.39,
    },
  );

  const canonical499World = legacyWorlds.find(
    (world) => world.worldZoneId === '499',
  );
  const canonicalWorlds = legacyWorlds.map((world) => (
    world.worldZoneId === '499'
      ? {
          ...world,
          layers: [
            ...world.layers,
            {
              sourceZoneId: '410',
              rect: {
                minX: 10000,
                minY: 12000,
                maxX: 15000,
                maxY: 17000,
              },
            },
          ],
        }
      : world
  ));
  const canonicalSeams = collectSeams(canonicalWorlds);
  const canonicalSummary = summarizeSeams(canonicalSeams);
  assertJsonEqual(
    'seams.canonical499.summary',
    canonicalSummary,
    {
      seams: 32,
      worlds: 5,
      highContrast: 12,
      maximum: 21.95,
      median: 1.39,
    },
  );
  const legacyKeys = new Set(
    legacySeams.map((seam) => (
      `${seam.worldZoneId}:${seam.layers.join('/')}:${seam.axis}:${seam.coordinate}`
    )),
  );
  const newCanonicalSeams = canonicalSeams.filter((seam) => (
    !legacyKeys.has(
      `${seam.worldZoneId}:${seam.layers.join('/')}:${seam.axis}:${seam.coordinate}`,
    )
  ));
  assertJsonEqual(
    'seams.canonical499.added',
    newCanonicalSeams.map((seam) => ({
      layers: seam.layers,
      axis: seam.axis,
      coordinate: seam.coordinate,
      segment: seam.segment,
      samples: seam.samples,
      rawSeamMeanAbsRgb: seam.rawSeamMeanAbsRgb,
      rawSeamMaxAbsRgb: seam.rawSeamMaxAbsRgb,
      nearbyEdgeGradientMeanAbsRgb: seam.nearbyEdgeGradientMeanAbsRgb,
      mismatchRatio: seam.mismatchRatio,
    })),
    [
      {
        layers: ['400', '410'],
        axis: 'y',
        coordinate: 12000,
        segment: [10000, 15000],
        samples: 129,
        rawSeamMeanAbsRgb: 3.6,
        rawSeamMaxAbsRgb: 15.33,
        nearbyEdgeGradientMeanAbsRgb: 7.58,
        mismatchRatio: 0.48,
      },
      {
        layers: ['403', '410'],
        axis: 'x',
        coordinate: 10000,
        segment: [12000, 15000],
        samples: 131,
        rawSeamMeanAbsRgb: 5.06,
        rawSeamMaxAbsRgb: 20.67,
        nearbyEdgeGradientMeanAbsRgb: 8.01,
        mismatchRatio: 0.63,
      },
      {
        layers: ['407', '410'],
        axis: 'x',
        coordinate: 15000,
        segment: [12000, 14500],
        samples: 132,
        rawSeamMeanAbsRgb: 18.01,
        rawSeamMaxAbsRgb: 57.67,
        nearbyEdgeGradientMeanAbsRgb: 7.65,
        mismatchRatio: 2.35,
      },
    ],
  );
  assertEqual(
    'seams.canonical499.highContrastAdded',
    newCanonicalSeams.filter((seam) => seam.highContrast).length,
    1,
  );
  assertEqual(
    'seams.canonical499.407To410Ratio',
    newCanonicalSeams.find((seam) => (
      seam.layers[0] === '407' && seam.layers[1] === '410'
    )).mismatchRatio,
    2.35,
  );

  return {
    schema: 1,
    source: 'direct-base410-dds-png-and-map-seam-recompute',
    base410: {
      dimensions: { width: 1024, height: 1024 },
      dds: {
        bytes: ddsBuffer.length,
        sha256: sha256(ddsBuffer),
        fourCC: dds.fourCC,
        mipMapCount: dds.mipMapCount,
      },
      png: {
        bytes: pngBuffer.length,
        sha256: sha256(pngBuffer),
        channels: png.channels,
        hasAlphaMetadata: png.hasAlphaMetadata,
      },
      comparison: {
        exactRgbPixels,
        totalPixels,
        exactRgbRatio,
        exactRgbPercent: (exactRgbPixels / totalPixels) * 100,
        meanAbsoluteRgbDifference,
        maxRgbChannelDifference,
        alphaAbsoluteDifferenceSum,
        maxAlphaDifference,
      },
      runtimeAlignment: {
        rendererAcceptsPng,
        rendererAcceptsDds,
        apiExposesDds,
        aligned,
      },
    },
    legs: {
      legacy: {
        worldIds: legacyWorlds.map((world) => world.worldZoneId),
        summary: legacySummary,
        seams: legacySeams,
      },
      canonical499: {
        addedWorldRect: canonical499World ? {
          minX: 10000,
          minY: 12000,
          maxX: 15000,
          maxY: 17000,
        } : null,
        summary: canonicalSummary,
        addedSeams: newCanonicalSeams,
        seams: canonicalSeams,
      },
    },
    decision: {
      '400/410': 'below-contrast-threshold',
      '403/410': 'below-contrast-threshold',
      '407/410': 'high-contrast-needs-static-composition-decision',
      residual: 'E136-R05',
    },
  };
}

const base410AndSeamDirect = directBase410AndSeamClosure();

const SELECTOR_NEIGHBOR_OFFSETS = Object.freeze([
  [0, 0],
  [0, 1], [1, 0], [0, -1], [-1, 0],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 0], [0, 2], [0, -2], [-2, 0],
  [2, 1], [2, -1], [1, 2], [-1, 2],
  [1, -2], [-1, -2], [-2, 1], [-2, -1],
  [3, 0], [-3, 0], [0, 3], [0, -3],
  [1, 3], [-1, 3], [1, -3], [-1, -3],
  [3, 1], [-3, 1], [3, -1], [-3, -1],
  [2, 2], [2, -2], [-2, 2], [-2, -2],
]);

const SELECTOR_PARENT_CLUSTERS = Object.freeze([
  Object.freeze({
    id: 199,
    sourceRegionIds: [100, 101, 102, 103, 104],
    activeInteriorIds: [120, 121, 122, 131],
    activeOverlayIds: [],
  }),
  Object.freeze({
    id: 299,
    sourceRegionIds: [200, 201, 202, 203, 204],
    activeInteriorIds: [220, 221, 222],
    activeOverlayIds: [],
  }),
  Object.freeze({
    id: 399,
    sourceRegionIds: [300, 301, 302, 303, 304],
    activeInteriorIds: [320, 321, 322],
    activeOverlayIds: [],
  }),
  Object.freeze({
    id: 499,
    sourceRegionIds: [400, 401, 402, 403, 404, 405, 406, 407, 408, 409],
    activeInteriorIds: [],
    activeOverlayIds: [410],
  }),
  Object.freeze({
    id: 599,
    sourceRegionIds: [500, 501, 502, 503],
    activeInteriorIds: [520],
    activeOverlayIds: [],
  }),
]);

function locatePeBytes(buffer, virtualAddress, size, assertionPrefix) {
  assertEqual(
    `${assertionPrefix}.mz`,
    buffer.subarray(0, 2).toString('ascii'),
    'MZ',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual(
    `${assertionPrefix}.signature`,
    buffer.subarray(peOffset, peOffset + 4).toString('ascii'),
    'PE\0\0',
  );
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const imageBase = buffer.readUInt32LE(peOffset + 24 + 28);
  const sectionTable = peOffset + 24 + optionalHeaderSize;
  const rva = virtualAddress - imageBase;
  for (let index = 0; index < sectionCount; index += 1) {
    const base = sectionTable + index * 40;
    const virtualSize = buffer.readUInt32LE(base + 8);
    const sectionVirtualAddress = buffer.readUInt32LE(base + 12);
    const rawSize = buffer.readUInt32LE(base + 16);
    const rawPointer = buffer.readUInt32LE(base + 20);
    const span = Math.max(virtualSize, rawSize);
    if (
      rva >= sectionVirtualAddress
      && rva < sectionVirtualAddress + span
    ) {
      const rawOffset = rawPointer + rva - sectionVirtualAddress;
      return {
        peOffset,
        sectionCount,
        imageBase,
        rawOffset,
        bytes: buffer.subarray(rawOffset, rawOffset + size),
      };
    }
  }
  throw new Error(`${assertionPrefix}: no PE section maps ${hex(virtualAddress)}`);
}

function parseSelectorZonesBuffer(buffer) {
  const text = new TextDecoder('gbk').decode(buffer).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const records = [];
  let cursor = 0;
  while (cursor < lines.length) {
    if (!lines[cursor].trim()) {
      cursor += 1;
      continue;
    }
    const idLine = lines[cursor];
    if (!/^#\d+$/.test(idLine)) {
      throw new Error(`selector zones header ${cursor + 1}: ${idLine}`);
    }
    const id = Number(idLine.slice(1));
    const name = (lines[cursor + 1] ?? '').trim();
    const flagLine = (lines[cursor + 2] ?? '').trim();
    const typeLine = (lines[cursor + 3] ?? '').trim();
    const [xMin, yMin] = (lines[cursor + 4] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const [width, height] = (lines[cursor + 5] ?? '')
      .trim()
      .split(/\s+/)
      .map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    const typeBits = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
    if (
      !Number.isInteger(id)
      || ![xMin, yMin, width, height].every(Number.isInteger)
      || !typeBits.has(type)
    ) {
      throw new Error(`selector zones row ${records.length} parse failure`);
    }
    const runtimeFlags =
      (flagLine[0] === '1' ? 1 : 0)
      | typeBits.get(type)
      | (flagLine[2] === '1' ? 8 : 0);
    records.push({
      order: records.length,
      id,
      name,
      flagLine,
      typeLine,
      type,
      runtimeFlags,
      xMin,
      yMin,
      width,
      height,
      xMaxExclusive: xMin + width,
      yMaxExclusive: yMin + height,
      selectorEligible: (runtimeFlags & 2) !== 0,
    });
    cursor += 6;
  }
  return records;
}

function resolveSelectorPosition(records, chunkX, chunkY) {
  for (const record of records) {
    if ((record.runtimeFlags & 2) === 0) continue;
    if (
      chunkX >= record.xMin
      && chunkX < record.xMaxExclusive
      && chunkY >= record.yMin
      && chunkY < record.yMaxExclusive
    ) {
      return record.id;
    }
  }
  return 0;
}

function selectorRectFromBounds(bounds) {
  const xMin = bounds.minX / 500 + 1000;
  const yMin = bounds.minY / 500 + 1000;
  const width = bounds.width / 500;
  const height = bounds.height / 500;
  return {
    xMin,
    yMin,
    width,
    height,
    xMaxExclusive: xMin + width,
    yMaxExclusive: yMin + height,
  };
}

function directSelectorAndNeighborClosure() {
  const clientBinary = fs.readFileSync(INPUT_SPECS.clientBinary.filePath);
  const neighborExtraction = locatePeBytes(
    clientBinary,
    0x0080_8198,
    296,
    'selector.pe.neighborTable',
  );
  assertEqual(
    'selector.neighborTable.rawOffset',
    neighborExtraction.rawOffset,
    0x408198,
  );
  assertEqual('selector.pe.imageBase', neighborExtraction.imageBase, 0x0040_0000);
  const neighborTableSha256 = sha256(neighborExtraction.bytes);
  assertEqual(
    'selector.neighborTable.sha256',
    neighborTableSha256,
    'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235',
  );
  const neighborOffsets = Array.from({ length: 37 }, (_, index) => [
    neighborExtraction.bytes.readInt32LE(index * 8),
    neighborExtraction.bytes.readInt32LE(index * 8 + 4),
  ]);
  assertJsonEqual(
    'selector.neighborTable.offsets',
    neighborOffsets,
    SELECTOR_NEIGHBOR_OFFSETS,
  );

  const langPackage = verifiedGrsBuffer('lang936Grs');
  assertEqual('selector.langGrs.version', langPackage.index.version, 0);
  assertEqual('selector.langGrs.root', langPackage.index.root, '/lang/936');
  assertEqual(
    'selector.langGrs.rootHash',
    langPackage.index.rootHash.toString('hex'),
    'e55e95c1083baa778ef009838e76cefe',
  );
  assertEqual('selector.langGrs.entries', langPackage.index.entries.length, 8);
  const zonesEntry = langPackage.index.entries.find(
    (entry) => entry.name.toLowerCase() === '/zones.txt',
  );
  check('selector.langGrs.zonesEntry', Boolean(zonesEntry), '/zones.txt');
  const decodedZonesBytes = decodeGrsEntry(
    langPackage.buffer,
    langPackage.index,
    zonesEntry,
  );
  const extractedZonesBytes = fs.readFileSync(INPUT_SPECS.zonesText.filePath);
  assertEqual('selector.zonesGrs.bytes', decodedZonesBytes.length, 2_090);
  assertEqual(
    'selector.zonesGrs.sha256',
    sha256(decodedZonesBytes),
    inputArtifacts.zonesText.sha256,
  );
  assertEqual(
    'selector.zonesGrs.matchesExtracted',
    decodedZonesBytes.equals(extractedZonesBytes),
    true,
  );

  const selectorRecords = parseSelectorZonesBuffer(decodedZonesBytes);
  assertEqual('selector.records.count', selectorRecords.length, 49);
  assertEqual(
    'selector.records.uniqueIds',
    new Set(selectorRecords.map((record) => record.id)).size,
    49,
  );
  assertEqual(
    'selector.records.bit1Pass',
    selectorRecords.filter((record) => (record.runtimeFlags & 2) !== 0).length,
    36,
  );
  assertEqual(
    'selector.records.bit2Pass',
    selectorRecords.filter((record) => (record.runtimeFlags & 4) !== 0).length,
    46,
  );
  const selector599 = selectorRecords.find((record) => record.id === 599);
  check('selector.records.zone599', Boolean(selector599), 'zone 599');
  assertEqual('selector.zone599.order', selector599.order, 48);
  assertEqual('selector.zone599.runtimeFlags', selector599.runtimeFlags, 6);
  assertEqual(
    'selector.zone599.eligible',
    selector599.selectorEligible,
    true,
  );
  const rawRect599 = {
    xMin: selector599.xMin,
    yMin: selector599.yMin,
    width: selector599.width,
    height: selector599.height,
    xMaxExclusive: selector599.xMaxExclusive,
    yMaxExclusive: selector599.yMaxExclusive,
  };
  assertJsonEqual(
    'selector.zone599.rawRect',
    rawRect599,
    {
      xMin: 960,
      yMin: 1006,
      width: 20,
      height: 20,
      xMaxExclusive: 980,
      yMaxExclusive: 1026,
    },
  );

  const zoneDataById = new Map(
    contentArchive.zoneData.map((row) => [Number(row.zoneId), row]),
  );
  const zone599Data = zoneDataById.get(599);
  check('selector.zoneData.zone599', Boolean(zone599Data), 'zoneData 599');
  const correctedRect599 = selectorRectFromBounds(zone599Data.bounds);
  assertJsonEqual(
    'selector.zone599.correctedRect',
    correctedRect599,
    {
      xMin: 960,
      yMin: 996,
      width: 20,
      height: 20,
      xMaxExclusive: 980,
      yMaxExclusive: 1016,
    },
  );
  assertEqual(
    'selector.zone599.yShiftChunks',
    rawRect599.yMin - correctedRect599.yMin,
    10,
  );

  function countSelectorCells(rect) {
    const counts = new Map();
    for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
      for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
        const resolved = resolveSelectorPosition(selectorRecords, x, y);
        increment(counts, resolved);
      }
    }
    return sortedCountObject(counts);
  }
  const rawRectCounts599 = countSelectorCells(rawRect599);
  const correctedRectCounts599 = countSelectorCells(correctedRect599);
  assertJsonEqual(
    'selector.zone599.rawRectMappedCounts',
    rawRectCounts599,
    { 500: 100, 501: 100, 599: 200 },
  );
  assertJsonEqual(
    'selector.zone599.correctedRectMappedCounts',
    correctedRectCounts599,
    { 500: 100, 501: 100, 502: 100, 503: 100 },
  );
  assertEqual(
    'selector.zone599.correctedTargetWins',
    correctedRectCounts599[599] ?? 0,
    0,
  );

  const selectorProbes = [
    [599, 960, 996],
    [599, 960, 1005],
    [599, 960, 1006],
    [599, 960, 1013],
    [599, 960, 1016],
  ].map(([zoneId, chunkX, chunkY]) => ({
    zoneId,
    chunkX,
    chunkY,
    directResolved: resolveSelectorPosition(
      selectorRecords,
      chunkX,
      chunkY,
    ),
  }));
  assertJsonEqual(
    'selector.zone599.probes',
    selectorProbes.map((probe) => probe.directResolved),
    [502, 502, 500, 500, 599],
  );

  let neighborQueriesResolving599 = 0;
  const currentChunksTouching599 = new Set();
  const unique599Targets = new Set();
  const neighborQueriesByCurrentY = new Map();
  for (
    let y = correctedRect599.yMin;
    y < correctedRect599.yMaxExclusive;
    y += 1
  ) {
    for (
      let x = correctedRect599.xMin;
      x < correctedRect599.xMaxExclusive;
      x += 1
    ) {
      for (const [dx, dy] of neighborOffsets) {
        const targetX = x + dx;
        const targetY = y + dy;
        if (
          resolveSelectorPosition(selectorRecords, targetX, targetY) !== 599
        ) {
          continue;
        }
        neighborQueriesResolving599 += 1;
        increment(neighborQueriesByCurrentY, y);
        currentChunksTouching599.add(`${x},${y}`);
        unique599Targets.add(`${targetX},${targetY}`);
      }
    }
  }
  const unique599TargetPoints = [...unique599Targets]
    .map((coordinate) => coordinate.split(',').map(Number))
    .sort((left, right) => left[1] - right[1] || left[0] - right[0]);
  const unique599TargetRows = [...new Set(
    unique599TargetPoints.map(([, y]) => y),
  )].map((y) => {
    const points = unique599TargetPoints.filter(([, pointY]) => pointY === y);
    return {
      y,
      xMin: Math.min(...points.map(([x]) => x)),
      xMax: Math.max(...points.map(([x]) => x)),
      count: points.length,
    };
  });
  assertEqual(
    'selector.neighborOffsets.count',
    neighborOffsets.length,
    37,
  );
  assertEqual(
    'selector.neighborScan.queriesResolving599',
    neighborQueriesResolving599,
    490,
  );
  assertEqual(
    'selector.neighborScan.currentChunks',
    currentChunksTouching599.size,
    60,
  );
  assertEqual(
    'selector.neighborScan.uniqueTargets',
    unique599Targets.size,
    60,
  );
  assertJsonEqual(
    'selector.neighborScan.targetRows',
    unique599TargetRows,
    [
      { y: 1016, xMin: 960, xMax: 979, count: 20 },
      { y: 1017, xMin: 960, xMax: 979, count: 20 },
      { y: 1018, xMin: 960, xMax: 979, count: 20 },
    ],
  );
  assertJsonEqual(
    'selector.neighborScan.queriesByCurrentY',
    sortedCountObject(neighborQueriesByCurrentY),
    { 1013: 58, 1014: 152, 1015: 280 },
  );

  const regionRows = [];
  const totalRegion = {
    chunks: 0,
    mapped: 0,
    unmapped: 0,
    neighborRecovered: 0,
    neighborEmpty: 0,
    foreignHits: 0,
  };
  for (const cluster of SELECTOR_PARENT_CLUSTERS) {
    const parentData = zoneDataById.get(cluster.id);
    check(
      `selector.region.${cluster.id}.zoneData`,
      Boolean(parentData),
      `parent ${cluster.id}`,
    );
    const rect = selectorRectFromBounds(parentData.bounds);
    const knownZoneIds = new Set([
      ...cluster.sourceRegionIds,
      ...cluster.activeInteriorIds,
      ...cluster.activeOverlayIds,
    ]);
    let mapped = 0;
    let unmapped = 0;
    let neighborRecovered = 0;
    let neighborEmpty = 0;
    let foreignHits = 0;
    let firstForeignHit = null;
    const foreignHitCounts = new Map();
    for (let y = rect.yMin; y < rect.yMaxExclusive; y += 1) {
      for (let x = rect.xMin; x < rect.xMaxExclusive; x += 1) {
        const direct = resolveSelectorPosition(selectorRecords, x, y);
        if (direct !== 0) {
          mapped += 1;
          continue;
        }
        unmapped += 1;
        let neighborResolved = 0;
        for (const [dx, dy] of neighborOffsets) {
          const candidate = resolveSelectorPosition(
            selectorRecords,
            x + dx,
            y + dy,
          );
          if (candidate !== 0) {
            neighborResolved = candidate;
            break;
          }
        }
        if (neighborResolved === 0) {
          neighborEmpty += 1;
          continue;
        }
        neighborRecovered += 1;
        if (!knownZoneIds.has(neighborResolved)) {
          foreignHits += 1;
          increment(foreignHitCounts, neighborResolved);
          if (firstForeignHit === null) {
            firstForeignHit = { x, y, resolved: neighborResolved };
          }
        }
      }
    }
    const row = {
      parentZoneId: cluster.id,
      sourceRegionIds: cluster.sourceRegionIds,
      knownMemberZoneIds: [...knownZoneIds].sort(numericSort),
      chunkRect: rect,
      chunks: rect.width * rect.height,
      mapped,
      unmapped,
      neighborRecovered,
      neighborEmpty,
      foreignHits,
      firstForeignHit,
      foreignHitCounts: sortedCountObject(foreignHitCounts),
    };
    assertJsonEqual(
      `selector.region.${cluster.id}.census`,
      {
        chunks: row.chunks,
        mapped,
        unmapped,
        neighborRecovered,
        neighborEmpty,
        foreignHits,
      },
      {
        199: {
          chunks: 800,
          mapped: 500,
          unmapped: 300,
          neighborRecovered: 132,
          neighborEmpty: 168,
          foreignHits: 0,
        },
        299: {
          chunks: 960,
          mapped: 500,
          unmapped: 460,
          neighborRecovered: 279,
          neighborEmpty: 181,
          foreignHits: 31,
        },
        399: {
          chunks: 800,
          mapped: 500,
          unmapped: 300,
          neighborRecovered: 198,
          neighborEmpty: 102,
          foreignHits: 0,
        },
        499: {
          chunks: 2_200,
          mapped: 1_100,
          unmapped: 1_100,
          neighborRecovered: 445,
          neighborEmpty: 655,
          foreignHits: 0,
        },
        599: {
          chunks: 400,
          mapped: 400,
          unmapped: 0,
          neighborRecovered: 0,
          neighborEmpty: 0,
          foreignHits: 0,
        },
      }[cluster.id],
    );
    regionRows.push(row);
    totalRegion.chunks += row.chunks;
    totalRegion.mapped += mapped;
    totalRegion.unmapped += unmapped;
    totalRegion.neighborRecovered += neighborRecovered;
    totalRegion.neighborEmpty += neighborEmpty;
    totalRegion.foreignHits += foreignHits;
  }
  assertJsonEqual(
    'selector.region.total',
    totalRegion,
    {
      chunks: 5_160,
      mapped: 3_000,
      unmapped: 2_160,
      neighborRecovered: 1_054,
      neighborEmpty: 1_106,
      foreignHits: 31,
    },
  );
  const row299 = regionRows.find((row) => row.parentZoneId === 299);
  assertJsonEqual(
    'selector.region.299.firstForeignHit',
    row299.firstForeignHit,
    { x: 1011, y: 1023, resolved: 405 },
  );
  assertJsonEqual(
    'selector.region.299.foreignHitCounts',
    row299.foreignHitCounts,
    { 405: 31 },
  );

  return {
    schema: 1,
    source: 'direct-client-pe-grs-zones-and-zone-data-selector-recompute',
    selectorSource: {
      package: inputArtifacts.lang936Grs,
      entry: zonesEntry.name,
      decodedBytes: decodedZonesBytes.length,
      decodedSha256: sha256(decodedZonesBytes),
      extractedBytes: extractedZonesBytes.length,
      extractedSha256: sha256(extractedZonesBytes),
      byteIdenticalToExtracted: decodedZonesBytes.equals(extractedZonesBytes),
      records: selectorRecords.length,
      bit1Pass: selectorRecords.filter(
        (record) => (record.runtimeFlags & 2) !== 0,
      ).length,
      bit2Pass: selectorRecords.filter(
        (record) => (record.runtimeFlags & 4) !== 0,
      ).length,
      zone599: selector599,
    },
    neighborTable: {
      virtualAddress: hex(0x0080_8198),
      rawOffset: hex(neighborExtraction.rawOffset),
      bytes: neighborExtraction.bytes.length,
      sha256: neighborTableSha256,
      offsets: neighborOffsets,
    },
    zone599: {
      zoneDataBounds: zone599Data.bounds,
      rawDeclaredRect: rawRect599,
      correctedRect: correctedRect599,
      yShiftChunks: 10,
      rawRectMappedCounts: rawRectCounts599,
      correctedRectMappedCounts: correctedRectCounts599,
      probes: selectorProbes,
      neighborScan: {
        scanChunks: 400,
        queriesResolving599: neighborQueriesResolving599,
        currentChunksTouching599: currentChunksTouching599.size,
        uniqueTargetsResolving599: unique599Targets.size,
        uniqueTargetRows: unique599TargetRows,
        queriesByCurrentY: sortedCountObject(neighborQueriesByCurrentY),
        retentionInterpretation:
          'Candidate coordinates only; actual 64-slot occupancy and pending-queue retention remain unproven.',
      },
    },
    regionCensus: {
      rows: regionRows,
      totals: totalRegion,
    },
    residuals: ['E136-R06'],
  };
}

const selectorAndNeighborDirect = directSelectorAndNeighborClosure();

function etcUnresolvedBlockTypes(parsed) {
  const unresolved = [];
  for (const [type, totalCount] of Object.entries(parsed.typeCounts)) {
    const count = parsed.blocks.filter(
      (block) => block.type === type && !block.parsed,
    ).length;
    if (count > 0) unresolved.push({ type, count, totalCount });
  }
  return unresolved.sort((left, right) => left.type.localeCompare(right.type));
}

function etcUvControllerRecords(parsed) {
  return parsed.blocks
    .filter((block) => block.type === 'NiUVController' && block.parsed)
    .map((block) => {
      const target = block.targetRef >= 0
        ? parsed.blocks[block.targetRef]
        : null;
      const data = block.dataRef >= 0 ? parsed.blocks[block.dataRef] : null;
      return {
        blockIndex: block.index,
        nextControllerRef: block.nextControllerRef,
        targetBlockIndex: block.targetRef,
        targetBlockType: target?.type ?? null,
        targetName: target?.name ?? null,
        dataBlockIndex: block.dataRef,
        dataBlockType: data?.type ?? null,
        flags: block.flags,
        frequency: block.frequency,
        phase: block.phase,
        startTime: block.startTime,
        endTime: block.endTime,
        uvFlags: block.uvFlags,
        keyGroupCount: data?.keyGroupCount ?? null,
        nonEmptyKeyGroupCount: data?.nonEmptyKeyGroupCount ?? null,
        totalKeyCount: data?.totalKeyCount ?? null,
      };
    })
    .sort((left, right) => left.blockIndex - right.blockIndex);
}

function countDirectEtcGeometry(geometry, uvSetIndex) {
  const invalidVertices = new Set(
    geometry.invalidPositionVertexIndices ?? [],
  );
  const uvSet = geometry.uvSets[uvSetIndex] ?? geometry.uvSets[0] ?? null;
  for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
    if (geometry.hasNormals) {
      const offset = vertex * 3;
      if (
        !Number.isFinite(geometry.normals[offset])
        || !Number.isFinite(geometry.normals[offset + 1])
        || !Number.isFinite(geometry.normals[offset + 2])
      ) {
        invalidVertices.add(vertex);
      }
    }
    if (uvSet) {
      const offset = vertex * 2;
      if (
        !Number.isFinite(uvSet[offset])
        || !Number.isFinite(uvSet[offset + 1])
      ) {
        invalidVertices.add(vertex);
      }
    }
  }
  const keptTriangles = [];
  let droppedTriangles = 0;
  for (
    let triangle = 0;
    triangle < geometry.triangleCount;
    triangle += 1
  ) {
    const offset = triangle * 3;
    const a = geometry.indices[offset];
    const b = geometry.indices[offset + 1];
    const c = geometry.indices[offset + 2];
    if (
      invalidVertices.has(a)
      || invalidVertices.has(b)
      || invalidVertices.has(c)
    ) {
      droppedTriangles += 1;
      continue;
    }
    keptTriangles.push(a, b, c);
  }
  if (keptTriangles.length === 0) {
    return {
      skipped: true,
      skippedReason: 'no-valid-triangles',
      outputVertexCount: 0,
      outputTriangleCount: 0,
      droppedTriangles,
      droppedVertices: invalidVertices.size,
    };
  }
  const usedVertices = new Set(keptTriangles);
  let outputVertexCount = 0;
  for (const vertex of usedVertices) {
    if (!invalidVertices.has(vertex)) outputVertexCount += 1;
  }
  return {
    skipped: false,
    skippedReason: null,
    outputVertexCount,
    outputTriangleCount: keptTriangles.length / 3,
    droppedTriangles,
    droppedVertices: geometry.vertexCount - outputVertexCount,
  };
}

function countDirectEtcZoneScene(parsed, textureKeys) {
  const lods = collectSceneLods(parsed);
  const sourceTextureFiles = [...new Set(
    parsed.sourceTextures
      .filter((texture) => texture.parsed && texture.sourceFileName)
      .map((texture) => (
        textureIdFromSourceFile(texture.sourceFileName).pngFileName.toLowerCase()
      )),
  )].sort();
  const usedTextures = new Set();
  const skippedByReason = new Map();
  let sourceShapes = 0;
  let sourceTriShapeCount = 0;
  let sourceTriStripsCount = 0;
  let sourceTexturedShapes = 0;
  let sourceResolvedShapes = 0;
  let rawVertices = 0;
  let rawTriangles = 0;
  let primitiveCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  for (const lod of lods) {
    for (const shape of lod.shapes) {
      sourceShapes += 1;
      const blockType = parsed.blocks[shape.blockIndex].type;
      if (blockType === 'NiTriStrips') sourceTriStripsCount += 1;
      else sourceTriShapeCount += 1;
      const geometry = shape.geometry;
      rawVertices += geometry.vertexCount;
      rawTriangles += geometry.triangleCount;
      const baseSlot = shape.textureInfo.base;
      if (!baseSlot?.source) {
        increment(skippedByReason, 'no-base-texture');
        continue;
      }
      if (!baseSlot.file?.pngFileName) {
        increment(skippedByReason, 'embedded-base-texture');
        continue;
      }
      sourceTexturedShapes += 1;
      const textureKey = baseSlot.file.pngFileName.toLowerCase();
      if (!textureKeys.has(textureKey)) {
        increment(skippedByReason, 'texture-not-found');
        continue;
      }
      const built = countDirectEtcGeometry(geometry, baseSlot.uvSet ?? 0);
      if (built.skipped) {
        increment(skippedByReason, built.skippedReason);
        continue;
      }
      sourceResolvedShapes += 1;
      primitiveCount += 1;
      vertexCount += built.outputVertexCount;
      triangleCount += built.outputTriangleCount;
      usedTextures.add(textureKey);
    }
  }
  const usedTextureIds = [...usedTextures]
    .map((fileName) => textureIdFromSourceFile(fileName).textureId.toLowerCase())
    .sort();
  return {
    summary: {
      lodCount: lods.length,
      primitiveCount,
      vertexCount,
      triangleCount,
      referencedSourceTextureCount: sourceTextureFiles.length,
      usedTextureCount: usedTextureIds.length,
      sourceShapeCount: sourceShapes,
      skippedShapeCount: sourceShapes - primitiveCount,
    },
    conversion: {
      sourceShapes,
      sourceTriShapeCount,
      sourceTriStripsCount,
      sourceTexturedShapes,
      sourceResolvedShapes,
      rawVertices,
      rawTriangles,
      skippedShapes: sourceShapes - primitiveCount,
      skippedShapeReasons: sortedCountObject(skippedByReason),
    },
    sourceTextureFiles,
    usedTextureIds,
    usedTextureFiles: usedTextureIds.map((id) => `${id}.png`),
    uvControllers: etcUvControllerRecords(parsed),
    unresolvedBlockTypes: etcUnresolvedBlockTypes(parsed),
  };
}

function directEtcClosure() {
  const nifPackage = verifiedGrsBuffer('etcGrs');
  const pngPackage = verifiedGrsBuffer('etcPngGrs');
  const ddsPackage = verifiedGrsBuffer('etcDdsGrs');
  const packageAudit = [
    {
      key: 'nif',
      package: nifPackage,
      expected: {
        root: '/zone/etc',
        rootHash: 'e5a48c491e3b888720fa919591e5a0c2',
        dataLength: 93_683_238,
        entries: 66,
      },
    },
    {
      key: 'png',
      package: pngPackage,
      expected: {
        root: '/textures/zone/etc',
        rootHash: '0789579ba4141073d04c0dbb414ea925',
        dataLength: 7_023_186,
        entries: 220,
      },
    },
    {
      key: 'dds',
      package: ddsPackage,
      expected: {
        root: '/textures/zone/etc',
        rootHash: '6dad87007fdc07244a06b46716c05785',
        dataLength: 11_139_112,
        entries: 229,
      },
    },
  ];
  for (const { key, package: pkg, expected } of packageAudit) {
    assertEqual(`etc.package.${key}.version`, pkg.index.version, 0);
    assertEqual(`etc.package.${key}.root`, pkg.index.root, expected.root);
    assertEqual(
      `etc.package.${key}.rootHash`,
      pkg.index.rootHash.toString('hex'),
      expected.rootHash,
    );
    assertEqual(
      `etc.package.${key}.dataLength`,
      pkg.index.dataLength,
      expected.dataLength,
    );
    assertEqual(
      `etc.package.${key}.entries`,
      pkg.index.entries.length,
      expected.entries,
    );
  }
  const totalPackageEntries = packageAudit.reduce(
    (total, { package: pkg }) => total + pkg.index.entries.length,
    0,
  );
  assertEqual('etc.package.totalEntries', totalPackageEntries, 515);

  const nifEntries = new Map(nifPackage.index.entries.map((entry) => [
    entry.name.toLowerCase(),
    entry,
  ]));
  const pngEntries = new Map(pngPackage.index.entries.map((entry) => [
    entry.name.toLowerCase(),
    entry,
  ]));
  const ddsEntries = new Map(ddsPackage.index.entries.map((entry) => [
    entry.name.toLowerCase(),
    entry,
  ]));
  const keyStream = createKeyStream();
  const decodeEntry = (pkg, entry) => (
    decodeGrsResource(pkg.buffer, pkg.index, entry, keyStream)
  );

  const parsedZones = new Map();
  for (const zoneId of ETC_ZONE_CANONICAL_SCENE_IDS) {
    const entry = nifEntries.get(`/z${zoneId}.nif`);
    check(`etc.zone.${zoneId}.nifEntry`, Boolean(entry), `/z${zoneId}.NIF`);
    const decoded = decodeEntry(nifPackage, entry);
    const parsed = parseNif(decoded, {
      extraBlockTypes: ETC_ZONE_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
    });
    parsedZones.set(zoneId, {
      entry,
      decoded,
      parsed,
      unresolvedBlockTypes: etcUnresolvedBlockTypes(parsed),
      uvControllers: etcUvControllerRecords(parsed),
    });
  }
  assertEqual('etc.canonicalScenes.count', parsedZones.size, 9);

  const auxiliaryNifs = ETC_ZONE_AUXILIARY_NIF_NAMES.map((fileName) => {
    const entryName = `/${fileName.replace(/\.nif$/i, '.NIF')}`;
    const entry = nifEntries.get(entryName.toLowerCase());
    check(`etc.auxiliary.${fileName}.entry`, Boolean(entry), entryName);
    const decoded = decodeEntry(nifPackage, entry);
    const parsed = parseNif(decoded, {
      extraBlockTypes: ETC_ZONE_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ETC_ZONE_PARSED_EXTRA_BLOCK_TYPES,
    });
    return {
      fileName,
      entryName: entry.name,
      bytes: decoded.length,
      sha256: sha256(decoded),
      blockCount: parsed.blockCount,
      parsedBlockCount: parsed.blocks.filter((block) => block.parsed).length,
      shapeCount: parsed.shapes.length,
      geometryCount: parsed.geometries.length,
      typeCounts: parsed.typeCounts,
      unresolvedBlockTypes: etcUnresolvedBlockTypes(parsed),
    };
  });
  assertEqual('etc.auxiliaryNifs.count', auxiliaryNifs.length, 2);
  const auxiliaryByFileName = new Map(
    etcArchive.auxiliaryNifs.map((entry) => [entry.fileName, entry]),
  );
  for (const direct of auxiliaryNifs) {
    const archive = auxiliaryByFileName.get(direct.fileName);
    check(
      `etc.auxiliary.${direct.fileName}.archive`,
      Boolean(archive),
      direct.fileName,
    );
    for (const field of [
      'bytes',
      'sha256',
      'blockCount',
      'parsedBlockCount',
      'shapeCount',
      'geometryCount',
      'typeCounts',
      'unresolvedBlockTypes',
    ]) {
      assertJsonEqual(
        `etc.auxiliary.${direct.fileName}.${field}`,
        direct[field],
        archive[field],
      );
    }
  }
  assertJsonEqual(
    'etc.auxiliary.v520.unresolved',
    auxiliaryNifs.find((entry) => entry.fileName === 'v520.nif')
      .unresolvedBlockTypes,
    [
      {
        type: 'NiKeyframeController',
        count: 1,
        totalCount: 1,
      },
      {
        type: 'NiKeyframeData',
        count: 1,
        totalCount: 1,
      },
    ],
  );

  const rawByZone = new Map();
  for (const zoneId of ETC_ZONE_CANONICAL_SCENE_IDS) {
    const entryName = `/v${zoneId}.raw`;
    const entry = nifEntries.get(entryName.toLowerCase());
    if (!entry) {
      rawByZone.set(zoneId, null);
      continue;
    }
    const decoded = decodeEntry(nifPackage, entry);
    const heightProbe = analyzeEtcRawHeight(decoded, entryName);
    rawByZone.set(zoneId, {
      zoneId,
      entryName: entry.name,
      bytes: decoded.length,
      sha256: sha256(decoded),
      heightProbe,
    });
  }
  assertEqual(
    'etc.raw.count',
    [...rawByZone.values()].filter(Boolean).length,
    8,
  );
  assertEqual('etc.raw.v120Absent', rawByZone.get('120'), null);
  assertJsonEqual(
    'etc.raw.dimensions',
    Object.fromEntries([...rawByZone.entries()].map(([zoneId, raw]) => [
      zoneId,
      raw ? raw.heightProbe.width : null,
    ])),
    {
      120: null,
      121: 641,
      131: 641,
      220: 641,
      221: 1_281,
      222: 641,
      320: 641,
      321: 1_281,
      520: 641,
    },
  );
  const archiveRawByZone = new Map(
    etcArchive.zones.map((zone) => [zone.zoneId, zone.raw]),
  );
  for (const [zoneId, raw] of rawByZone) {
    const archiveRaw = archiveRawByZone.get(zoneId);
    if (!raw) {
      assertEqual(`etc.raw.${zoneId}.archiveAbsent`, archiveRaw, null);
      continue;
    }
    check(`etc.raw.${zoneId}.archivePresent`, Boolean(archiveRaw), zoneId);
    assertEqual(`etc.raw.${zoneId}.bytes`, raw.bytes, archiveRaw.bytes);
    assertEqual(`etc.raw.${zoneId}.sha256`, raw.sha256, archiveRaw.sha256);
    assertJsonEqual(
      `etc.raw.${zoneId}.heightProbe`,
      raw.heightProbe,
      archiveRaw.heightProbe,
    );
  }

  const referencedTextureMap = new Map();
  for (const [zoneId, zone] of parsedZones) {
    for (const sourceTexture of zone.parsed.sourceTextures) {
      if (!sourceTexture.parsed || !sourceTexture.sourceFileName) continue;
      const identity = textureIdFromSourceFile(sourceTexture.sourceFileName);
      const fileName = identity.pngFileName.toLowerCase();
      const current = referencedTextureMap.get(fileName) ?? {
        fileName,
        id: identity.textureId.toLowerCase(),
        sourceFileName: identity.normalizedFileName,
        zoneIds: new Set(),
        sourceBlockIndices: [],
      };
      current.zoneIds.add(zoneId);
      current.sourceBlockIndices.push(sourceTexture.index);
      referencedTextureMap.set(fileName, current);
    }
  }
  assertEqual('etc.textures.referenced', referencedTextureMap.size, 180);
  const archiveTextureByFile = new Map(
    etcArchive.textures.map((texture) => [texture.fileName, texture]),
  );
  assertEqual('etc.textures.archiveCount', archiveTextureByFile.size, 180);
  const directTextureByFile = new Map();
  const directSourceEntries = [];
  let originalPngCount = 0;
  let ddsFallbackCount = 0;
  let unresolvedTextureCount = 0;
  for (const file of [...referencedTextureMap.values()].sort(
    (left, right) => left.fileName.localeCompare(right.fileName),
  )) {
    const zoneIds = [...file.zoneIds].sort();
    const pngEntry = pngEntries.get(`/${file.fileName}`);
    const ddsEntry = ddsEntries.get(`/${file.id}.dds`);
    let direct;
    if (pngEntry) {
      const decoded = decodeEntry(pngPackage, pngEntry);
      const header = parsePngHeader(decoded, pngEntry.name);
      originalPngCount += 1;
      direct = {
        id: file.id,
        fileName: file.fileName,
        zoneIds,
        sourceKind: 'png',
        derivedFromDds: false,
        sourceEntryName: pngEntry.name,
        runtimeBytes: decoded,
        runtimeSha256: sha256(decoded),
        width: header.width,
        height: header.height,
        sourceBytes: decoded.length,
        sourceSha256: sha256(decoded),
        sourceFourCC: null,
      };
    } else if (ddsEntry) {
      const decoded = decodeEntry(ddsPackage, ddsEntry);
      const converted = convertDdsToPng(decoded, ddsEntry.name);
      const header = parsePngHeader(
        converted.png,
        `${ddsEntry.name} derived PNG`,
      );
      ddsFallbackCount += 1;
      direct = {
        id: file.id,
        fileName: file.fileName,
        zoneIds,
        sourceKind: 'dds-to-png',
        derivedFromDds: true,
        sourceEntryName: ddsEntry.name,
        runtimeBytes: converted.png,
        runtimeSha256: sha256(converted.png),
        width: header.width,
        height: header.height,
        sourceBytes: decoded.length,
        sourceSha256: sha256(decoded),
        sourceFourCC: converted.header.fourCC,
      };
    } else {
      unresolvedTextureCount += 1;
      assertEqual(
        `etc.texture.${file.fileName}.unresolved`,
        unresolvedTextureCount,
        0,
      );
      continue;
    }
    directTextureByFile.set(file.fileName, direct);
    directSourceEntries.push({
      ...file,
      sourceKind: direct.sourceKind,
      sourceEntryName: direct.sourceEntryName,
      bytes: direct.sourceBytes,
      sha256: direct.sourceSha256,
    });
    const archive = archiveTextureByFile.get(file.fileName);
    check(
      `etc.texture.${file.fileName}.archive`,
      Boolean(archive),
      file.fileName,
    );
    assertEqual(
      `etc.texture.${file.fileName}.sourceKind`,
      direct.sourceKind,
      archive.sourceKind,
    );
    assertEqual(
      `etc.texture.${file.fileName}.derivedFromDds`,
      direct.derivedFromDds,
      archive.derivedFromDds,
    );
    assertEqual(
      `etc.texture.${file.fileName}.entryName`,
      direct.sourceEntryName,
      archive.entryName,
    );
    assertEqual(
      `etc.texture.${file.fileName}.runtimeBytesCount`,
      direct.runtimeBytes.length,
      archive.bytes,
    );
    assertEqual(
      `etc.texture.${file.fileName}.runtimeSha256`,
      direct.runtimeSha256,
      archive.sha256,
    );
    assertEqual(
      `etc.texture.${file.fileName}.width`,
      direct.width,
      archive.width,
    );
    assertEqual(
      `etc.texture.${file.fileName}.height`,
      direct.height,
      archive.height,
    );
    const archivedRuntimePath = path.join(projectRoot, archive.path);
    const archivedRuntimeBytes = fs.readFileSync(archivedRuntimePath);
    assertEqual(
      `etc.texture.${file.fileName}.archiveRuntimeExact`,
      archivedRuntimeBytes.equals(direct.runtimeBytes),
      true,
    );
    if (direct.derivedFromDds) {
      assertEqual(
        `etc.texture.${file.fileName}.ddsFourCC`,
        direct.sourceFourCC,
        'DXT5',
      );
    }
  }
  assertEqual('etc.textures.originalPng', originalPngCount, 173);
  assertEqual('etc.textures.ddsFallback', ddsFallbackCount, 7);
  assertEqual('etc.textures.unresolved', unresolvedTextureCount, 0);
  assertEqual(
    'etc.textures.derivedArchiveCount',
    etcArchive.textures.filter((texture) => texture.derivedFromDds).length,
    7,
  );
  assertEqual(
    'etc.sourceEntries.total',
    9 + 2 + 8 + originalPngCount + ddsFallbackCount,
    199,
  );
  assertEqual('etc.archive.inputs', etcArchive.inputs.length, 199);

  const directZones = [];
  const directModels = [];
  const unresolvedByZone = {};
  for (const zoneId of ETC_ZONE_CANONICAL_SCENE_IDS) {
    const direct = countDirectEtcZoneScene(
      parsedZones.get(zoneId).parsed,
      new Set(directTextureByFile.keys()),
    );
    const archiveZone = etcArchive.zones.find((zone) => zone.zoneId === zoneId);
    const archiveModel = etcArchive.models.find((model) => model.zoneId === zoneId);
    const archiveNif = etcArchive.sourceAssets.nif.find(
      (entry) => entry.entryName.toLowerCase() === `/z${zoneId}.nif`,
    );
    check(`etc.zone.${zoneId}.archiveZone`, Boolean(archiveZone), zoneId);
    check(`etc.zone.${zoneId}.archiveModel`, Boolean(archiveModel), zoneId);
    check(`etc.zone.${zoneId}.archiveNif`, Boolean(archiveNif), zoneId);
    const { boundsSize, ...expectedSummary } = archiveZone.summary;
    assertJsonEqual(`etc.zone.${zoneId}.summary`, direct.summary, expectedSummary);
    assertJsonEqual(
      `etc.zone.${zoneId}.conversion`,
      direct.conversion,
      {
        sourceShapes: archiveZone.conversion.sourceShapes,
        sourceTriShapeCount: archiveZone.conversion.sourceTriShapeCount,
        sourceTriStripsCount: archiveZone.conversion.sourceTriStripsCount,
        sourceTexturedShapes: archiveZone.conversion.sourceTexturedShapes,
        sourceResolvedShapes: archiveZone.conversion.sourceResolvedShapes,
        rawVertices: archiveZone.conversion.rawVertices,
        rawTriangles: archiveZone.conversion.rawTriangles,
        skippedShapes: archiveZone.conversion.skippedShapes,
        skippedShapeReasons: archiveZone.conversion.skippedShapeReasons,
      },
    );
    assertJsonEqual(
      `etc.zone.${zoneId}.uvControllers`,
      direct.uvControllers,
      archiveZone.uvControllers,
    );
    assertJsonEqual(
      `etc.zone.${zoneId}.unresolvedBlockTypes`,
      direct.unresolvedBlockTypes,
      archiveZone.unresolvedBlockTypes,
    );
    assertJsonEqual(
      `etc.zone.${zoneId}.sourceTextures`,
      direct.sourceTextureFiles,
      archiveZone.textureFiles,
    );
    assertJsonEqual(
      `etc.zone.${zoneId}.usedTextures`,
      direct.usedTextureFiles,
      archiveZone.usedTextureFiles,
    );
    assertEqual(
      `etc.zone.${zoneId}.nifBytes`,
      parsedZones.get(zoneId).decoded.length,
      archiveZone.nifBytes,
    );
    assertEqual(
      `etc.zone.${zoneId}.nifSha256`,
      sha256(parsedZones.get(zoneId).decoded),
      archiveZone.nifSha256,
    );
    assertJsonEqual(
      `etc.zone.${zoneId}.modelCounts`,
      {
        vertexCount: direct.summary.vertexCount,
        triangleCount: direct.summary.triangleCount,
        textureFiles: direct.sourceTextureFiles,
        usedTextureFiles: direct.usedTextureFiles,
      },
      {
        vertexCount: archiveModel.vertexCount,
        triangleCount: archiveModel.triangleCount,
        textureFiles: archiveModel.textureFiles,
        usedTextureFiles: archiveModel.usedTextureFiles,
      },
    );
    assertEqual(
      `etc.zone.${zoneId}.sourceBlocks`,
      parsedZones.get(zoneId).parsed.blockCount,
      archiveNif.blockCount,
    );
    assertEqual(
      `etc.zone.${zoneId}.parsedBlocks`,
      parsedZones.get(zoneId).parsed.blocks.filter((block) => block.parsed)
        .length,
      archiveNif.parsedBlockCount,
    );
    directZones.push({
      zoneId,
      nifBytes: parsedZones.get(zoneId).decoded.length,
      nifSha256: sha256(parsedZones.get(zoneId).decoded),
      blockCount: parsedZones.get(zoneId).parsed.blockCount,
      parsedBlockCount: parsedZones.get(zoneId).parsed.blocks.filter(
        (block) => block.parsed,
      ).length,
      typeCounts: parsedZones.get(zoneId).parsed.typeCounts,
      summary: direct.summary,
      conversion: direct.conversion,
      uvControllerCount: direct.uvControllers.length,
      uvControllers: direct.uvControllers,
      unresolvedBlockTypes: direct.unresolvedBlockTypes,
      unresolvedBlockCount: direct.unresolvedBlockTypes.reduce(
        (total, entry) => total + entry.count,
        0,
      ),
      textureFiles: direct.sourceTextureFiles,
      usedTextureFiles: direct.usedTextureFiles,
      raw: rawByZone.get(zoneId),
    });
    directModels.push({
      zoneId,
      vertexCount: direct.summary.vertexCount,
      triangleCount: direct.summary.triangleCount,
      primitiveCount: direct.summary.primitiveCount,
    });
    unresolvedByZone[zoneId] = direct.unresolvedBlockTypes.reduce(
      (total, entry) => total + entry.count,
      0,
    );
  }
  assertEqual('etc.zones.count', directZones.length, 9);
  assertEqual('etc.models.count', directModels.length, 9);
  assertEqual('etc.unresolved.zone222', unresolvedByZone[222], 60);
  assertEqual('etc.unresolved.zone520', unresolvedByZone[520], 42);
  assertJsonEqual(
    'etc.unresolved.otherZones',
    Object.fromEntries(Object.entries(unresolvedByZone).filter(
      ([zoneId]) => !['222', '520'].includes(zoneId),
    )),
    {
      120: 0,
      121: 0,
      131: 0,
      220: 0,
      221: 0,
      320: 0,
      321: 0,
    },
  );

  const directTotals = directZones.reduce((totals, zone) => ({
    packageEntries: totals.packageEntries,
    sourceEntries: totals.sourceEntries,
    zoneNifs: totals.zoneNifs + 1,
    auxiliaryNifs: totals.auxiliaryNifs,
    archivedNifs: totals.archivedNifs,
    archivedRaws: totals.archivedRaws,
    referencedSourceTextures: directTextureByFile.size,
    originalPngEntries: originalPngCount,
    ddsFallbackEntries: ddsFallbackCount,
    runtimeTextures: directTextureByFile.size,
    ddsDerivedTextures: ddsFallbackCount,
    missingOriginalPngs: ddsFallbackCount,
    unresolvedTextureRefs: unresolvedTextureCount,
    zones: totals.zones + 1,
    zonesWithPrimitives: totals.zonesWithPrimitives
      + (zone.summary.primitiveCount > 0 ? 1 : 0),
    primitives: totals.primitives + zone.summary.primitiveCount,
    vertexCount: totals.vertexCount + zone.summary.vertexCount,
    triangleCount: totals.triangleCount + zone.summary.triangleCount,
    textures: directTextureByFile.size,
    sourceShapes: totals.sourceShapes + zone.conversion.sourceShapes,
    sourceVertices: totals.sourceVertices + zone.conversion.rawVertices,
    sourceTriangles: totals.sourceTriangles + zone.conversion.rawTriangles,
    skippedShapes: totals.skippedShapes + zone.conversion.skippedShapes,
    uvControllers: totals.uvControllers + zone.uvControllerCount,
  }), {
    packageEntries: totalPackageEntries,
    sourceEntries: 199,
    zoneNifs: 0,
    auxiliaryNifs: auxiliaryNifs.length,
    archivedNifs: 9 + auxiliaryNifs.length,
    archivedRaws: 8,
    referencedSourceTextures: 0,
    originalPngEntries: 0,
    ddsFallbackEntries: 0,
    runtimeTextures: 0,
    ddsDerivedTextures: 0,
    missingOriginalPngs: 0,
    unresolvedTextureRefs: 0,
    zones: 0,
    zonesWithPrimitives: 0,
    primitives: 0,
    vertexCount: 0,
    triangleCount: 0,
    textures: 0,
    sourceShapes: 0,
    sourceVertices: 0,
    sourceTriangles: 0,
    skippedShapes: 0,
    uvControllers: 0,
  });
  const archiveSummaryProjection = {
    packages: etcArchive.packages.length,
    ...etcArchive.summary,
  };
  assertJsonEqual(
    'etc.summary.reconciliation',
    {
      packages: 3,
      ...directTotals,
    },
    archiveSummaryProjection,
  );
  assertJsonEqual(
    'etc.summary.totals',
    {
      primitives: directTotals.primitives,
      vertices: directTotals.vertexCount,
      triangles: directTotals.triangleCount,
      sourceShapes: directTotals.sourceShapes,
      sourceVertices: directTotals.sourceVertices,
      sourceTriangles: directTotals.sourceTriangles,
      skippedShapes: directTotals.skippedShapes,
      uvControllers: directTotals.uvControllers,
    },
    {
      primitives: 12_000,
      vertices: 1_048_758,
      triangles: 727_206,
      sourceShapes: 37_787,
      sourceVertices: 1_321_506,
      sourceTriangles: 921_418,
      skippedShapes: 25_787,
      uvControllers: 415,
    },
  );

  const worldSceneRows = ETC_ZONE_ACTIVE_INTERIOR_IDS.map((zoneId) => {
    const world = WORLDS.get(zoneId);
    const identity = getEtcZoneSceneIdentity(zoneId);
    const runtimeScene = world?.interiorScene ?? null;
    return {
      zoneId,
      worldPresent: Boolean(world),
      identity,
      runtimeScene: runtimeScene ? {
        zoneId: runtimeScene.zoneId,
        assetZoneId: runtimeScene.assetZoneId,
        modelId: runtimeScene.modelId,
        sourceEntryName: runtimeScene.sourceEntryName,
      } : null,
    };
  });
  assertEqual('etc.runtime.worlds', WORLDS.size, 17);
  assertEqual('etc.runtime.activeInteriors', worldSceneRows.length, 11);
  assertEqual(
    'etc.runtime.interiorScenes',
    worldSceneRows.filter((row) => row.runtimeScene !== null).length,
    11,
  );
  assertEqual(
    'etc.runtime.worldsPresent',
    worldSceneRows.filter((row) => row.worldPresent).length,
    11,
  );
  assertEqual('etc.runtime.alias122', ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID[122], '222');
  assertEqual('etc.runtime.alias322', ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID[322], '222');
  for (const row of worldSceneRows) {
    assertJsonEqual(
      `etc.runtime.${row.zoneId}.identity`,
      row.identity,
      {
        logicalZoneId: row.zoneId,
        assetZoneId: ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID[row.zoneId]
          ?? row.zoneId,
        isAlias: row.zoneId === '122' || row.zoneId === '322',
        aliasRule: row.zoneId === '122' || row.zoneId === '322'
          ? 'client-zone-loader: (zoneId % 100) === 0x16 -> /z222.NIF + /z222.tob + v222.raw'
          : null,
        sourceEntryName: `/z${ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID[row.zoneId]
          ?? row.zoneId}.NIF`,
      },
    );
    assertEqual(
      `etc.runtime.${row.zoneId}.sceneAsset`,
      row.runtimeScene?.assetZoneId ?? null,
      row.identity.assetZoneId,
    );
    assertEqual(
      `etc.runtime.${row.zoneId}.sceneSource`,
      row.runtimeScene?.sourceEntryName ?? null,
      row.identity.sourceEntryName,
    );
  }
  assertEqual('etc.runtime.serverOnly420.identity', getEtcZoneSceneIdentity(420), null);
  check(
    'etc.runtime.serverOnly420.excludedFromWorlds',
    !WORLDS.has('420') && ETC_ZONE_SERVER_ONLY_SHADOW_IDS.includes('420'),
    '420',
  );

  return {
    schema: 1,
    source: 'direct-etc-grs-png-dds-and-runtime-scene-recompute',
    packages: packageAudit.map(({ key, package: pkg }) => ({
      key,
      logicalPath: pkg.spec.logicalPath,
      bytes: pkg.buffer.length,
      sha256: sha256(pkg.buffer),
      root: pkg.index.root,
      rootHash: pkg.index.rootHash.toString('hex'),
      dataLength: pkg.index.dataLength,
      entries: pkg.index.entries.length,
    })),
    counts: {
      ...directTotals,
      unresolvedBlockTypesByZone: unresolvedByZone,
    },
    zones: directZones,
    models: directModels,
    textures: {
      unique: directTextureByFile.size,
      originalPng: originalPngCount,
      ddsFallback: ddsFallbackCount,
      unresolved: unresolvedTextureCount,
      derivedZone520: [...directTextureByFile.values()]
        .filter((texture) => texture.derivedFromDds)
        .map((texture) => texture.fileName)
        .sort(),
      entries: [...directTextureByFile.values()].map((texture) => ({
        id: texture.id,
        fileName: texture.fileName,
        zoneIds: texture.zoneIds,
        sourceKind: texture.sourceKind,
        derivedFromDds: texture.derivedFromDds,
        sourceEntryName: texture.sourceEntryName,
        width: texture.width,
        height: texture.height,
        bytes: texture.runtimeBytes.length,
        sha256: texture.runtimeSha256,
        sourceBytes: texture.sourceBytes,
        sourceSha256: texture.sourceSha256,
        sourceFourCC: texture.sourceFourCC,
      })),
    },
    raw: [...rawByZone.entries()].map(([zoneId, raw]) => ({
      zoneId,
      raw,
    })),
    auxiliaryNifs,
    runtimeWiring: {
      worlds: WORLDS.size,
      activeInteriors: ETC_ZONE_ACTIVE_INTERIOR_IDS,
      canonicalScenes: ETC_ZONE_CANONICAL_SCENE_IDS,
      aliasByInterior: ETC_ZONE_ALIAS_SCENE_ID_BY_INTERIOR_ID,
      serverOnlyShadowIds: ETC_ZONE_SERVER_ONLY_SHADOW_IDS,
      sceneRows: worldSceneRows,
    },
    residuals: ['E136-R04'],
  };
}

const etcDirect = directEtcClosure();

function readIniGeneralBoolean(text, key) {
  const lines = text.split(/\r?\n/);
  let section = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.slice(1, -1).trim();
      continue;
    }
    const separator = line.indexOf('=');
    if (separator <= 0 || section !== 'General') continue;
    const entryKey = line.slice(0, separator).trim();
    if (entryKey.toLowerCase() !== key.toLowerCase()) continue;
    const rawValue = line.slice(separator + 1).trim();
    return {
      section,
      key: entryKey,
      rawValue,
      booleanValue: rawValue.toLowerCase() === 'true'
        ? true
        : rawValue.toLowerCase() === 'false'
          ? false
          : null,
    };
  }
  return null;
}

function directRealTreeClosure() {
  const iniText = fs.readFileSync(INPUT_SPECS.clientIni.filePath, 'utf8');
  const useRealTreeConfig = readIniGeneralBoolean(iniText, 'UseRealTree');
  check(
    'realtree.ini.entry',
    Boolean(useRealTreeConfig),
    'General.UseRealTree',
  );
  assertEqual('realtree.ini.rawValue', useRealTreeConfig.rawValue, 'true');
  assertEqual('realtree.ini.boolean', useRealTreeConfig.booleanValue, true);
  assertEqual('realtree.runtime.constant', VEGETATION_USE_REAL_TREE, false);
  assertEqual(
    'realtree.archive.useRealTree',
    environmentArchive.vegetation.useRealTree,
    false,
  );

  const vegetationAudit = JSON.parse(
    sourceTexts.get('gayax-web/output/vegetation-audit.json'),
  );
  const staleDirectClaim =
    'gayax.ini UseRealTree=false';
  assertEqual(
    'realtree.audit.staleClaimPresent',
    vegetationAudit.classification.directEvidence.includes(staleDirectClaim),
    true,
  );
  assertEqual(
    'realtree.audit.ownParsedConfigTrue',
    vegetationAudit.reverseEngineering.useRealTree.bool,
    true,
  );
  check(
    'realtree.audit.contradiction',
    vegetationAudit.classification.directEvidence.includes(staleDirectClaim)
      && vegetationAudit.reverseEngineering.useRealTree.bool === true
      && useRealTreeConfig.booleanValue === true
      && VEGETATION_USE_REAL_TREE === false,
    'audit claims false while raw ini and audit reverse-engineering report true',
  );

  const importerText = sourceTexts.get(
    'gayax-web/scripts/import-gayax-environment.js',
  );
  const archiveLiteralOffset = importerText.indexOf('const archive = {');
  check(
    'realtree.importer.archiveLiteralPresent',
    archiveLiteralOffset > 0,
    String(archiveLiteralOffset),
  );
  const importerImplementation = importerText.slice(0, archiveLiteralOffset);
  assertEqual(
    'realtree.importer.noRealTreePath',
    /realtree|speedtree|\.spt\b|parseDdsHeader|convertDdsToPng|\bDDS\b/i.test(
      importerImplementation,
    ),
    false,
  );
  const environmentPackageKeys = [
    'building',
    'objects',
    'specials',
    'buildingPng',
    'objectsPng',
    'specialsPng',
    'trees',
    'treesPng',
    'grass',
    'grassPng',
  ];
  assertEqual(
    'realtree.importer.packageKeys',
    environmentArchive.packages.map((entry) => entry.key).sort().join(','),
    [...environmentPackageKeys].sort().join(','),
  );

  const sptPackage = verifiedGrsBuffer('realtreeGrs');
  assertEqual('realtree.grs.version', sptPackage.index.version, 0);
  assertEqual('realtree.grs.root', sptPackage.index.root, '/tobjects/speedtree');
  assertEqual(
    'realtree.grs.rootHash',
    sptPackage.index.rootHash.toString('hex'),
    '6e4cafa4ac4231629b0946b0d239a285',
  );
  assertEqual('realtree.grs.dataLength', sptPackage.index.dataLength, 806_956);
  assertEqual('realtree.grs.entries', sptPackage.index.entries.length, 140);
  const keyStream = createKeyStream();
  const sptEntries = sptPackage.index.entries.filter(
    (entry) => /\.spt$/i.test(entry.name),
  );
  const speedTreeTextEntry = sptPackage.index.entries.find(
    (entry) => entry.name.toLowerCase() === '/speedtree.txt',
  );
  check(
    'realtree.grs.speedTreeTextEntry',
    Boolean(speedTreeTextEntry),
    '/SpeedTree.txt',
  );
  assertEqual('realtree.spt.count', sptEntries.length, 139);
  let sptTotalBytes = 0;
  let sptWithMagic = 0;
  let sptEmpty = 0;
  for (const entry of sptEntries) {
    const decoded = decodeGrsResource(
      sptPackage.buffer,
      sptPackage.index,
      entry,
      keyStream,
    );
    sptTotalBytes += decoded.length;
    if (decoded.length === 0) sptEmpty += 1;
    if (decoded.includes(Buffer.from('__IdvSpt'))) sptWithMagic += 1;
  }
  assertEqual('realtree.spt.totalBytes', sptTotalBytes, 804_734);
  assertEqual('realtree.spt.magicCount', sptWithMagic, 139);
  assertEqual('realtree.spt.emptyCount', sptEmpty, 0);

  const speedTreeText = decodeGrsResource(
    sptPackage.buffer,
    sptPackage.index,
    speedTreeTextEntry,
    keyStream,
  );
  assertEqual('realtree.speedTreeText.bytes', speedTreeText.length, 2_222);
  assertEqual(
    'realtree.speedTreeText.sha256',
    sha256(speedTreeText),
    'f1b8aa8d9bd8ce68e63f6b58d4990882be2487097ffd65d3eb461facb7bc09d0',
  );
  const speedTreeRows = speedTreeText
    .toString('utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const match = /^(\d+)\s+(\S+)\s*$/.exec(line);
      if (!match) throw new Error(`unexpected SpeedTree line: ${line}`);
      return { id: Number(match[1]), name: match[2] };
    });
  assertEqual('realtree.speedTreeText.rows', speedTreeRows.length, 139);
  assertEqual('realtree.speedTreeText.firstId', speedTreeRows[0].id, 0);
  assertEqual('realtree.speedTreeText.lastId', speedTreeRows.at(-1).id, 138);
  const sptNameSet = sptEntries
    .map((entry) => (
      path.basename(entry.name).replace(/\.spt$/i, '').toLowerCase()
    ))
    .sort();
  const speedTreeNameSet = speedTreeRows
    .map((row) => row.name.toLowerCase())
    .sort();
  assertJsonEqual(
    'realtree.speedTreeText.namesMatchSptEntries',
    speedTreeNameSet,
    sptNameSet,
  );
  assertEqual(
    'realtree.grs.decodedTotal',
    sptTotalBytes + speedTreeText.length,
    sptPackage.index.dataLength,
  );

  const pngPackage = verifiedGrsBuffer('realtreePngGrs');
  assertEqual('realtree.png.version', pngPackage.index.version, 0);
  assertEqual(
    'realtree.png.root',
    pngPackage.index.root,
    '/textures/speedtree',
  );
  assertEqual(
    'realtree.png.rootHash',
    pngPackage.index.rootHash.toString('hex'),
    'd41d8cd98f00b204e9800998ecf8427e',
  );
  assertEqual('realtree.png.dataLength', pngPackage.index.dataLength, 0);
  assertEqual('realtree.png.entries', pngPackage.index.entries.length, 0);

  const ddsPackage = verifiedGrsBuffer('realtreeDdsGrs');
  assertEqual('realtree.dds.version', ddsPackage.index.version, 0);
  assertEqual('realtree.dds.root', ddsPackage.index.root, '/textures/speedtree');
  assertEqual(
    'realtree.dds.rootHash',
    ddsPackage.index.rootHash.toString('hex'),
    '030fc28de5b2e1d36f1b6d255488e48d',
  );
  assertEqual('realtree.dds.dataLength', ddsPackage.index.dataLength, 104_134_128);
  assertEqual('realtree.dds.entries', ddsPackage.index.entries.length, 268);
  const ddsFormatCounts = new Map();
  let ddsTotalBytes = 0;
  let ddsCount = 0;
  for (const entry of ddsPackage.index.entries) {
    const decoded = decodeGrsResource(
      ddsPackage.buffer,
      ddsPackage.index,
      entry,
      keyStream,
    );
    const header = parseDdsHeader(decoded, entry.name);
    increment(ddsFormatCounts, header.fourCC);
    ddsTotalBytes += decoded.length;
    ddsCount += 1;
  }
  assertEqual('realtree.dds.decodedCount', ddsCount, 268);
  assertEqual('realtree.dds.totalDecodedBytes', ddsTotalBytes, 104_134_128);
  assertJsonEqual(
    'realtree.dds.formats',
    sortedCountObject(ddsFormatCounts),
    { DXT1: 94, DXT3: 174 },
  );

  return {
    schema: 1,
    source: 'direct-realtree-grs-png-dds-and-runtime-flag-recompute',
    contradiction: {
      rawConfig: {
        path: INPUT_SPECS.clientIni.logicalPath,
        ...useRealTreeConfig,
      },
      runtimeConstant: VEGETATION_USE_REAL_TREE,
      environmentArchiveUseRealTree: environmentArchive.vegetation.useRealTree,
      environmentArchiveBoundary:
        environmentArchive.vegetation.boundaries.useRealTree,
      staleAuditDirectClaim: staleDirectClaim,
      auditReverseEngineeringValue:
        vegetationAudit.reverseEngineering.useRealTree,
      importerImplementationHasRealTreeBranch: false,
      residualId: 'E136-R04',
      decision:
        'default client configuration is UseRealTree=true; Web explicitly implements only the UseRealTree=false classic-type fallback',
    },
    spt: {
      package: packageAuditProjection(sptPackage),
      sptCount: sptEntries.length,
      totalSptBytes: sptTotalBytes,
      allContainIdvSptMagic: sptWithMagic === sptEntries.length,
      emptyCount: sptEmpty,
      speedTreeText: {
        entryName: speedTreeTextEntry.name,
        bytes: speedTreeText.length,
        sha256: sha256(speedTreeText),
        rows: speedTreeRows.length,
        namesCaseInsensitiveMatchSptEntries: true,
      },
    },
    png: {
      package: packageAuditProjection(pngPackage),
      entries: 0,
    },
    dds: {
      package: packageAuditProjection(ddsPackage),
      decodedCount: ddsCount,
      totalDecodedBytes: ddsTotalBytes,
      formatCounts: sortedCountObject(ddsFormatCounts),
    },
    residuals: ['E136-R04'],
  };
}

function packageAuditProjection(pkg) {
  return {
    logicalPath: pkg.spec.logicalPath,
    bytes: pkg.buffer.length,
    sha256: sha256(pkg.buffer),
    version: pkg.index.version,
    root: pkg.index.root,
    rootHash: pkg.index.rootHash.toString('hex'),
    dataLength: pkg.index.dataLength,
    entries: pkg.index.entries.length,
  };
}

const realTreeDirect = directRealTreeClosure();

function assertSourceIncludes(id, relativePath, snippet) {
  const text = sourceTexts.get(relativePath);
  if (text === undefined) throw new Error(`missing source snapshot: ${relativePath}`);
  const compactText = text.replace(/\s+/g, ' ');
  const compactSnippet = snippet.replace(/\s+/g, ' ').trim();
  check(id, compactText.includes(compactSnippet), `${relativePath}: ${compactSnippet}`);
  return compactSnippet;
}

function directAuthorityAndCompositionClosure() {
  const world499 = WORLDS.get('499');
  const world410 = WORLDS.get('410');
  const map499 = clientMapSummary('499');
  const map410 = clientMapSummary('410');
  check('authority.world499.present', Boolean(world499), '499');
  check('authority.world410.present', Boolean(world410), '410');

  const canonicalMemberIds = [
    '400', '401', '402', '403', '404', '405', '406',
    '407', '408', '409', '410',
  ];
  const legacyMemberIds = canonicalMemberIds.slice(0, 10);
  const runtime499 = map499.baseMapRuntime;
  assertEqual(
    'authority.499.runtime.sourceField',
    runtime499.sourceField,
    'canonicalBaseMapLayers',
  );
  assertEqual('authority.499.runtime.composition', runtime499.composition, 'canonical');
  assertEqual(
    'authority.499.runtime.activationState',
    runtime499.activationState,
    'canonical-runtime-active',
  );
  assertEqual('authority.499.runtime.rendererActivated', runtime499.rendererActivated, true);
  assertJsonEqual(
    'authority.499.runtime.layerIds',
    runtime499.layers.map((layer) => String(layer.id)),
    canonicalMemberIds,
  );

  const runtimeSelection499 = resolveClientBaseMapRuntimeSelection(world499);
  assertJsonEqual(
    'authority.499.rendererSelection',
    {
      sourceField: runtimeSelection499.sourceField,
      composition: runtimeSelection499.composition,
      activationState: runtimeSelection499.activationState,
      rendererActivated: runtimeSelection499.rendererActivated,
      identityZoneId: runtimeSelection499.identity?.zoneId ?? null,
    },
    {
      sourceField: 'canonicalBaseMapLayers',
      composition: 'canonical',
      activationState: 'canonical-runtime-active',
      rendererActivated: true,
      identityZoneId: '499',
    },
  );
  const rendererLayers499 = resolveClientBaseMapLayers(world499);
  assertJsonEqual(
    'authority.499.rendererLayers',
    rendererLayers499.map((layer, index) => ({
      layerIndex: layer.layerIndex,
      sourceZoneId: layer.sourceZoneId,
      assetUrl: layer.assetUrl,
      expectedIndex: index,
    })),
    canonicalMemberIds.map((zoneId, index) => ({
      layerIndex: index,
      sourceZoneId: zoneId,
      assetUrl: `/api/client-map/assets/base${zoneId}.png`,
      expectedIndex: index,
    })),
  );

  const staleAuthority499 = map499.baseMapRenderAuthority;
  assertJsonEqual(
    'authority.499.staleMetadata',
    staleAuthority499,
    {
      canonicalWorldZoneIds: ['499', '410'],
      rawRendererLayerCount: 10,
      canonicalLayerCount: 11,
      rendererActivated: false,
      activationState: 'deferred-renderer-cutover',
      activationOwner: 'E123',
      withinWorldDedupeBy: 'sourceZoneId',
      sharedSourceZoneIds: ['410'],
      standalone410WorldPreserved: true,
    },
  );
  const unresolved = getZoneAuthorityModel().unresolved;
  const unresolvedU03 = unresolved.find((entry) => entry.id === 'RF-W016-U03');
  const unresolvedU06 = unresolved.find((entry) => entry.id === 'RF-W016-U06');
  assertEqual(
    'authority.unresolved.u03.status',
    unresolvedU03?.status,
    'deferred-renderer-cutover',
  );
  assertEqual(
    'authority.unresolved.u06.status',
    unresolvedU06?.status,
    'deferred-renderer-cutover',
  );
  assertEqual(
    'authority.unresolved.u03.scope',
    unresolvedU03?.scope,
    '499-canonical-visual-renderer',
  );
  assertEqual(
    'authority.unresolved.u06.scope',
    unresolvedU06?.scope,
    'base410-dds-png-path',
  );

  const visual499 = getCanonicalVisualComposition499();
  assertJsonEqual(
    'authority.499.canonicalComposition.members',
    visual499.canonicalMemberZoneIds,
    canonicalMemberIds,
  );
  assertJsonEqual(
    'authority.499.canonicalComposition.baseMapMembers',
    visual499.canonical.baseMapMembers,
    canonicalMemberIds,
  );
  assertEqual(
    'authority.499.canonicalComposition.baseMapLayers',
    visual499.canonical.baseMapLayers,
    11,
  );
  assertJsonEqual(
    'authority.499.canonicalComposition.sceneTotals',
    {
      environment: visual499.canonical.environmentBuildingRecords,
      vegetation: visual499.canonical.vegetationRecords,
      scatter: visual499.canonical.scatterRecords,
    },
    { environment: 171, vegetation: 1_821, scatter: 512 },
  );
  assertJsonEqual(
    'authority.499.staleComposition.sceneTotals',
    {
      environment: visual499.raw.environmentBuildingRecords,
      vegetation: visual499.raw.vegetationRecords,
      scatter: visual499.raw.scatterRecords,
    },
    { environment: 163, vegetation: 1_812, scatter: 499 },
  );
  assertJsonEqual(
    'authority.499.canonicalComposition.delta',
    {
      baseMapLayers: visual499.delta.baseMapLayers,
      environment: visual499.delta.environmentBuildingRecords,
      vegetation: visual499.delta.vegetationRecords,
      scatter: visual499.delta.scatterRecords,
    },
    { baseMapLayers: 1, environment: 8, vegetation: 9, scatter: 13 },
  );
  assertJsonEqual(
    'authority.499.canonicalComposition.renderPlan',
    visual499.renderPlan,
    {
      rawRendererField: 'baseMapLayers',
      rawRendererLayerCount: 10,
      canonicalAuthorityField: 'canonicalBaseMapLayers',
      canonicalLayerCount: 11,
      rendererActivated: false,
      activationState: 'deferred-renderer-cutover',
      activationOwner: 'E123',
      withinWorldDedupeBy: 'sourceZoneId',
      sharedSourceZoneIds: ['410'],
      standalone410WorldPreserved: true,
    },
  );

  assertJsonEqual(
    'authority.environmentComposition.499',
    [...MODERN_ZONE_COMPOSITIONS[499]],
    legacyMemberIds.map(Number),
  );
  assertJsonEqual(
    'authority.environmentComposition.410',
    [...MODERN_ZONE_COMPOSITIONS[410]],
    [410],
  );
  check(
    'authority.environmentComposition.499Excludes410',
    !MODERN_ZONE_COMPOSITIONS[499].includes(410),
    'standalone 410 is still absent from MODERN_ZONE_COMPOSITIONS[499]',
  );
  assertJsonEqual(
    'authority.410.runtime.layers',
    map410.baseMapRuntime.layers.map((layer) => String(layer.id)),
    ['410'],
  );
  assertEqual('authority.410.runtime.composition', map410.baseMapRuntime.composition, 'standalone');
  assertEqual('authority.410.runtime.activationState', map410.baseMapRuntime.activationState, 'playable-standalone');
  assertEqual('authority.410.runtime.rendererActivated', map410.baseMapRuntime.rendererActivated, true);

  function directSceneCounts(world, label) {
    const scenes = {
      environment: world?.environmentScene,
      vegetation: world?.vegetationScene,
      scatter: world?.scatterScene,
    };
    const counts = {};
    for (const [sceneKind, scene] of Object.entries(scenes)) {
      const recordCount = scene?.records?.length ?? 0;
      const summaryCount = scene?.summary?.instanceCount ?? 0;
      assertEqual(
        `authority.scene.${label}.${sceneKind}.recordSummaryParity`,
        recordCount,
        summaryCount,
      );
      counts[sceneKind] = recordCount;
    }
    return counts;
  }

  const scene499 = directSceneCounts(world499, '499');
  const scene410 = directSceneCounts(world410, '410');
  assertJsonEqual('authority.scene.499.counts', scene499, {
    environment: 163,
    vegetation: 1_812,
    scatter: 499,
  });
  assertJsonEqual('authority.scene.410.counts', scene410, {
    environment: 8,
    vegetation: 9,
    scatter: 13,
  });
  const combinedSceneCounts = {
    environment: scene499.environment + scene410.environment,
    vegetation: scene499.vegetation + scene410.vegetation,
    scatter: scene499.scatter + scene410.scatter,
  };
  assertJsonEqual('authority.scene.combined.counts', combinedSceneCounts, {
    environment: 171,
    vegetation: 1_821,
    scatter: 512,
  });
  assertJsonEqual(
    'authority.scene.combined.matchesCanonical499',
    combinedSceneCounts,
    {
      environment: visual499.canonical.environmentBuildingRecords,
      vegetation: visual499.canonical.vegetationRecords,
      scatter: visual499.canonical.scatterRecords,
    },
  );

  assertSourceIncludes(
    'authority.source.clientMapCanonicalRuntime',
    'gayax-web/src/client-map.js',
    'const canonicalRuntime = zoneId === \'499\' && Array.isArray(canonical?.canonicalBaseMapLayers);',
  );
  assertSourceIncludes(
    'authority.source.clientMapStaleAuthority',
    'gayax-web/src/client-map.js',
    'rendererActivated: false, activationState: \'deferred-renderer-cutover\', activationOwner: \'E123\',',
  );
  assertSourceIncludes(
    'authority.source.mapAuthorityStaleRenderPlan',
    'gayax-web/src/map-zone-authority.js',
    'canonicalAuthorityField: \'canonicalBaseMapLayers\', canonicalLayerCount: canonical.baseMapLayers, rendererActivated: false,',
  );
  assertSourceIncludes(
    'authority.source.rendererRuntimeSelection',
    'gayax-web/public/world-renderer.js',
    'export function resolveClientBaseMapRuntimeSelection(world) {',
  );
  assertSourceIncludes(
    'authority.source.environmentModern499',
    'gayax-web/src/environment-layout.js',
    '499: Object.freeze([400, 401, 402, 403, 404, 405, 406, 407, 408, 409]),',
  );

  return {
    schema: 1,
    source: 'direct-current-web-499-authority-and-scene-composition',
    stateConflict: {
      runtimeActivated: true,
      staleAuthorityClaimsDeferred: true,
      canonicalLayerIds: canonicalMemberIds,
      staleCanonicalMemberIds: legacyMemberIds,
      standalone410Present: true,
      environmentCompositionOmits410: true,
      residualId: 'E136-R05',
    },
    runtime499: {
      sourceField: runtime499.sourceField,
      composition: runtime499.composition,
      activationState: runtime499.activationState,
      rendererActivated: runtime499.rendererActivated,
      layerIds: runtime499.layers.map((layer) => String(layer.id)),
      rendererSelection: runtimeSelection499,
      rendererLayerIds: rendererLayers499.map((layer) => layer.sourceZoneId),
    },
    staleAuthority499,
    unresolved: {
      u03: unresolvedU03 ?? null,
      u06: unresolvedU06 ?? null,
    },
    canonicalComposition499: {
      memberZoneIds: visual499.canonicalMemberZoneIds,
      baseMapMembers: visual499.canonical.baseMapMembers,
      baseMapLayers: visual499.canonical.baseMapLayers,
      sceneCounts: {
        environment: visual499.canonical.environmentBuildingRecords,
        vegetation: visual499.canonical.vegetationRecords,
        scatter: visual499.canonical.scatterRecords,
      },
      rawSceneCounts: {
        environment: visual499.raw.environmentBuildingRecords,
        vegetation: visual499.raw.vegetationRecords,
        scatter: visual499.raw.scatterRecords,
      },
      delta: visual499.delta,
      renderPlan: visual499.renderPlan,
    },
    environmentComposition: {
      410: [...MODERN_ZONE_COMPOSITIONS[410]],
      499: [...MODERN_ZONE_COMPOSITIONS[499]],
    },
    runtime410: {
      composition: map410.baseMapRuntime.composition,
      activationState: map410.baseMapRuntime.activationState,
      layerIds: map410.baseMapRuntime.layers.map((layer) => String(layer.id)),
    },
    scenes: {
      count499: scene499,
      count410: scene410,
      combined: combinedSceneCounts,
    },
    residuals: ['E136-R05'],
  };
}

const authorityAndCompositionDirect = directAuthorityAndCompositionClosure();

function directRuntimeWiringClosure() {
  assertEqual(
    'wiring.renderer.blendWidth',
    CLIENT_MAP_LAYER_BLEND_WIDTH,
    220,
  );
  assertEqual(
    'wiring.renderer.atlasMaxLayers',
    CLIENT_BASE_MAP_ATLAS_MAX_LAYERS,
    12,
  );
  assertEqual('wiring.blend.atMinusHalfWidth', clientMapLayerBlendWeight(-220), 0);
  assertEqual('wiring.blend.atCenter', clientMapLayerBlendWeight(0), 0.5);
  assertApprox('wiring.blend.atQuarter', clientMapLayerBlendWeight(110), 0.84375);
  assertEqual('wiring.blend.atPlusHalfWidth', clientMapLayerBlendWeight(220), 1);
  assertApprox('wiring.blend.atInside20', clientMapLayerBlendWeight(20), 0.5679939894815927, 1e-12);

  const blendRects = [
    { minX: 0, minY: 0, maxX: 100, maxY: 100 },
    { minX: 300, minY: 0, maxX: 400, maxY: 100 },
    { minX: 321, minY: 0, maxX: 421, maxY: 100 },
  ];
  assertJsonEqual(
    'wiring.blend.activeBandAt220',
    resolveClientMapActiveLayerIndices(
      { minX: 100, minZ: 0, maxX: 100, maxZ: 100 },
      blendRects,
    ),
    [0, 1],
  );
  assertJsonEqual(
    'wiring.blend.weightContributionsAt220',
    resolveClientMapLayerWeights(
      { x: 100, y: 50 },
      blendRects.slice(0, 2),
    ).map((entry) => ({
      index: entry.index,
      insideDistance: entry.insideDistance,
      weight: round(entry.weight, 12),
    })),
    [
      { index: 0, insideDistance: 0, weight: 0.5 },
      { index: 1, insideDistance: -200, weight: 0.006010518407 },
    ],
  );

  const rendererPath = 'gayax-web/public/world-renderer.js';
  const shaderNeedles = {
    loopBound: 'for (int activeIndex = 0; activeIndex < 12; activeIndex += 1) {',
    blendHalfWidth:
      'const float blendHalfWidth = ${CLIENT_MAP_LAYER_BLEND_WIDTH.toFixed(1)};',
    blendSmoothstep:
      'float layerWeight = smoothstep( -blendHalfWidth, blendHalfWidth, insideDistance );',
    lightingReplacement:
      'int lightingLayer = uLightingLayerIndices[layer]; if (lightingLayer >= 0) { layerColor = texture( uLightingTextures, vec3(uv, float(lightingLayer)) ).rgb;',
    baseDetailMultiplication:
      'vec3 baseDetail = texture( uDetailTextures, vec3(detailUv, float(info.r - 1u)) ).rgb; layerColor *= baseDetail;',
    decalAlphaMix:
      'layerColor = mix( layerColor, layerColor * micro, clamp(decal.a, 0.0, 1.0) );',
    maskGateRed:
      'if (mask.r > 0u && info.g > 0u && decalLayers.x >= 0) {',
    maskGateGreen:
      'if (mask.g > 0u && info.b > 0u && decalLayers.y >= 0) {',
    maskGateBlue:
      'if (mask.b > 0u && info.a > 0u && decalLayers.z >= 0) {',
    maskGateAlpha:
      'if (mask.a > 0u && decalLayers.w >= 0) {',
    maskGateAlphaInfo3:
      'layerDetail3 = texelFetch( uDetailInfo3, ivec3(chunk, layer), 0 ).r; if (layerDetail3 > 0u) {',
    decalAlphaOnly:
      'clamp(decal.a, 0.0, 1.0)',
  };
  for (const [name, snippet] of Object.entries(shaderNeedles)) {
    assertSourceIncludes(`wiring.shader.${name}`, rendererPath, snippet);
  }
  const compactRenderer = sourceTexts.get(rendererPath).replace(/\s+/g, ' ');
  check(
    'wiring.shader.decalRgbIgnored',
    !/\bdecal\.[rgb]+\b/.test(compactRenderer),
    'decal texture only contributes alpha; RGB comes from detail texture',
  );

  const uploadNeedles = {
    s3tcGate: 'const s3tc = gl.getExtension(\'WEBGL_compressed_texture_s3tc\');',
    compressedUpload: 'gl.compressedTexImage3D( gl.TEXTURE_2D_ARRAY, level.level, internalFormat,',
    dxt1Format: 'payload.fourCC === \'DXT1\' ? s3tc.COMPRESSED_RGBA_S3TC_DXT1_EXT : s3tc.COMPRESSED_RGBA_S3TC_DXT5_EXT',
    detailConfig:
      'const detailTexture = uploadClientDetailCompressedTexture({ assets: state.textureLayers.detailAssets, expectedFourCC: \'DXT1\', wrap: gl.REPEAT, });',
    decalConfig:
      'const decalTexture = uploadClientDetailCompressedTexture({ assets: state.textureLayers.decalAssets, expectedFourCC: \'DXT5\', wrap: gl.CLAMP_TO_EDGE, });',
    lightingConfig:
      'const lightingTexture = uploadClientDetailCompressedTexture({ assets: state.textureLayers.lightingAssets, expectedFourCC: \'DXT1\', wrap: gl.CLAMP_TO_EDGE, minFilter: gl.LINEAR, });',
    detailFailure:
      'if (!detailTexture) { state.lastRebuildStage = \'detail-upload-failed\';',
    decalFallbackStatus:
      'const decalComplete = state.textureLayers.decalAssets.length === 0 || decalTextureReady;',
    detailOnlyStatus:
      'decalComplete ? \'runtime-ready\' : \'detail-only\'',
    emptyLightingInit:
      'const CLIENT_DETAIL_EMPTY_LIGHTING_LAYERS = new Int32Array( CLIENT_DETAIL_MAX_SOURCE_LAYERS, ).fill(-1);',
    lightingUploadFallback:
      'state.uploadedLightingLayerCount = lightingTexture ? state.textureLayers.lightingAssets.length : 0;',
    lightingUniformFallback:
      'const lightingLayerIndices = ( detailTextures?.lightingTexture && detailTextures?.dataTextures?.lightingLayerIndices ) ? detailTextures.dataTextures.lightingLayerIndices : CLIENT_DETAIL_EMPTY_LIGHTING_LAYERS;',
  };
  for (const [name, snippet] of Object.entries(uploadNeedles)) {
    assertSourceIncludes(`wiring.upload.${name}`, rendererPath, snippet);
  }
  assertSourceIncludes(
    'wiring.upload.detailDxt1Repeat',
    rendererPath,
    'expectedFourCC: \'DXT1\', wrap: gl.REPEAT,',
  );
  assertSourceIncludes(
    'wiring.upload.decalDxt5Clamp',
    rendererPath,
    'expectedFourCC: \'DXT5\', wrap: gl.CLAMP_TO_EDGE,',
  );
  assertSourceIncludes(
    'wiring.upload.lightingDxt1ClampLinear',
    rendererPath,
    'expectedFourCC: \'DXT1\', wrap: gl.CLAMP_TO_EDGE, minFilter: gl.LINEAR,',
  );
  assertSourceIncludes(
    'wiring.failure.decalReturnsDetailOnly',
    rendererPath,
    'state.decalTexture = decalTexture; state.uploadedDecalLayerCount = decalTexture ? state.textureLayers.decalAssets.length : 0;',
  );
  assertSourceIncludes(
    'wiring.failure.lightingNegativeShaderFallback',
    rendererPath,
    'if (lightingLayer >= 0) { layerColor = texture( uLightingTextures, vec3(uv, float(lightingLayer)) ).rgb; } else if (info.r > 0u) {',
  );

  return {
    schema: 1,
    source: 'direct-map-material-renderer-wiring-and-failure-path',
    constants: {
      blendWidth: CLIENT_MAP_LAYER_BLEND_WIDTH,
      atlasMaxLayers: CLIENT_BASE_MAP_ATLAS_MAX_LAYERS,
    },
    blendProbe: {
      weightsAtDistances: {
        minus220: clientMapLayerBlendWeight(-220),
        0: clientMapLayerBlendWeight(0),
        20: round(clientMapLayerBlendWeight(20), 12),
        110: clientMapLayerBlendWeight(110),
        220: clientMapLayerBlendWeight(220),
      },
      activeBandAt220: resolveClientMapActiveLayerIndices(
        { minX: 100, minZ: 0, maxX: 100, maxZ: 100 },
        blendRects,
      ),
      weightContributionsAt220: resolveClientMapLayerWeights(
        { x: 100, y: 50 },
        blendRects.slice(0, 2),
      ).map((entry) => ({
        index: entry.index,
        insideDistance: entry.insideDistance,
        weight: round(entry.weight, 12),
      })),
    },
    shader: {
      loopBound: 12,
      blendHalfWidthExpression: shaderNeedles.blendHalfWidth,
      lightingReplacement: true,
      baseDetailMultiplication: true,
      decalAlphaOnlyMix: true,
      decalRgbIgnored: true,
      maskGates: [
        'mask.r && info.g && decalLayers.x',
        'mask.g && info.b && decalLayers.y',
        'mask.b && info.a && decalLayers.z',
        'mask.a && info3 && decalLayers.w',
      ],
    },
    uploads: {
      s3tcExtension: 'WEBGL_compressed_texture_s3tc',
      api: 'compressedTexImage3D',
      detail: { fourCC: 'DXT1', wrap: 'REPEAT' },
      decal: { fourCC: 'DXT5', wrap: 'CLAMP_TO_EDGE' },
      lighting: {
        fourCC: 'DXT1',
        wrap: 'CLAMP_TO_EDGE',
        minFilter: 'LINEAR',
      },
    },
    failureSemantics: {
      detailUploadFailureStage: 'detail-upload-failed',
      decalFailureStatus: 'detail-only',
      lightingFailureUploadedCount: 0,
      lightingShaderFallback: 'negative-layer-index-to-base-detail',
    },
    sourceAnchors: {
      runtimeSelection: sourceAnchors.rendererRuntimeSelection,
      runtimeLayers: sourceAnchors.rendererRuntimeLayers,
      blendWidth: sourceAnchors.rendererBlendWidth,
      atlasMax: sourceAnchors.rendererAtlasMax,
      shaderBlend: sourceAnchors.rendererShaderBlend,
      shaderLoop: sourceAnchors.rendererShaderLoop,
      s3tcGate: sourceAnchors.rendererS3tcGate,
      compressedUpload: sourceAnchors.rendererCompressedUpload,
      detailDxt1: sourceAnchors.rendererDetailDxt1,
      decalDxt5: sourceAnchors.rendererDecalDxt5,
      lightingDxt1: sourceAnchors.rendererLightingDxt1,
      detailFailure: sourceAnchors.rendererDetailFailure,
      decalFailure: sourceAnchors.rendererDecalFailure,
      shaderLighting: sourceAnchors.rendererShaderLighting,
      shaderBaseDetail: sourceAnchors.rendererShaderBaseDetail,
      shaderDecalMix: sourceAnchors.rendererShaderDecalMix,
      shaderDecalAlpha: sourceAnchors.rendererShaderDecalAlpha,
      shaderMaskGate: sourceAnchors.rendererShaderMaskGate,
      lightingUniformFallback: sourceAnchors.rendererLightingFallback,
    },
    residuals: ['E136-R01', 'E136-R02', 'E136-R03'],
  };
}

const runtimeWiringDirect = directRuntimeWiringClosure();

const residualCatalog = Object.freeze([
  Object.freeze({
    id: 'E136-R01',
    status: 'open',
    owner: 'unassigned',
    level: 'B/C',
    area: 'gpu-browser-s3tc-pixel-equivalence',
    staticFact:
      'Static shader/upload/fallback wiring and compressed FourCC expectations are pinned, including S3TC and compressedTexImage3D, but no browser/GPU execution was observed.',
    closureRequirement:
      'Run controlled browser/WebGL fixtures and pixel comparisons against the client material composition and exact reference captures.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E136-R02',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'fixed-function-color-alpha-composition',
    staticFact:
      'Per-layer detail/decal/lighting stages and alpha-only decal mix are recovered, while exact original fixed-function ColorOp/AlphaOp composition after the texture stages remains unresolved.',
    closureRequirement:
      'Recover the exact fixed-function texture-stage ColorOp/AlphaOp state from client material code/state and validate it with a renderer fixture.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E136-R03',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'complete-nif-and-fixed-function-state',
    staticFact:
      'The Web material path records diffuse, alpha, wrap/filter/UV, stencil draw mode, and texture fallback, but complete specular, emissive, glossiness, applyMode, stencil, z-buffer, and vertex-color behavior remains unclosed.',
    closureRequirement:
      'Enumerate and bind the full original material/NIF fixed-function state, then verify parity in browser and native/reference captures.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E136-R04',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'realtree-spt-dds-runtime-pipeline',
    staticFact:
      'gayax.ini defaults UseRealTree=true; realtree.grs contains 139 SPT entries and realtree_dds.grs contains 268 DDS entries, while Web fixes VEGETATION_USE_REAL_TREE=false and has no RealTree importer/runtime path.',
    closureRequirement:
      'Decide whether Web must implement the SPT+DDS UseRealTree=true branch, then add parsers, materials, placement, and runtime fixture/integration evidence without weakening the classic fallback.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E136-R05',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'standalone410-canonical499-composition-and-407-seam',
    staticFact:
      'Runtime 499 now resolves canonical 11 layers 400..410 while stale authority metadata still says deferred; MODERN_ZONE_COMPOSITIONS and scene totals still exclude 410; 407/410 seam mismatch ratio is 2.35 and base410 DDS/PNG differ heavily.',
    closureRequirement:
      'Resolve the dual authority and composition metadata, preserve standalone 410, and decide the 407/410 seam treatment with runtime rendering evidence.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E136-R06',
    status: 'open',
    owner: 'unassigned',
    level: 'A/B-static/C-runtime',
    area: 'zone599-neighbor-foreign-hits-and-slot-retention',
    staticFact:
      'A deterministic 37-offset/400-cell scan around zone 599 resolves 60 current chunks to 60 unique targets, with 31 foreign hits all resolving to zone 405 (first at 1011,1023); candidate coordinates do not prove 64-slot occupancy or pending retention.',
    closureRequirement:
      'Observe live selector update/queue behavior to prove slot occupancy and retention, then decide whether foreign neighbor resolution is acceptable or must be constrained.',
    runtimeClaim: false,
  }),
]);

const implementationRequirements = Object.freeze([
  Object.freeze({
    id: 'E136-I01',
    area: 'environment-material-recompute',
    requirement:
      'Recompute every environment GRS model and texture binding, then keep the recovered diffuse/alpha/wrap/filter/UV/stencil profile reproducible.',
    residualIds: ['E136-R02', 'E136-R03'],
  }),
  Object.freeze({
    id: 'E136-I02',
    area: 'detail-mask-compressed-texture-pipeline',
    requirement:
      'Recompute detailinfo, layer masks, detail/map DDS inventories, and preserve the terrain shader and DXT upload/fallback contract.',
    residualIds: ['E136-R01', 'E136-R02', 'E136-R03'],
  }),
  Object.freeze({
    id: 'E136-I03',
    area: 'realtree-source-and-runtime-boundary',
    requirement:
      'Keep the realtree SPT/DDS archive inventory and UseRealTree contradiction visible; do not claim the true branch from classic fallback code.',
    residualIds: ['E136-R04'],
  }),
  Object.freeze({
    id: 'E136-I04',
    area: 'base410-and-seam-composition',
    requirement:
      'Preserve the direct base410 DDS/PNG comparison, seam matrices, standalone 410 world, and canonical 11-layer 499 distinction.',
    residualIds: ['E136-R05'],
  }),
  Object.freeze({
    id: 'E136-I05',
    area: 'selector-neighbor-authority',
    requirement:
      'Keep client PE table decoding, zones.txt byte parity, zone599 raw/corrected rectangles, and the 37-offset neighbor census reproducible.',
    residualIds: ['E136-R06'],
  }),
  Object.freeze({
    id: 'E136-I06',
    area: 'exact-set-evidence-and-runtime-boundary',
    requirement:
      'Emit deterministic exact-set artifacts, verify byte-for-byte readback, and keep every runtime/GPU/retention claim explicitly open.',
    residualIds: ['E136-R01', 'E136-R04', 'E136-R05'],
  }),
]);

const findings = Object.freeze([
  Object.freeze({
    id: 'E136-F01',
    area: 'seam-world-census-correction',
    result:
      'Both legacy and canonical499 seam scans span 5 multi-layer worlds; the former 6-world expectation was corrected because standalone 410 has no legacy neighbor seam.',
    evidence: {
      legacyWorldCount: 6,
      legacySeamWorldCount: base410AndSeamDirect.legs.legacy.summary.worlds,
      legacySeams: base410AndSeamDirect.legs.legacy.summary.seams,
      canonicalSeamWorldCount:
        base410AndSeamDirect.legs.canonical499.summary.worlds,
      canonicalSeams: base410AndSeamDirect.legs.canonical499.summary.seams,
    },
  }),
  Object.freeze({
    id: 'E136-F02',
    area: 'base410-dds-png-and-seams',
    result:
      'The Web raster path still consumes PNG while the original archive carries DXT1 DDS; the encoded pixels diverge heavily and canonical 499 adds one high-contrast 407/410 seam.',
    evidence: {
      comparison: base410AndSeamDirect.base410.comparison,
      runtimeAlignment: base410AndSeamDirect.base410.runtimeAlignment,
      addedSeamRatios: Object.fromEntries(
        base410AndSeamDirect.legs.canonical499.addedSeams.map((seam) => [
          seam.layers.join('/'),
          seam.mismatchRatio,
        ]),
      ),
    },
  }),
  Object.freeze({
    id: 'E136-F03',
    area: 'environment-material-profile',
    result:
      'All 626 environment assets and 1,269 texture descriptors recompute against direct GRS data; 11,270 visible shapes are emitted, with only 25 material-colored untextured shapes.',
    evidence: {
      counts: environmentDirect.counts,
      materials: environmentDirect.materials,
      textures: environmentDirect.textures,
    },
  }),
  Object.freeze({
    id: 'E136-F04',
    area: 'detail-mask-and-compressed-textures',
    result:
      'Direct detailinfo has 3,000 chunk rows and 268 detail DDS entries; six world layouts reconcile exactly, while shader wiring proves alpha-only decal mixing and deterministic fallback behavior.',
    evidence: {
      info: detailDirect.info,
      textures: detailDirect.textures,
      maskTotals: {
        zones: detailDirect.masks.zones,
        chunksWithLayerMask: detailDirect.masks.chunksWithLayerMask,
        chunksWithEnabledLayer: detailDirect.masks.chunksWithEnabledLayer,
        chunksWithMissingDecalAndMask:
          detailDirect.masks.chunksWithMissingDecalAndMask,
      },
      worldLayouts: detailDirect.worldLayouts,
    },
  }),
  Object.freeze({
    id: 'E136-F05',
    area: 'etc-interior-material-fallback',
    result:
      'All three ETC packages, nine canonical NIF scenes, eight RAW files, and 12,000 output primitives reconcile directly; unresolved block types remain isolated to zones 222 and 520.',
    evidence: {
      counts: etcDirect.counts,
      packages: etcDirect.packages,
      residuals: etcDirect.residuals,
    },
  }),
  Object.freeze({
    id: 'E136-F06',
    area: 'realtree-default-config-contradiction',
    result:
      'Raw gayax.ini selects UseRealTree=true, matching the audit reverse-engineering value but contradicting the audit direct claim and both the Web constant and archive flag.',
    evidence: realTreeDirect.contradiction,
  }),
  Object.freeze({
    id: 'E136-F07',
    area: '499-canonical-runtime-vs-stale-metadata',
    result:
      '499 runtime selection is canonical 11 layers 400..410, yet stale authority metadata and environment composition still describe or retain only 10 layers and keep standalone 410 separate.',
    evidence: {
      stateConflict: authorityAndCompositionDirect.stateConflict,
      runtime499: authorityAndCompositionDirect.runtime499,
      environmentComposition:
        authorityAndCompositionDirect.environmentComposition,
      scenes: authorityAndCompositionDirect.scenes,
    },
  }),
  Object.freeze({
    id: 'E136-F08',
    area: 'selector-and-neighbor-authority',
    result:
      'The PE neighbor table and GBK zones table reproduce exactly; 599 retains its Y+10 raw/corrected split, and the 400-cell neighbor scan yields 31 foreign zone405 hits that require runtime retention evidence.',
    evidence: {
      selectorSource: selectorAndNeighborDirect.selectorSource,
      neighborTable: selectorAndNeighborDirect.neighborTable,
      zone599: selectorAndNeighborDirect.zone599,
      regionTotals: selectorAndNeighborDirect.regionCensus.totals,
    },
  }),
  Object.freeze({
    id: 'E136-F09',
    area: 'renderer-static-wiring',
    result:
      'Renderer constants, shader loop/blend, S3TC upload expectations, alpha-only decal mixing, mask gates, and failure fallbacks are source-anchored; GPU/browser equivalence remains open.',
    evidence: {
      constants: runtimeWiringDirect.constants,
      shader: runtimeWiringDirect.shader,
      uploads: runtimeWiringDirect.uploads,
      failureSemantics: runtimeWiringDirect.failureSemantics,
    },
  }),
]);

const closureSummaryCounts = Object.freeze({
  environmentAssets: environmentDirect.counts.assets,
  environmentComponents: environmentDirect.counts.components,
  environmentCanonicalNifs: environmentDirect.counts.canonicalNifs,
  environmentOutputShapes: environmentDirect.counts.outputShapes,
  environmentVertices: environmentDirect.counts.vertices,
  environmentTriangles: environmentDirect.counts.triangles,
  environmentTextures: environmentDirect.textures.directOutputCount,
  detailInfoRows: detailDirect.info.rows,
  detailTextures: detailDirect.textures.detailEntries,
  detailReferencedTextures: detailDirect.textures.referenced,
  detailMaskZones: detailDirect.masks.zones,
  base410ExactRgbPixels: base410AndSeamDirect.base410.comparison.exactRgbPixels,
  seamLegacy: base410AndSeamDirect.legs.legacy.summary.seams,
  seamCanonical499:
    base410AndSeamDirect.legs.canonical499.summary.seams,
  seamHighContrastLegacy:
    base410AndSeamDirect.legs.legacy.summary.highContrast,
  seamHighContrastCanonical499:
    base410AndSeamDirect.legs.canonical499.summary.highContrast,
  selectorRecords: selectorAndNeighborDirect.selectorSource.records,
  neighborOffsets: selectorAndNeighborDirect.neighborTable.offsets.length,
  neighborRegionChunks: selectorAndNeighborDirect.regionCensus.totals.chunks,
  neighborRegionMapped: selectorAndNeighborDirect.regionCensus.totals.mapped,
  neighborRegionRecovered:
    selectorAndNeighborDirect.regionCensus.totals.neighborRecovered,
  neighborForeignHits:
    selectorAndNeighborDirect.regionCensus.totals.foreignHits,
  etcPackages: etcDirect.packages.length,
  etcZones: etcDirect.zones.length,
  etcPrimitives: etcDirect.counts.primitives,
  etcVertices: etcDirect.counts.vertexCount,
  etcTriangles: etcDirect.counts.triangleCount,
  etcTextures: etcDirect.counts.textures,
  realtreeSptEntries: realTreeDirect.spt.sptCount,
  realtreeSptBytes: realTreeDirect.spt.totalSptBytes,
  realtreeDdsEntries: realTreeDirect.dds.decodedCount,
  realtreeDdsBytes: realTreeDirect.dds.totalDecodedBytes,
  runtime499Layers: authorityAndCompositionDirect.runtime499.layerIds.length,
  runtime499Environment:
    authorityAndCompositionDirect.scenes.count499.environment,
  runtime499Vegetation:
    authorityAndCompositionDirect.scenes.count499.vegetation,
  runtime499Scatter:
    authorityAndCompositionDirect.scenes.count499.scatter,
  combinedEnvironment:
    authorityAndCompositionDirect.scenes.combined.environment,
  combinedVegetation:
    authorityAndCompositionDirect.scenes.combined.vegetation,
  combinedScatter:
    authorityAndCompositionDirect.scenes.combined.scatter,
  residuals: residualCatalog.length,
});

const documentHeader = Object.freeze({
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
});

const commonProvenance = Object.freeze({
  generatedBy: scriptRelativePath,
  canonicalInputs: Object.keys(INPUT_SPECS),
  workspaceSnapshots: SOURCE_SNAPSHOT_PATHS,
  generationOrder: [
    'read frozen client/GRS/import inputs byte-for-byte',
    'independently recompute environment, detail, seam, selector, ETC, RealTree, authority, and renderer wiring closures',
    'anchor current working-tree source lines without treating snapshots as globally frozen',
    'emit exact-set six JSON documents with manifest self-exclusion',
    'read back every emitted file byte-for-byte',
  ],
  issuePolicy:
    'Issue #94 is metadata only; verifier performs no GitHub or network operation',
});

const assetSourceMatrixDocument = {
  schema: 'gayax.e136.asset-source-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  ...documentHeader,
  inputs: inputArtifacts,
  workspaceInputs: sourceSnapshots,
  sourceAnchors: {
    environmentExtraBlocks: sourceAnchors.environmentExtraBlocks,
    environmentTextureResolution:
      sourceAnchors.environmentTextureResolution,
    environmentMaterialColor: sourceAnchors.environmentMaterialColor,
    environmentAlpha: sourceAnchors.environmentAlpha,
    vegetationRealTreeFlag: sourceAnchors.vegetationRealTreeFlag,
    vegetationAuditFalseClaim: sourceAnchors.vegetationAuditFalseClaim,
    nifParser: sourceAnchors.nifParser,
    nifTextureIdentity: sourceAnchors.nifTextureIdentity,
    nifSceneLods: sourceAnchors.nifSceneLods,
    grsDecodeResource: sourceAnchors.grsDecodeResource,
    grsDecodeEntry: sourceAnchors.grsDecodeEntry,
    detailInfoParser: sourceAnchors.detailInfoParser,
    detailLayerMasks: sourceAnchors.detailLayerMasks,
    detailDdsInspector: sourceAnchors.detailDdsInspector,
    detailDdsDecoder: sourceAnchors.detailDdsDecoder,
    detailCompositeCandidate: sourceAnchors.detailCompositeCandidate,
    detailWorldLayout: sourceAnchors.detailWorldLayout,
    etcExtraBlocks: sourceAnchors.etcExtraBlocks,
    etcRawHeight: sourceAnchors.etcRawHeight,
    etcConvert: sourceAnchors.etcConvert,
  },
  rows: [
    {
      domain: 'environment',
      packages: environmentDirect.packages,
      source: environmentDirect.source,
      counts: environmentDirect.counts,
      textureAliasCounts: environmentDirect.textures.aliasCounts,
      descriptorReconciliation:
        environmentDirect.textures.descriptorReconciliation,
    },
    {
      domain: 'detail-and-map-dds',
      source: detailDirect.source,
      info: detailDirect.info,
      textures: detailDirect.textures,
      maskTotals: {
        zones: detailDirect.masks.zones,
        layEntries: detailDirect.masks.layEntries,
        chunksWithLayerMask: detailDirect.masks.chunksWithLayerMask,
        chunksWithEnabledLayer: detailDirect.masks.chunksWithEnabledLayer,
      },
    },
    {
      domain: 'base410',
      source: base410AndSeamDirect.source,
      base410: base410AndSeamDirect.base410,
    },
    {
      domain: 'etc-interiors',
      source: etcDirect.source,
      packages: etcDirect.packages,
      counts: etcDirect.counts,
      auxiliaryNifs: etcDirect.auxiliaryNifs,
    },
    {
      domain: 'realtree',
      source: realTreeDirect.source,
      contradiction: realTreeDirect.contradiction,
      spt: realTreeDirect.spt,
      png: realTreeDirect.png,
      dds: realTreeDirect.dds,
    },
    {
      domain: 'selector-language-table-and-zone-data',
      source: selectorAndNeighborDirect.source,
      selectorSource: selectorAndNeighborDirect.selectorSource,
      neighborTable: selectorAndNeighborDirect.neighborTable,
    },
  ],
  summary: {
    domains: 6,
    environmentPackages: environmentDirect.packages.length,
    environmentAssets: environmentDirect.counts.assets,
    environmentTextures: environmentDirect.textures.directOutputCount,
    base410DdsBytes: base410AndSeamDirect.base410.dds.bytes,
    base410PngBytes: base410AndSeamDirect.base410.png.bytes,
    etcPackages: etcDirect.packages.length,
    etcZones: etcDirect.zones.length,
    etcTextures: etcDirect.counts.textures,
    realtreeSptEntries: realTreeDirect.spt.sptCount,
    realtreeDdsEntries: realTreeDirect.dds.decodedCount,
    selectorRecords: selectorAndNeighborDirect.selectorSource.records,
  },
  residuals: residualCatalog,
};

const materialPipelineMatrixDocument = {
  schema: 'gayax.e136.material-pipeline-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  ...documentHeader,
  sourceAnchors: {
    rendererRuntimeSelection: sourceAnchors.rendererRuntimeSelection,
    rendererRuntimeLayers: sourceAnchors.rendererRuntimeLayers,
    rendererBlendWidth: sourceAnchors.rendererBlendWidth,
    rendererAtlasMax: sourceAnchors.rendererAtlasMax,
    rendererShaderBlend: sourceAnchors.rendererShaderBlend,
    rendererShaderLoop: sourceAnchors.rendererShaderLoop,
    rendererS3tcGate: sourceAnchors.rendererS3tcGate,
    rendererCompressedUpload: sourceAnchors.rendererCompressedUpload,
    rendererDetailDxt1: sourceAnchors.rendererDetailDxt1,
    rendererDecalDxt5: sourceAnchors.rendererDecalDxt5,
    rendererLightingDxt1: sourceAnchors.rendererLightingDxt1,
    rendererDetailFailure: sourceAnchors.rendererDetailFailure,
    rendererDecalFailure: sourceAnchors.rendererDecalFailure,
    rendererShaderLighting: sourceAnchors.rendererShaderLighting,
    rendererShaderBaseDetail: sourceAnchors.rendererShaderBaseDetail,
    rendererShaderDecalMix: sourceAnchors.rendererShaderDecalMix,
    rendererShaderDecalAlpha: sourceAnchors.rendererShaderDecalAlpha,
    rendererShaderMaskGate: sourceAnchors.rendererShaderMaskGate,
    rendererLightingFallback: sourceAnchors.rendererLightingFallback,
  },
  environment: {
    materials: environmentDirect.materials,
    materialColoredByKind: environmentDirect.materialColoredByKind,
    materialColoredAssets: environmentDirect.materialColoredAssets,
    textureReconciliation: environmentDirect.reconciliation,
  },
  detail: {
    info: detailDirect.info,
    textures: detailDirect.textures,
    masks: {
      activeMaskBitsByChannel:
        detailDirect.masks.activeMaskBitsByChannel,
      enabledMacroCellsByChannel:
        detailDirect.masks.enabledMacroCellsByChannel,
      chunksWithLayerMask: detailDirect.masks.chunksWithLayerMask,
      chunksWithEnabledLayer: detailDirect.masks.chunksWithEnabledLayer,
      chunksWithMissingDecalAndMask:
        detailDirect.masks.chunksWithMissingDecalAndMask,
      archiveMismatches: detailDirect.masks.archiveMismatches,
      zonesSummary: detailDirect.masks.zonesSummary,
    },
    worldLayouts: detailDirect.worldLayouts,
    compositeCandidate: detailDirect.compositeCandidate,
  },
  renderer: runtimeWiringDirect,
  etc: {
    counts: etcDirect.counts,
    zones: etcDirect.zones.map((zone) => ({
      zoneId: zone.zoneId,
      nifBytes: zone.nifBytes,
      nifSha256: zone.nifSha256,
      blockCount: zone.blockCount,
      parsedBlockCount: zone.parsedBlockCount,
      summary: zone.summary,
      conversion: zone.conversion,
      unresolvedBlockTypes: zone.unresolvedBlockTypes,
      usedTextureFiles: zone.usedTextureFiles,
    })),
    textures: {
      unique: etcDirect.textures.unique,
      originalPng: etcDirect.textures.originalPng,
      ddsFallback: etcDirect.textures.ddsFallback,
      unresolved: etcDirect.textures.unresolved,
      derivedZone520: etcDirect.textures.derivedZone520,
    },
  },
  realtree: realTreeDirect,
  stageMatrix: [
    {
      stage: 'nif-environment-material-binding',
      staticStatus: 'recomputed',
      runtimeStatus: 'open',
      residualIds: ['E136-R02', 'E136-R03'],
    },
    {
      stage: 'detailinfo-layer-mask-decode',
      staticStatus: 'recomputed',
      runtimeStatus: 'wired-static-only',
      residualIds: ['E136-R01'],
    },
    {
      stage: 'terrain-base-detail-decal-lighting-shader',
      staticStatus: 'source-anchored',
      runtimeStatus: 'open',
      residualIds: ['E136-R01', 'E136-R02'],
    },
    {
      stage: 's3tc-compressed-texture-array-upload',
      staticStatus: 'source-anchored',
      runtimeStatus: 'open',
      residualIds: ['E136-R01'],
    },
    {
      stage: 'realtree-spt-dds',
      staticStatus: 'archive-recomputed',
      runtimeStatus: 'not-implemented-web-fallback-only',
      residualIds: ['E136-R04'],
    },
  ],
  summary: {
    stages: 5,
    environmentShapes: environmentDirect.counts.outputShapes,
    detailTextures: detailDirect.textures.detailEntries,
    detailWorldLayouts: Object.keys(detailDirect.worldLayouts).length,
    etcZones: etcDirect.zones.length,
    realtreeSptEntries: realTreeDirect.spt.sptCount,
    realtreeDdsEntries: realTreeDirect.dds.decodedCount,
  },
  residuals: residualCatalog.filter((entry) => (
    ['E136-R01', 'E136-R02', 'E136-R03', 'E136-R04'].includes(entry.id)
  )),
};

const seamNeighborhoodMatrixDocument = {
  schema: 'gayax.e136.seam-neighborhood-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  ...documentHeader,
  sourceAnchors: {
    seamSharedBoundary: sourceAnchors.seamSharedBoundary,
    clientMapStaleAuthority: sourceAnchors.clientMapStaleAuthority,
    clientMapStaleOwner: sourceAnchors.clientMapStaleOwner,
    authorityStalePlan: sourceAnchors.authorityStalePlan,
    authorityUnresolvedU03: sourceAnchors.authorityUnresolvedU03,
    authorityUnresolvedU06: sourceAnchors.authorityUnresolvedU06,
    environmentModernCompositions:
      sourceAnchors.environmentModernCompositions,
  },
  base410AndSeams: base410AndSeamDirect,
  selectorAndNeighborhood: selectorAndNeighborDirect,
  authorityAndComposition: authorityAndCompositionDirect,
  summary: {
    legacy: base410AndSeamDirect.legs.legacy.summary,
    canonical499: base410AndSeamDirect.legs.canonical499.summary,
    addedCanonicalSeams:
      base410AndSeamDirect.legs.canonical499.addedSeams.length,
    selectorRecords: selectorAndNeighborDirect.selectorSource.records,
    neighborOffsets: selectorAndNeighborDirect.neighborTable.offsets.length,
    neighborCensus: selectorAndNeighborDirect.regionCensus.totals,
    runtime499Layers:
      authorityAndCompositionDirect.runtime499.layerIds.length,
    combinedSceneCounts: authorityAndCompositionDirect.scenes.combined,
  },
  residuals: residualCatalog.filter((entry) => (
    ['E136-R05', 'E136-R06'].includes(entry.id)
  )),
};

assertEqual(
  'matrices.assetSource.realtreeSptCount',
  assetSourceMatrixDocument.summary.realtreeSptEntries,
  139,
);
assertEqual(
  'matrices.assetSource.realtreeDdsCount',
  assetSourceMatrixDocument.summary.realtreeDdsEntries,
  268,
);
assertEqual(
  'matrices.material.environmentShapes',
  materialPipelineMatrixDocument.summary.environmentShapes,
  11_270,
);
assertEqual(
  'matrices.material.detailTextures',
  materialPipelineMatrixDocument.summary.detailTextures,
  268,
);
assertEqual(
  'matrices.seam.legacyWorldCount',
  seamNeighborhoodMatrixDocument.summary.legacy.worlds,
  5,
);
assertEqual(
  'matrices.seam.canonicalWorldCount',
  seamNeighborhoodMatrixDocument.summary.canonical499.worlds,
  5,
);
assertEqual(
  'matrices.seam.selectorRecords',
  seamNeighborhoodMatrixDocument.summary.selectorRecords,
  49,
);
assertEqual(
  'matrices.seam.foreignHits',
  seamNeighborhoodMatrixDocument.summary.neighborCensus.foreignHits,
  31,
);

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions
    .filter((entry) => !entry.pass)
    .map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const evidenceAssertions = assertions.map((entry) => ({ ...entry }));
assertEqual(
  'assertions.beforeEvidence.failed',
  beforeEvidenceAssertions.failed,
  0,
);
assertEqual(
  'assertions.beforeEvidence.unique',
  beforeEvidenceAssertions.uniqueIds,
  beforeEvidenceAssertions.total,
);

const implementationContractDocument = {
  schema: 'gayax.e136.material-pipeline-implementation-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  ...documentHeader,
  title: ROUND.title,
  provenance: commonProvenance,
  staticBoundary: {
    rootCauseAndStaticReconciliationClosed: true,
    runtimePixelAndRetentionParityClosed: false,
    runtimeClaim: false,
    browserOrGpuExecuted: false,
    owner: 'unassigned',
  },
  findings,
  implementationRequirements,
  closureMatrix: implementationRequirements.map((requirement) => ({
    id: requirement.id,
    area: requirement.area,
    staticClosed: true,
    runtimeClosed: false,
    ledgerStatusEffect: 'none',
    runtimeClaim: false,
    residualIds: requirement.residualIds,
  })),
  residuals: residualCatalog,
  openResidualCount: residualCatalog.length,
  summary: closureSummaryCounts,
  assertionsBeforeEvidence: beforeEvidenceAssertions,
  readonlyBoundary: READONLY_BOUNDARY,
};

for (const requirement of implementationRequirements) {
  const matrixRow = implementationContractDocument.closureMatrix.find(
    (entry) => entry.id === requirement.id,
  );
  assertJsonEqual(
    `implementationContract.closure.${requirement.id}.residuals`,
    matrixRow?.residualIds,
    requirement.residualIds,
  );
}
assertEqual(
  'implementationContract.openResidualCount',
  implementationContractDocument.openResidualCount,
  6,
);
assertJsonEqual(
  'implementationContract.residualIds',
  implementationContractDocument.residuals.map((entry) => entry.id),
  [
    'E136-R01',
    'E136-R02',
    'E136-R03',
    'E136-R04',
    'E136-R05',
    'E136-R06',
  ],
);

const evidenceDocument = {
  schema: 'gayax.e136.material-pipeline-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  ...documentHeader,
  title: ROUND.title,
  evidenceGrades: {
    A: 'Frozen client/GRS/import bytes, SHA-256 identities, direct GRS/PE table decoding, NIF/geometry/texture recomputation, and exact fixture vectors.',
    'A/B-static':
      'Recovered material/shader/upload semantics, selector neighbor authority, detail/mask layout, seam composition, and canonical 499 authority.',
    'B-observed-web':
      'Current working-tree source anchors and observed environment/vegetation/scatter scene counts; claimedGloballyFrozen=false.',
    C: 'GPU/browser pixel equivalence, exact fixed-function state, RealTree runtime execution, 407/410 runtime treatment, and live selector slot retention remain unobserved.',
  },
  provenance: commonProvenance,
  inputs: inputArtifacts,
  workspaceInputs: sourceSnapshots,
  sourceAnchors,
  recomputed: {
    environment: environmentDirect,
    detail: detailDirect,
    base410AndSeams: base410AndSeamDirect,
    selectorAndNeighborhood: selectorAndNeighborDirect,
    etc: etcDirect,
    realtree: realTreeDirect,
    authorityAndComposition: authorityAndCompositionDirect,
    runtimeWiring: runtimeWiringDirect,
  },
  findings,
  residuals: residualCatalog,
  implementationRequirements,
  readonlyBoundary: READONLY_BOUNDARY,
  assertions: evidenceAssertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts: closureSummaryCounts,
  },
};

const assetSourceMatrixText = stableJson(assetSourceMatrixDocument);
const materialPipelineMatrixText = stableJson(materialPipelineMatrixDocument);
const seamNeighborhoodMatrixText = stableJson(seamNeighborhoodMatrixDocument);
const implementationContractText = stableJson(implementationContractDocument);
const evidenceText = stableJson(evidenceDocument);

const computedTexts = new Map([
  ['asset-source-matrix.json', assetSourceMatrixText],
  ['evidence.json', evidenceText],
  ['implementation-contract.json', implementationContractText],
  ['material-pipeline-matrix.json', materialPipelineMatrixText],
  ['seam-neighborhood-matrix.json', seamNeighborhoodMatrixText],
]);

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    buffer,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}
function manifestEntry(relativePath, text) {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
}

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptText = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: lineCount(scriptText),
  sha256: sha256(scriptBuffer),
};

const manifestDocument = {
  schema: 'gayax.e136.material-pipeline-closure-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  ...documentHeader,
  title: ROUND.title,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  provenance: commonProvenance,
  inputs: inputArtifacts,
  workspaceInputs: sourceSnapshots,
  outputs: {
    assetSourceMatrix: manifestEntry(
      `${outputDirectoryRelative}/asset-source-matrix.json`,
      assetSourceMatrixText,
    ),
    evidence: manifestEntry(
      `${outputDirectoryRelative}/evidence.json`,
      evidenceText,
    ),
    implementationContract: manifestEntry(
      `${outputDirectoryRelative}/implementation-contract.json`,
      implementationContractText,
    ),
    materialPipelineMatrix: manifestEntry(
      `${outputDirectoryRelative}/material-pipeline-matrix.json`,
      materialPipelineMatrixText,
    ),
    seamNeighborhoodMatrix: manifestEntry(
      `${outputDirectoryRelative}/seam-neighborhood-matrix.json`,
      seamNeighborhoodMatrixText,
    ),
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
for (const [fileName, text] of computedTexts) {
  if (text.includes(manifestHash)) {
    throw new Error(
      `${fileName} unexpectedly contains the manifest hash`,
    );
  }
}
computedTexts.set('manifest.json', manifestText);

const computedNames = [...computedTexts.keys()].sort();
assertJsonEqual('outputs.exactSetNames', computedNames, OUTPUT_NAMES);

function inspectOutputDirectory() {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const unexpectedEntries = directoryEntries
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = directoryEntries
    .filter((entry) => (
      OUTPUT_NAMES.includes(entry.name)
      && (entry.isSymbolicLink() || !entry.isFile())
    ))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entryNames.includes(name),
  );
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

const beforeWrite = inspectOutputDirectory();
if (
  beforeWrite.directoryError !== null
  || beforeWrite.unexpectedEntries.length !== 0
  || beforeWrite.expectedNonRegularEntries.length !== 0
) {
  throw new Error(
    `pre-write output shape violation: ${JSON.stringify(beforeWrite, null, 2)}`,
  );
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      computedTexts.get(fileName),
      { encoding: 'utf8' },
    );
  }
} else if (!beforeWrite.exists) {
  throw new Error(
    `output directory does not exist for readback: ${outputDirectory}`,
  );
}

const afterWrite = inspectOutputDirectory();
const readbackMismatches = [];
const blockedEntries = new Set(
  afterWrite.expectedNonRegularEntries.map((entry) => entry.name),
);
for (const fileName of OUTPUT_NAMES) {
  const targetPath = path.join(outputDirectory, fileName);
  if (blockedEntries.has(fileName)) {
    readbackMismatches.push({
      entry: fileName,
      reason: 'non-regular-file-or-symlink',
    });
    continue;
  }
  if (
    !afterWrite.exists
    || afterWrite.missingExpectedEntries.includes(fileName)
  ) {
    readbackMismatches.push({ entry: fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = Buffer.from(computedTexts.get(fileName), 'utf8');
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      entry: fileName,
      reason:
        onDisk.length === expected.length
          ? 'byte-mismatch'
          : 'length-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions
    .filter((entry) => !entry.pass)
    .map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const shapeViolation = (
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0
);
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
        },
      },
      null,
      2,
    ),
  );
}

const outputIdentity = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const identity = identityForText(computedTexts.get(fileName));
    return [
      fileName,
      {
        bytes: identity.bytes,
        lines: identity.lines,
        sha256: identity.sha256,
      },
    ];
  }),
);

const result = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertions: finalAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
  },
  script: scriptIdentity,
  files: outputIdentity,
  counts: closureSummaryCounts,
};

process.stdout.write(`${stableJson(result)}`);
