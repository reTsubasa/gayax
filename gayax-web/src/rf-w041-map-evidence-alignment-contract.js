import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(moduleDirectory, '..');

export const RF_W041_REPO_ROOT = path.resolve(webRoot, '..');
export const RF_W041_WORK_ITEM = 'RF-W041';
export const RF_W041_ISSUE = '#124';
export const RF_W041_ISSUE_NUMBER = 124;
export const RF_W041_ROUND = 123;
export const RF_W041_DATE = '2026-12-19';
export const RF_W041_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W041_WORK_RECORD_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-123-RF-W041-地图证据对齐与失败闭合合同.md';
export const RF_W041_CONTRACT_SCHEMA =
  'gayax-rf-w041-map-evidence-alignment-contract-v1';
export const RF_W041_RESIDUAL_REGISTER_SCHEMA =
  'gayax-rf-w041-map-evidence-alignment-residual-register-v1';
export const RF_W041_STATUS =
  'shadow-alignment-verified-runtime-open';

export const RF_W041_ACTIVE_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '199',
  '220',
  '221',
  '222',
  '299',
  '320',
  '321',
  '322',
  '399',
  '410',
  '499',
  '520',
  '599',
]);
export const RF_W041_OUTDOOR_ZONE_IDS = Object.freeze([
  '199',
  '299',
  '399',
  '410',
  '499',
  '599',
]);
export const RF_W041_INTERIOR_ZONE_IDS = Object.freeze([
  '120',
  '121',
  '122',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '322',
  '520',
]);
export const RF_W041_CANONICAL_INTERIOR_SCENE_IDS = Object.freeze([
  '120',
  '121',
  '131',
  '220',
  '221',
  '222',
  '320',
  '321',
  '520',
]);
export const RF_W041_ALIAS_MAP = Object.freeze({
  122: '222',
  322: '222',
});
export const RF_W041_SHADOW_ZONE_IDS = Object.freeze(['420']);
export const RF_W041_SERVER_TERRAIN_PRESENT_IDS = Object.freeze([
  '121',
  '122',
  '131',
  '199',
  '221',
  '222',
  '299',
  '321',
  '322',
  '399',
  '410',
  '499',
  '599',
]);
export const RF_W041_TERRAIN_MISSING_IDS = Object.freeze([
  '120',
  '220',
  '320',
  '520',
]);
export const RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS = Object.freeze([
  '220',
  '320',
]);
export const RF_W041_FALLBACK_ZERO_ZONE_IDS = Object.freeze([
  '120',
  '220',
  '320',
  '520',
]);
export const RF_W041_AUTHORITATIVE_ZERO_ZONE_IDS = Object.freeze(['410']);

const REPO_PATH = RF_W041_REPO_ROOT;
const E144_DIRECTORY =
  'gayax-web/output/reverse-e144-active-interior-grounding-baseline';
const E147_DIRECTORY =
  'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure';
const E148_DIRECTORY =
  'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure';
const W036_DIRECTORY =
  'gayax-web/output/rf-w036-scene-grounding-alignment';
const W038_DIRECTORY =
  'gayax-web/output/rf-w038-base-only-code2-authority';

function pinnedFile(bytes, sha256) {
  return Object.freeze({ bytes, sha256 });
}

export const RF_W041_FROZEN_INPUTS = Object.freeze([
  Object.freeze({
    id: 'E144',
    directory: E144_DIRECTORY,
    role: 'eleven-active-interior-grounding-baseline',
    files: Object.freeze({
      'acceptance-contract.json': pinnedFile(
        5_634_089,
        '09a93416df9844315032151ad0ac24d2214cbf983977c5252a0db18919d95ebb',
      ),
      'active-interior-coverage-matrix.json': pinnedFile(
        93_753,
        '81c859cf4d526f69f49aed8010884badf29323eb54dc17db1010888f8936d30d',
      ),
      'evidence.json': pinnedFile(
        8_468_439,
        'c9e43dba6d8f3289b718b456aef37738db921a3800feac999ad857d3fd21fee4',
      ),
      'grounding-candidate-matrix.json': pinnedFile(
        171_893,
        'dd70c8dd042df6071906992f55b4ef3ae5102a300939e965b834a82282de1074',
      ),
      'manifest.json': pinnedFile(
        5_644_213,
        'b6bdf58213f3fd12c6707b699a21073a813d5bc8e0480165a432aea0fc97d3be',
      ),
      'source-transform-contract.json': pinnedFile(
        87_801,
        '8e77779db26c66e8cd35c9f3711cfdef80e84389e83964a1223cab1d9e467dd1',
      ),
    }),
  }),
  Object.freeze({
    id: 'E147',
    directory: E147_DIRECTORY,
    role: 'eleven-active-interior-nif-transform-bridge-terrain-closure',
    files: Object.freeze({
      'acceptance-contract.json': pinnedFile(
        176_357,
        '9083b4de191980418cd1a2ed99925752d2c60eeac5f10c21ab525ee01256c326',
      ),
      'bridge-footprint-candidate-matrix.json': pinnedFile(
        1_590_280,
        '6d3c7439adf9a0b543f4e888814f1812710f47ef142c28eabf0a2b14096d38d7',
      ),
      'evidence.json': pinnedFile(
        194_163,
        '13e44d1d8a4a43895ec47643aa3f72f26e96b876ae9944a9b67690dcb20712ba',
      ),
      'manifest.json': pinnedFile(
        169_065,
        '4d0460a1b28f7471961b4c411e2b73ebf32cb7c98187e13905845f52e69ae935',
      ),
      'scene-graph-transform-matrix.json': pinnedFile(
        113_770,
        '27c68cda2a665b0bba9722d7696c45025e2a678d514017d404746d3722b7eb14',
      ),
      'terrain-recovery-matrix.json': pinnedFile(
        91_188,
        '4d8ba742d63b78c8206f6332f03166dd3e84b48cb56783aa58c2f1674278ded2',
      ),
    }),
  }),
  Object.freeze({
    id: 'E148',
    directory: E148_DIRECTORY,
    role: 'six-zone-original-transform-elevation-bridge-closure',
    files: Object.freeze({
      'acceptance-contract.json': pinnedFile(
        404_999,
        'c2b171557a7855ef5ae4afbd04e3bcbc307aa3d24a446a7413aa4f3a6cf5a777',
      ),
      'bridge-semantics-matrix.json': pinnedFile(
        226_189,
        '243af62728cd1a58d781c25026e8c00d84d8bbdfb59bf3adf9cfc0f80662f825',
      ),
      'evidence.json': pinnedFile(
        535_913,
        '083751febd5d6d7301cbbc1ba4b54137866201c74dd3a3d4bb24131a04089ffa',
      ),
      'manifest.json': pinnedFile(
        416_077,
        'cd67a85526d19715f13a1d1c1a6cab38236158af9a04da0987011de703f50b87',
      ),
      'mismatch-step-mapping-matrix.json': pinnedFile(
        25_448_615,
        'cf169e8aabf2659d0089936de7244bd883e033f1e9811fe448f8c4683929d7c8',
      ),
      'original-transform-elevation-contract.json': pinnedFile(
        101_389,
        '3ae67cd62afd18e7037e7386071024e396209659e4d7de79dbbc405c2ecfa1e5',
      ),
    }),
  }),
  Object.freeze({
    id: 'RF-W036',
    directory: W036_DIRECTORY,
    role: 'active-seventeen-grounding-classification-approval-matrix',
    files: Object.freeze({
      'active-zone-matrix.json': pinnedFile(
        24_621,
        '852209d1d0c1a8290aaef1b9a5149defff58c84be6992ff5f23d87e7aa4396bd',
      ),
      'classification-matrix.json': pinnedFile(
        63_695,
        'd1ca7f5d6a26988167adc197462774a0f6cfdef9e6cb8009f6148f69114e5a5c',
      ),
      'manifest.json': pinnedFile(
        2_320,
        'e5c8ed1f29938fab714a0d4047decb02d299bdf35ba16e0f8087c88240a65d5e',
      ),
      'report.json': pinnedFile(
        136_361,
        '63c099faf329b8ec5b28b911fda02a975f7780ab68c59d445f8dcafdd2528669',
      ),
      'report.md': pinnedFile(
        21_170,
        '637aff853578af062954919c54d389c668034b395b23e71630a68189fac7b33b',
      ),
      'zone199-bridge-ge-bridge05.png': pinnedFile(
        1_085_368,
        'b730bf91393edff1c5a7bb9991a3b83c653b6f86b684174aee22c49251c74b75',
      ),
      'zone299-village-weiowa.png': pinnedFile(
        1_148_960,
        '126352611564b9fc51b1e402059fe68e8670206903e2b7ff3c6950d8b62d464f',
      ),
      'zone410-nita.png': pinnedFile(
        1_183_730,
        '2075002470b405a1e43f2b12e5870e35ecceee930fed8581b1f9c7f88a249729',
      ),
      'zone499-guojie.png': pinnedFile(
        919_620,
        'f8d951cbbd45ab3054e689825b252f6f7aa6bb75cf6b4b2ca3305f8570d0a1b2',
      ),
    }),
  }),
  Object.freeze({
    id: 'RF-W038',
    directory: W038_DIRECTORY,
    role: 'base-only-code-two-authority-and-active-entry-matrix',
    files: Object.freeze({
      'browser-witness.json': pinnedFile(
        54_781,
        'ce94792ca9c940468238aa8de5cac7cc4e840d7ab4fcb0eb8008e24e84f13fd8',
      ),
      'manifest.json': pinnedFile(
        3_347,
        '7e07435e1fefea98a1df5e6a903bc34efe8555db317704aad05d88de45ac2740',
      ),
      'matrix.json': pinnedFile(
        101_140,
        'fa754ea445b52710443f8b35a9377cdfb37fe371d1227bb178e4fcc1e7801c2a',
      ),
      'report.json': pinnedFile(
        169_714,
        'f572db3a8e20af7f87afb8861211f7afafc78772c1c7b350e887f56d602a5e6a',
      ),
      'report.md': pinnedFile(
        9_905,
        '0ae8ff90fa5a1fa55d5e191b2cddb1c6da7cbfe6a79c5d110bc814394a691f65',
      ),
      'zone120-missing-failclosed.png': pinnedFile(
        1_628_213,
        'fd11bea77ba4814b293363218d95b4d40f2894b3542feb48b20910d27bcefea2',
      ),
      'zone131-interior-code2.png': pinnedFile(
        282_760,
        '35d7ee43f6ef5390529c6d7357e500e699ed4b56719ba770e113a70ef5326bfa',
      ),
      'zone199-bridge-code2.png': pinnedFile(
        1_085_898,
        '27f0935b94585eb0bcd459713420c4e3691464c1fd70aee6cced4148837b6798',
      ),
      'zone299-slope-code2.png': pinnedFile(
        1_566_549,
        'e70037599bd2642014943e24b412938011ec831bb6120d2e833c14cd024a6abc',
      ),
      'zone410-outdoor-code2.png': pinnedFile(
        1_183_855,
        '2b89ed68cbe5ef1d2124ba1522452768e454a46baf964cc61a991795b2e03db5',
      ),
    }),
  }),
]);

export const RF_W041_WORKSPACE_SOURCE_PINS = Object.freeze({
  worldRenderer: Object.freeze({
    logicalPath: 'gayax-web/public/world-renderer.js',
    bytes: 561_013,
    sha256:
      '1f6fb8c03a24afb35e70c5ee78b76020dc9d2ccb0d6dcaa1d404ff2450b15fb0',
    role: 'shipped-rotation-ground-offset-and-missing-terrain-fallback',
    anchors: Object.freeze([
      'function environmentWebglRotation(',
      'const quarterTurn = (flags & 0xff) % 4;',
      'function environmentGroundOffset(',
      'function sampleTerrainHeight(',
      'if (!layout.available) {',
    ]),
  }),
  environmentLayout: Object.freeze({
    logicalPath: 'gayax-web/src/environment-layout.js',
    bytes: 82_187,
    sha256:
      '63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0',
    role: 'shipped-source-coordinate-and-grounding-policy',
    anchors: Object.freeze([
      'currentWebPolicy',
      'elevationWorld: \'elevation / 20\'',
      'appliedYawSource: \'transformA\'',
      'tob-transformA-yaw-transformB-absolute-scale-boundExtent-radius-decoded',
    ]),
  }),
  sceneGroundingAttribution: Object.freeze({
    logicalPath: 'gayax-web/src/scene-grounding-attribution-qa.js',
    bytes: 102_849,
    sha256:
      '137d6ed402e803dc7b92668a8a4c708b395c6eb3aeba9589984be17407466888',
    role: 'shipped-grounding-policy-split-and-mismatch-attribution',
    anchors: Object.freeze([
      'return \'terrain-anchored-origin\';',
      'return \'source-elevation-authoritative\';',
      'Buildings/groups preserve source pivot and elevationWorld',
    ]),
  }),
  terrainCollision: Object.freeze({
    logicalPath: 'gayax-web/public/terrain-collision.js',
    bytes: 39_598,
    sha256:
      '1f9af57cb7e0de7920a5d1f08a3f85c0d7b22fbf620fa8df79fc29d1edbede57',
    role: 'w038-base-only-code-two-capability-and-residual-boundary',
    anchors: Object.freeze([
      'BASE_ONLY_CODE2_SUPPORT_SOURCE',
      'terrainUnavailableFailClosed: true',
      'auxiliarySurfacesFOrW: true',
      'swimmingOrWaterLevel: true',
    ]),
  }),
  terrainHeight: Object.freeze({
    logicalPath: 'gayax-web/src/terrain-height.js',
    bytes: 42_004,
    sha256:
      'fa5052eadbcc4f2469896e318e1179d54034562971a7a607bd1cc78b9c0bc1a3',
    role: 'w038-server-terrain-authority-resolver',
    anchors: Object.freeze([
      'BASE_ONLY_CODE2_SUPPORT_APPLIED_TO_MOVEMENT = true',
      'BASE_ONLY_CODE2_SUPPORT_CAPABILITY',
    ]),
  }),
  predictedMovement: Object.freeze({
    logicalPath: 'gayax-web/public/predicted-movement.js',
    bytes: 40_311,
    sha256:
      '8176f3fc9be8eda315977bb5cc6c24e0b4fd5130e6922e8c5973404952795ef7',
    role: 'w038-client-prediction-authority-validation',
    anchors: Object.freeze([
      'BASE_ONLY_CODE2_SUPPORT_SCOPE',
      'BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER',
    ]),
  }),
  jumpPhysics: Object.freeze({
    logicalPath: 'gayax-web/src/jump-physics.js',
    bytes: 10_026,
    sha256:
      '9039ff021c7872ceac036ff523da023540c1d52096fc4e91ccf1127026b836d6',
    role: 'w038-jump-authority-wiring',
    anchors: Object.freeze([
      'original-client-FUN_004a41f0-base-only-code2',
    ]),
  }),
});

export const RF_W041_SOURCE_FIXTURE_SCHEMA =
  'gayax-rf-w041-source-observation-fixture-v1';
export const RF_W041_SOURCE_FIXTURE_IDENTIFIER =
  'rf-w041-map-evidence-alignment/source-observation-v1';
export const RF_W041_SOURCE_FIXTURE_DIRECTORY =
  'gayax-web/fixtures/rf-w041-map-evidence-alignment/source-observation-v1';
export const RF_W041_SOURCE_FIXTURE_INDEX_FILE =
  'snapshot-index.json';
export const RF_W041_SOURCE_FIXTURE_INDEX_PATH =
  `${RF_W041_SOURCE_FIXTURE_DIRECTORY}/${RF_W041_SOURCE_FIXTURE_INDEX_FILE}`;
export const RF_W041_SOURCE_FIXTURE_INDEX_PIN = Object.freeze({
  bytes: 6_547,
  lines: 208,
  sha256:
    '0a231b3f0b51e817ef7b93e0c6f5fab24643ff0068013d87b8d512a501b6fe58',
});
export const RF_W041_SOURCE_FIXTURE_EXPECTED_FILES = Object.freeze([
  'snapshot-index.json',
  'source/gayax-web/public/predicted-movement.js',
  'source/gayax-web/public/terrain-collision.js',
  'source/gayax-web/public/world-renderer.js',
  'source/gayax-web/src/environment-layout.js',
  'source/gayax-web/src/jump-physics.js',
  'source/gayax-web/src/scene-grounding-attribution-qa.js',
  'source/gayax-web/src/terrain-height.js',
]);
export const RF_W041_SOURCE_FIXTURE_TOTAL_BYTES = 877_988;
export const RF_W041_SOURCE_FIXTURE_AGGREGATE_MANIFEST_SHA256 =
  '6f6d78c04006c8619a2704b79214f6977b607fb9a9ddb6c164c1830852116354';
export const RF_W041_SOURCE_FIXTURE_SOURCE_LINES = Object.freeze({
  worldRenderer: 17_718,
  environmentLayout: 2_430,
  sceneGroundingAttribution: 2_810,
  terrainCollision: 1_277,
  terrainHeight: 1_390,
  predictedMovement: 1_410,
  jumpPhysics: 366,
});
export const RF_W041_SOURCE_OBSERVATION_BINDING = Object.freeze({
  mode: 'immutable-historical-source-fixture',
  schema: RF_W041_SOURCE_FIXTURE_SCHEMA,
  fixtureIdentifier: RF_W041_SOURCE_FIXTURE_IDENTIFIER,
  fixtureDirectory: RF_W041_SOURCE_FIXTURE_DIRECTORY,
  snapshotIndexPath: RF_W041_SOURCE_FIXTURE_INDEX_PATH,
  snapshotIndexPin: RF_W041_SOURCE_FIXTURE_INDEX_PIN,
  exactFileCount: RF_W041_SOURCE_FIXTURE_EXPECTED_FILES.length,
  sourceFileCount: 7,
  totalSourceBytes: RF_W041_SOURCE_FIXTURE_TOTAL_BYTES,
  aggregateSourceManifestSha256:
    RF_W041_SOURCE_FIXTURE_AGGREGATE_MANIFEST_SHA256,
  fixedTimestamp: RF_W041_GENERATED_AT,
  historicalBytesFrozen: true,
  originalWorkspacePinsUnchanged: true,
  currentWorkingTreeUsedForHistoricalReadback: false,
  currentWorkingTreeParticipatesInHistoricalExitCode: false,
  currentSourceDiagnosticMode: '--source-drift',
});

export const RF_W041_GAME_APP_EVIDENCE_TIME_SNAPSHOT =
  Object.freeze({
    logicalPath: 'gayax-web/public/game-app.js',
    evidenceTimeBytes: 271_683,
    evidenceTimeSha256:
      'ab722f26fc11f69b89d543bb9bcd9a86acf0115c93906aded3be80f1a1e81843',
    anchor: 'BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT',
    binding:
      'evidence-time-read-only-observation-not-live-input-pin',
    excludedFromFrozenInputs: true,
    reason:
      'mutable product integration surface shared with downstream W042 slices; pinning it would create a cross-worker freeze cascade',
  });

export const RF_W041_ROTATION_FIXTURE_IDS = Object.freeze([
  'flags0',
  'flags0YawHalfPi',
  'flags1',
  'flags2',
  'flags3',
  'flags8001',
  'flags8002',
  'flags8003',
]);

export const RF_W041_GROUND_OFFSET_FIXTURE_IDS = Object.freeze([
  'identityAnchored',
  'clientXQuarterTurnAnchored',
  'clientYQuarterTurnAnchored',
  'identitySourceUnanchored',
]);

export const RF_W041_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W041-R01',
    code: 'shadow-alignment-only-no-runtime-change',
    area: 'runtime-integration-boundary',
    scope: 'RF-W041 first slice',
    mapsFrom: ['E148-R01', 'E148-R02', 'E148-R04'],
    summary:
      '本切片只读对齐冻结证据并输出独立 shadow 合同；未修改产品运行时、资产、地形、碰撞或默认落点策略。',
    closureRequirement:
      '在原版运行态证据闭合且获得单独产品切片授权后，才可讨论接线；本切片永久保持 runtimeCorrectionApplied=false。',
  }),
  Object.freeze({
    id: 'RF-W041-R02',
    code: 'e147-height-recovery-not-promoted-to-web-terrain',
    area: 'terrain-availability-promotion',
    scope: 'zones 220/320',
    mapsFrom: ['E144-R04', 'E147-R06'],
    summary:
      'E147 从 VMDK 恢复 height220/height320，但 tinfo 缺失、合成预测未写盘且 Web 元数据缺失；不得据此将两区提升为可采样地形。',
    closureRequirement:
      '只有在独立授权下形成完整 height+tinfo、Web 元数据及客户端运行态验收后，才能重新评估地形可用性。',
  }),
  Object.freeze({
    id: 'RF-W041-R03',
    code: 'client-terrain-package-absent-not-contradicted-by-code2-witness',
    area: 'client-terrain-inventory-vs-runtime-witness',
    scope: '11 active interiors / registry 100,410',
    mapsFrom: ['E144-R06', 'E147-R06', 'RF-W038-R01'],
    summary:
      'W038 client code 2 见证来自渲染器/服务端地形采样，不代表 11 个 Active Interior 存在 clientTerrain 包；E147 仍确认 Active Interior package=0、registry 仅 100/410。',
    closureRequirement:
      '明确 clientTerrain 包与运行时支撑 witness 的字段语义，并在客户端原始地形加载链取得对应证据。',
  }),
  Object.freeze({
    id: 'RF-W041-R04',
    code: 'missing-fallback-zero-vs-authoritative-410-zero-open',
    area: 'terrain-zero-provenance',
    scope: 'fallback 120/220/320/520 vs authoritative 410',
    mapsFrom: ['E144-R04', 'RF-W038-R01'],
    summary:
      '120/220/320/520 的 ground=0 是 terrain-unavailable 失败闭合回退；Zone 410 的 ground=0 是 terrainAvailable=true、returnCode=2、usedCode2=true 的权威零。',
    closureRequirement:
      '下游消费者必须保留 terrainAvailable/blocker/appliedBaseHeightWorld 来源；任何仅按数值 0 合并两者的实现均须拒绝。',
  }),
  Object.freeze({
    id: 'RF-W041-R05',
    code: 'presentation-fit-transform-not-original-loader-authority',
    area: 'presentation-transform-vs-original-loader',
    scope: '9 canonical interior scenes / 6 mapped outdoor zones',
    mapsFrom: ['E144-R01', 'E147-R01', 'E148-R01', 'E148-R04'],
    summary:
      'E144/E147 presentation-fit 的 0.05 scale、z-reflection 与 bounds translation 仅用于 Web 呈现；E148 原版 loader 证据仍是 raw XYZ/elevation 写入且 16 个固定 span 内无直接 terrain sampler 调用。',
    closureRequirement:
      '取得原版 mount parent、pivot、最终 draw 与 collision 证据后，才能裁定呈现变换与原版 loader 的语义差异。',
  }),
  Object.freeze({
    id: 'RF-W041-R06',
    code: 'bridge-name-candidates-not-semantic-bridge-count',
    area: 'bridge-semantic-subparts',
    scope: 'E148 52 candidates / 25 assets; E147 zone220 42 brg nodes',
    mapsFrom: ['E144-R02', 'E147-R02', 'E148-R03'],
    summary:
      'E148 的 52 条是 pinned name-rule bridge candidates，不是原版语义桥总数；E147 的 42 个 brg 节点只是未确认短 token/碰撞分支；deck/pier/approachSlab 均为 null。',
    closureRequirement:
      '取得资产作者语义或原版运行态结构证据后，才能标注桥子部件；不得从名称、祖先 typo 或 flags 推断。',
  }),
  Object.freeze({
    id: 'RF-W041-R07',
    code: 'bridge-collision-candidate-not-authoritative-blocking',
    area: 'authoritative-collision',
    scope: '5,426 classified = 5,115 usable + 311 skipped shapes',
    mapsFrom: ['E144-R03', 'E147-R03', 'E148-R03', 'RF-W038-R03', 'RF-W038-R04'],
    summary:
      '5,426/5,115/311 是候选作用域复算结果；m_ePropagate=2 与 usable 几何不等价于原版权威阻挡，动态桥/墙/台阶黄金轨迹仍未闭合。',
    closureRequirement:
      '闭合 world+0xffb4 查询、propagate/nocollision 时序与动态接触黄金轨迹后，才能接入权威碰撞。',
  }),
  Object.freeze({
    id: 'RF-W041-R08',
    code: 'grounding-mismatch-and-relocation-remain-unapproved',
    area: 'relocation-and-visible-defect-arbitration',
    scope: '4,558 candidates / 3,675 anchored + 883 source',
    mapsFrom: ['E148-R04', 'RF-W036-R01', 'RF-W036-R02', 'RF-W036-R05'],
    summary:
      '4,558 候选、11,775 terrain delta 与 3,675/883 策略分流只属静态筛查，不证明可见穿插；运行态修正批准/施加与资产重定位均为 false/0。',
    closureRequirement:
      '完成原版渲染、三角形级接触和多视角仲裁并获独立批准前，禁止改 anchoring 或重定位资产。',
  }),
  Object.freeze({
    id: 'RF-W041-R09',
    code: 'server-client-terrain-runtime-parity-open',
    area: 'terrain-runtime-parity',
    scope: '6 mapped outdoor zones + W038 13-present/4-missing matrix',
    mapsFrom: ['E148-R05', 'RF-W038-R02', 'RF-W038-R05'],
    summary:
      '服务器 raw height/bilinear 静态采样和 W038 入口矩阵已对齐；原版 client 是否及如何消费这些高度、跨区真实轨迹、f/w、水平扫掠与水面/游泳仍未闭合。',
    closureRequirement:
      '捕获代表性跨区运行的 server/client 高度、支撑与轨迹，并分别闭环 f/w、三探针扫掠和游泳水位。',
  }),
  Object.freeze({
    id: 'RF-W041-R10',
    code: 'alias-shadow-history-preserved-runtime-loader-open',
    area: 'alias-shadow-and-history-provenance',
    scope: '122/322→222 aliases; 420 server-only shadow; W036 11 null rows',
    mapsFrom: ['E144-R07', 'E144-R08', 'RF-W036-R06'],
    summary:
      '122/322 映射至 canonical 222，420 被排除于 Active17；W036 的 11 个历史 null 行保持原始 provenance，E144/E147 overlay 不覆写历史文件。',
    closureRequirement:
      '保留历史 null 与 E144/E147 静态 overlay 的 provenance 边界；alias/shadow 运行态 loader/cache 语义继续单独闭环。',
  }),
  Object.freeze({
    id: 'RF-W041-R11',
    code: 'runtime-npc-patrol-and-type7-downstream-open',
    area: 'runtime-grounding-and-npc-patrol',
    scope: '1,060 NPC/patrol outliers; type7 downstream; AABB overlap',
    mapsFrom: ['E144-R04', 'E144-R05', 'RF-W036-R03', 'RF-W036-R04', 'RF-W036-R08'],
    summary:
      '11 区 NPC/巡逻、type7 最终 pivot/矩阵、type0/1/3/4 final install、609 AABB overlap 与 1,060 NPC/patrol 超差均未由本静态对齐闭合。',
    closureRequirement:
      '逐项补齐原版下游安装、三角形接触、NPC/巡逻运行态与服务端/客户端一致性证据。',
  }),
  Object.freeze({
    id: 'RF-W041-R12',
    code: 'frozen-evidence-remains-read-only',
    area: 'readonly-delivery-boundary',
    scope: 'E144/E147/E148/W036/W038 and all product files',
    mapsFrom: ['E148-R01', 'RF-W036-R01', 'RF-W038-R05'],
    summary:
      '本切片仅新增 RF-W041 独立合同、QA、verifier、测试、ignored 输出与报告；既有冻结证据、产品文件、共享索引、版本和数据库均保持不变。',
    closureRequirement:
      '任何证据重冻或产品接线必须由 root 单独安排；回滚仅删除 RF-W041 新增文件，不得触碰既有产物。',
  }),
]);

const RF_W041_FROZEN_GROUPS_CANONICAL_SHA256 =
  'faa101ba826a4b740aa5eba60b8dcbf702d211bf3f456241ac6df1e33de3a6be';
const RF_W041_WORKSPACE_SOURCES_CANONICAL_SHA256 =
  'b8353c8f9d979c8918fbb9bfd39c415d5b27a09751e99deb7e307f8e6296ba76';
const RF_W041_SOURCE_DOCUMENT_DIGESTS = Object.freeze({
  e144Coverage:
    '4b13126ec184d2b411c9c12603ef55dd0d85e16530c72411e202207e91be272f',
  e144Evidence:
    'ef1fe17beb1aa57f556c9c82551c5d2454612e3b9d862b0c4307e6e1305f1e4d',
  e144Transform:
    '4eccab4f0a16fd521d6a527656a00183836d6a9cc482565dfc1123c9d1bd1bd6',
  e147Bridge:
    '9a5ca9352e36a0a5702b06e9660da106e1e2592982ac922929e163a3fc1bb77f',
  e147Evidence:
    '6ff9152bdaedfe1ceb4ade9f5999616a905a36b4fc7b9fe553be15bbbaf41495',
  e147Scenes:
    '1e49599783abafad6167bbd29353014cb5a7240122e758c2ce3ced4aeda45b55',
  e147TerrainRecovery:
    '305f7b0a4e2a873472c7d864cd9cf9aa947e2cb6cc34a62992218ae69471a770',
  e148Bridge:
    '707fba08878c1a38ffd767b820e0d6ba83557cbcd7ac71c6514e7cd8f96e4d64',
  e148Evidence:
    '5b3a9d618a4b14dd7f557251d57523d2bf3569058bb8439f762d458bf1c34aa0',
  e148Transform:
    'b8b96392401e29c331fed51d318c870076f796ac3ef40afd352f6a76f158cbf0',
  w036Active:
    '14c3071c69e1e8d55c66efcb4658a756758aeeccf85d45b72be432321da709f6',
  w036Classification:
    '77f66bf417d5665445e1e2e37647124cbef67ff25512cf9b5f97026aca30e547',
  w036Report:
    '22776d281f278630e373fd1860a648c60d845b726beb2f59cb2b306d5d2a8eb7',
  w038Manifest:
    'e4664884fd8984af83839a523fe751f9178abbffae2ed24ced46b859b93bbe8e',
  w038Matrix:
    '57b1a7c3a229380f2c219a497a7eac6931f269d02d5cf33f019ae4e995abf92a',
});
const RF_W041_PRIOR_RESIDUAL_FAMILIES = Object.freeze([
  {
    family: 'E144',
    artifact:
      'gayax-web/output/reverse-e144-active-interior-grounding-baseline/evidence.json',
    residuals: [
      {
        id: 'E144-R01',
        status: 'open',
        area: 'interior-tob-placement-and-elevation-runtime-semantics',
      },
      {
        id: 'E144-R02',
        status: 'open',
        area: 'semantic-bridge-projection-blocked',
      },
      {
        id: 'E144-R03',
        status: 'open',
        area: 'rendered-footprint-aabb-screening',
      },
      {
        id: 'E144-R04',
        status: 'open',
        area: 'missing-server-terrain-four-interiors',
      },
      {
        id: 'E144-R05',
        status: 'open',
        area: 'npc-and-patrol-runtime-semantics',
      },
      {
        id: 'E144-R06',
        status: 'open',
        area: 'client-terrain-alignment-absent',
      },
      {
        id: 'E144-R07',
        status: 'open',
        area: 'alias-shadow-indoor-and-loader-history',
      },
      {
        id: 'E144-R08',
        status: 'open',
        area: 'fixed-frame-w023-and-history-boundary',
      },
    ],
  },
  {
    family: 'E147',
    artifact:
      'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/evidence.json',
    residuals: [
      {
        id: 'E147-R01',
        status: 'open',
        area: 'nif-local-to-world-placement-and-render-order',
      },
      {
        id: 'E147-R02',
        status: 'open',
        area: 'semantic-bridge-projection-blocked',
      },
      {
        id: 'E147-R03',
        status: 'open',
        area: 'footprint-arbitration-and-runtime-collision',
      },
      {
        id: 'E147-R06',
        status: 'open',
        area: 'terrain-archive-runtime-parity',
      },
    ],
  },
  {
    family: 'E148',
    artifact:
      'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/evidence.json',
    residuals: [
      {
        id: 'E148-R01',
        status: 'open',
        area: 'original-runtime-render-and-mount-parent',
      },
      {
        id: 'E148-R02',
        status: 'open',
        area: 'type7-output-pivot-gpu-and-collision',
      },
      {
        id: 'E148-R03',
        status: 'open',
        area: 'bridge-semantic-labels-and-runtime-collision',
      },
      {
        id: 'E148-R04',
        status: 'open',
        area: 'grounding-policy-and-visible-defect-arbitration',
      },
      {
        id: 'E148-R05',
        status: 'open',
        area: 'server-client-terrain-runtime-parity',
      },
    ],
  },
  {
    family: 'RF-W036',
    artifact:
      'gayax-web/output/rf-w036-scene-grounding-alignment/report.json',
    residuals: [
      {
        id: 'RF-W036-R01',
        status: 'open',
        area: 'web-transform-drift-product-policy',
      },
      {
        id: 'RF-W036-R02',
        status: 'open',
        area: 'source-elevation-building-group-bridge',
      },
      {
        id: 'RF-W036-R03',
        status: 'open',
        area: 'type7-fun-005749f0-downstream',
      },
      {
        id: 'RF-W036-R04',
        status: 'open',
        area: 'type0-type1-type3-type4-final-install',
      },
      {
        id: 'RF-W036-R05',
        status: 'open',
        area: 'aabb-overlap-and-triangle-contact',
      },
      {
        id: 'RF-W036-R06',
        status: 'open',
        area: 'eleven-active-interiors-unaudited',
      },
      {
        id: 'RF-W036-R07',
        status: 'closed-web-diagnostics-original-proof-open',
        area: 'chromium-runtime-diagnostics',
      },
      {
        id: 'RF-W036-R08',
        status: 'open',
        area: 'npc-patrol-original-runtime-semantics',
      },
    ],
  },
  {
    family: 'RF-W038',
    artifact:
      'gayax-web/output/rf-w038-base-only-code2-authority/matrix.json',
    residuals: [
      {
        id: 'RF-W038-R01',
        status: 'open',
        area: 'auxiliary-surfaces-f-w',
      },
      {
        id: 'RF-W038-R02',
        status: 'open',
        area: 'three-probe-sweep-and-side-slip',
      },
      {
        id: 'RF-W038-R03',
        status: 'open',
        area: 'static-nif-proxy-0x85',
      },
      {
        id: 'RF-W038-R04',
        status: 'open',
        area: 'dynamic-bridge-wall-step-golden',
      },
      {
        id: 'RF-W038-R05',
        status: 'open',
        area: 'swimming-and-water-level',
      },
    ],
  },
]);
const RF_W041_ZONE_NAMES = Object.freeze({
  120: '肯塔城堡',
  121: '遗忘的神殿',
  122: '大地之祭坛',
  131: '遗忘的神殿2',
  199: '北海之国',
  220: '阿曼德城堡',
  221: '邪教徒的门厅',
  222: '风之祭坛',
  299: '辽野之国',
  320: '斐罗城堡',
  321: '水牢',
  322: '水系变身',
  399: '日出之国',
  410: '自由城市 妮塔',
  499: '国界',
  520: "Ekarde's Lair",
  599: 'Island of Red Desert',
});
const RF_W041_OUTDOOR_TERRAIN_GEOMETRY = Object.freeze({
  199: Object.freeze({
    width: 1280,
    height: 2560,
    mapWidth: 10000,
    mapHeight: 20000,
  }),
  299: Object.freeze({
    width: 2560,
    height: 1536,
    mapWidth: 20000,
    mapHeight: 12000,
  }),
  399: Object.freeze({
    width: 2560,
    height: 1280,
    mapWidth: 20000,
    mapHeight: 10000,
  }),
  410: Object.freeze({
    width: 640,
    height: 640,
    mapWidth: 5000,
    mapHeight: 5000,
  }),
  499: Object.freeze({
    width: 3200,
    height: 2816,
    mapWidth: 25000,
    mapHeight: 22000,
  }),
  599: Object.freeze({
    width: 1280,
    height: 1280,
    mapWidth: 10000,
    mapHeight: 10000,
  }),
});
const RF_W041_INTERIOR_TERRAIN_GEOMETRY = Object.freeze({
  width: 640,
  height: 640,
  mapWidth: 5000,
  mapHeight: 5000,
});
const RF_W041_W038_WITNESSES = Object.freeze({
  120: Object.freeze({
    x: 585,
    y: 1890,
    expectedGround: null,
    sampleZ: 0,
    fallbackGround: 0,
  }),
  121: Object.freeze({
    x: 2590,
    y: 3625,
    expectedGround: -45,
    sampleZ: -45,
    fallbackGround: 0,
  }),
  122: Object.freeze({
    x: 3888.1,
    y: 4379.7,
    expectedGround: -422.15,
    sampleZ: -422.15,
    fallbackGround: 0,
  }),
  131: Object.freeze({
    x: 3328,
    y: 1352,
    expectedGround: -146.9,
    sampleZ: -146.9,
    fallbackGround: 0,
  }),
  199: Object.freeze({
    x: 7655,
    y: 15000,
    expectedGround: 47.4279999999997,
    sampleZ: 47.4279999999997,
    fallbackGround: 0,
  }),
  220: Object.freeze({
    x: 1482.5,
    y: 3542.9,
    expectedGround: null,
    sampleZ: 0,
    fallbackGround: 0,
  }),
  221: Object.freeze({
    x: 1942.75,
    y: 4541.08,
    expectedGround: -103.883632,
    sampleZ: -103.883632,
    fallbackGround: 0,
  }),
  222: Object.freeze({
    x: 3888.1,
    y: 4379.7,
    expectedGround: -422.15,
    sampleZ: -422.15,
    fallbackGround: 0,
  }),
  299: Object.freeze({
    x: 10000,
    y: 3500,
    expectedGround: -3.1,
    sampleZ: -3.1,
    fallbackGround: 0,
  }),
  320: Object.freeze({
    x: 2325,
    y: 3040,
    expectedGround: null,
    sampleZ: 0,
    fallbackGround: 0,
  }),
  321: Object.freeze({
    x: 4611.5,
    y: 1814.301,
    expectedGround: 240.05,
    sampleZ: 240.05,
    fallbackGround: 0,
  }),
  322: Object.freeze({
    x: 3888.1,
    y: 4379.7,
    expectedGround: -422.15,
    sampleZ: -422.15,
    fallbackGround: 0,
  }),
  399: Object.freeze({
    x: 2500,
    y: 5000,
    expectedGround: 468.3,
    sampleZ: 468.3,
    fallbackGround: 0,
  }),
  410: Object.freeze({
    x: 2500,
    y: 2500,
    expectedGround: 0,
    sampleZ: 0,
    fallbackGround: 0,
  }),
  499: Object.freeze({
    x: 15028,
    y: 12585,
    expectedGround: 367.505984,
    sampleZ: 367.505984,
    fallbackGround: 0,
  }),
  520: Object.freeze({
    x: 637,
    y: 1886,
    expectedGround: null,
    sampleZ: 0,
    fallbackGround: 0,
  }),
  599: Object.freeze({
    x: 7480,
    y: 5000,
    expectedGround: 259.1200000000008,
    sampleZ: 259.1200000000008,
    fallbackGround: 0,
  }),
});
const RF_W041_W036_CATEGORIES = Object.freeze([
  ['building', 'preserve-origin-source-elevation-authoritative', 'blocked-evidence-incomplete', true, false, true, 749, 744, 5, 0, 552],
  ['bridge', 'preserve-origin-never-force-to-terrain', 'blocked-evidence-incomplete', true, false, true, 52, 52, 0, 0, 52],
  ['environment-group', 'preserve-origin-source-elevation-authoritative', 'blocked-evidence-incomplete', true, false, true, 306, 302, 4, 0, 279],
  ['type0-tree', 'preserve-xz-bottom-y-plus-terrain-anchor', 'blocked-evidence-incomplete', true, false, true, 1972, 1968, 4, 0, 1444],
  ['type1-grass', 'preserve-xz-bottom-y-plus-terrain-anchor', 'blocked-evidence-incomplete', true, false, true, 193, 193, 0, 0, 0],
  ['type3-scatter-object', 'preserve-xz-bottom-y-plus-terrain-anchor', 'blocked-evidence-incomplete', true, false, true, 5053, 5051, 2, 0, 278],
  ['type4-scatter-special', 'preserve-xz-bottom-y-plus-terrain-anchor', 'blocked-evidence-incomplete', true, false, true, 1083, 1075, 8, 0, 118],
  ['type6-noconvert', 'diagnostic-only-not-rendered', 'diagnostic-only-not-rendered', false, true, true, 10, 0, 0, 10, 0],
  ['type7-tree', 'preserve-xz-bottom-y-plus-terrain-anchor', 'blocked-evidence-incomplete', true, false, true, 3488, 3488, 0, 0, 1835],
  ['type10-color-effect', 'diagnostic-only-not-rendered', 'diagnostic-only-not-rendered', false, true, true, 366, 0, 0, 366, 0],
  ['unknown-tob-type', 'fail-closed-no-placement-authority', 'fail-closed-unclassified', false, true, true, 0, 0, 0, 0, 0],
].map(([
  id,
  currentWebPolicy,
  approvalDecision,
  renderable,
  diagnosticOnly,
  failClosed,
  rawRecords,
  mappedRecords,
  rawExceptionRecords,
  diagnosticOnlyRecords,
  groundingMismatchRecords,
]) => ({
  id,
  currentWebPolicy,
  approvalDecision,
  renderable,
  diagnosticOnly,
  failClosed,
  runtimeCorrectionApproved: false,
  runtimeCorrectionApplied: false,
  assetRelocationApproved: false,
  assetRelocationApplied: 0,
  defaultPlacementPolicyChanged: false,
  rawRecords,
  mappedRecords,
  rawExceptionRecords,
  diagnosticOnlyRecords,
  groundingMismatchRecords,
  applied: false,
  notApplied: true,
})));
const RF_W041_W036_OUTDOOR_HISTORY_DIGESTS = Object.freeze({
  199: 'a03058fa264e243ae9113cf53b65cc1fa3c975bb0cb8a3afac0c11ef3df86274',
  299: '96ddb926411a549484d816ac982cc1e4dfd8e43937996ef06c81e9b8f123c628',
  399: '29be1e322dc8108923e40d7970f727d8be1b4fa92faec59e30562d1fc56b13ec',
  410: '61e1cd8c0d1e09ff38da29df0db9f6be3ca8ce2f15d2dc3597ac040aef6ad179',
  499: '18680913801b6d783bc7c061cd7f943b70bd99fc189daaee6f66b6530865ffec',
  599: '717534dc83bc313f39290d07c4552f89ecf7dc17e4a1a9abebab8de233c4adc2',
});
const RF_W041_ACTIVE_ZONE_ROW_DIGESTS = Object.freeze({
  120: '24f651ee374fc2578a96f2651cdebe66fbd6194baefa89031280bd75a0929d02',
  121: '5199334bfb5b4a80efd622f268d6e148253149b69890ed813faf15ab17199866',
  122: 'e3cb69f380777d1d6ad0f1f663edfaf4a89b923a4869434c03433f5f37713fde',
  131: '93bcfa9fd9e1b2bddd0e3ffea1e52d5dc4d418010d5d2eafb1c4a25763e96098',
  199: '034a027be927252342045d154c35bbe91502b42106d65ad5aa2352a540e505a4',
  220: 'ec92f7e8c19b462b41f26aa18c144a4404f5d82b89771d98435e6d19b8773c39',
  221: 'e99254315da453b9b19e43184de59e579b64b81e97d284129489e5f687ba3f29',
  222: '49194f4a9e43ac3e2434bd85eedf9bc77a286d29dda973a7ae46ff97f915fcd8',
  299: 'a88aefc26a963d457f5f06da52b942f766fba3bc14f9486fc87a7395272f07f7',
  320: '1e2fc69e529171ef4883ae9b9c78294bd1093fb961067cf4e4ffdc178013a437',
  321: '2b8e90bb2b597a949b037adcfc812dc55fdf3c18b30c2cc9200eedf1447bdb1f',
  322: '93f576b2756cb35ea5dbbfb06ad2c42ddd99ae6c4392c7e60d1ad1f6c83b5747',
  399: '8c664afb7320f9d7da9b9374f0f76da12324208ff9a3d30970b76d189f0bfc83',
  410: 'f0b3a0ab0c9d384358b0e08dd8e61a662c72ef6c15f4c8dbc534ea0ba3c5529a',
  499: 'beacb99390d0e7150a03a1a86e6eba90cd803dfd7ba34debc66f5f27e216686c',
  520: '7e8b331ccf133f0e576e59392a0d69c8cac8c4d534fb040fbee0e7702fa975d6',
  599: 'c3cc7d677dfcbfe715443b502a882f5bd2bc26b1da5678b7bd7c6402c9c43087',
});
const RF_W041_SUMMARY_SHA256 =
  '84275c5343f6622570e05e61345af077686ae0e12c158072eae68e5fec013579';
const RF_W041_BRIDGE_ALIGNMENT_SHA256 =
  'f09d9b742c5b66ac35a454ce2d3ec4340a2dc4e81910c03bc19375029bc67b67';
const RF_W041_VERIFIED_SPANS_SHA256 =
  'b6277fbd8010b3e1efffb21897062646ead7f2c03e1b9a8ffe192a124b7f4817';
const RF_W041_ROTATION_FIXTURES_SHA256 =
  '54caa6a6d9a84e22db25ecfa6e5b5e6aa68a396461b3630fd5148a095be4f9cf';
const RF_W041_GROUND_OFFSET_FIXTURES_SHA256 =
  '28b3c46f1bb617afceb53fb973212e50fc82890860dc9a7641ef715c9a281307';
const RF_W041_TERRAIN_ALIGNMENT_SHA256 =
  '394bced9af1082deba5b65f85330a40d7d502f02ceb6a31f100f4efacd1727e9';
const RF_W041_W036_E148_ALIGNMENT_SHA256 =
  '38570e535da0e9e1ef4b21b87fce25fe982ef7aabd2e956749506d84d74c971f';
const RF_W041_PRESENTATION_SHA256 =
  '28007f7fb4534e19f3c08d363e8be5590417e601e7ae1e7faa2269606e6d67a5';
const RF_W041_CANONICAL_RESOURCES_SHA256 =
  '413e33a409da4ed3e7714d1846d36d36125c9eac043685f5e2066302b87e25ae';
const RF_W041_FORBIDDEN_PROMOTIONS_SHA256 =
  '8824415f3a3cec1ce9a3e5a4af62cb92968cedfdcae5d9df3c040bea07300222';

export const RF_W041_WORK_RECORD = Object.freeze({
  originalLocator: Object.freeze([
    'E148 original-transform-elevation-contract.json#/transformEvidence/originalLoaderContract and #/terrainContract; E148 verifier rotation/groundOffset fixtures',
    'E144 source-transform-contract.json#/identityAuthorityContract, #/resources, #/terrain, #/transform',
    'E147 terrain-recovery-matrix.json#/recoveryRows and #/policy; bridge-footprint-candidate-matrix.json#/semanticBridgeProjection',
    'RF-W036 active-zone-matrix.json#/zones; RF-W038 matrix.json#/entries',
  ]),
  implementationRequirement: Object.freeze([
    'Independently align frozen E144/E147/E148/W036/W038 evidence for the 17 Active Zones without modifying product runtime, collision, assets, terrain, database, shared indexes, versions, Git, or prior artifacts.',
  ]),
  failingAssertion: Object.freeze([
    'E147 recoverable heights for 220/320 and synthetic tinfo predictions must not promote W038 terrain availability.',
    'W038 failure fallback zero for 120/220/320/520 must remain distinct from authoritative Zone 410 zero.',
    'Alias 122/322->222, shadow 420, W036 historical null rows, null bridge semantic labels, presentation-only transforms, and all runtime/relocation gates must remain fail-closed.',
  ]),
  minimalImplementation: Object.freeze([
    'Add only RF-W041 standalone shadow contract, deterministic QA/verifier, negative tests, dedicated ignored output exact-set, and report.',
  ]),
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort((left, right) => left.localeCompare(right))
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export function stableJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function reject(code, details) {
  const suffix = details === undefined
    ? ''
    : `: ${typeof details === 'string' ? details : JSON.stringify(details)}`;
  throw new Error(`RF-W041 ${code}${suffix}`);
}

function guard(condition, code, details) {
  if (!condition) reject(code, details);
}

function requireEqual(actual, expected, code, label) {
  if (!isDeepStrictEqual(actual, expected)) {
    reject(code, {
      label,
      actual,
      expected,
    });
  }
}

function requireClose(actual, expected, tolerance, code, label) {
  if (
    !Number.isFinite(actual)
    || !Number.isFinite(expected)
    || Math.abs(actual - expected) > tolerance
  ) {
    reject(code, {
      label,
      actual,
      expected,
      tolerance,
    });
  }
}

function requireCanonicalDigest(
  value,
  expectedSha256,
  code,
  label,
) {
  const actualSha256 = sha256(
    Buffer.from(stableJson(value), 'utf8'),
  );
  if (actualSha256 !== expectedSha256) {
    reject(code, {
      label,
      actualSha256,
      expectedSha256,
    });
  }
}

function requireUniformClose(
  actual,
  expected,
  tolerance,
  code,
  label,
) {
  guard(
    Array.isArray(actual)
      && Array.isArray(expected)
      && actual.length === expected.length,
    code,
    {
      label,
      actualLength: actual?.length ?? null,
      expectedLength: expected?.length ?? null,
    },
  );
  for (let index = 0; index < actual.length; index += 1) {
    requireClose(
      actual[index],
      expected[index],
      tolerance,
      code,
      `${label}[${index}]`,
    );
  }
}

function roundNumber(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function flatMaxDifference(left, right) {
  guard(
    Array.isArray(left)
      && Array.isArray(right)
      && left.length === right.length,
    'matrix-shape-mismatch',
    { leftLength: left?.length, rightLength: right?.length },
  );
  return Math.max(
    0,
    ...left.map((value, index) => Math.abs(value - right[index])),
  );
}

export function clientRotationFromTrig(yawRadians, flags) {
  const yawCosine = Math.cos(yawRadians);
  const yawSine = Math.sin(yawRadians);
  const yaw = [
    yawCosine,
    yawSine,
    0,
    -yawSine,
    yawCosine,
    0,
    0,
    0,
    1,
  ];
  if (flags === 0) return yaw;
  const angle = (flags & 0xff) * Math.PI * 0.5;
  const axisCosine = Math.cos(angle);
  const axisSine = Math.sin(angle);
  const axis = (flags & 0x8000) === 0
    ? [
      1,
      0,
      0,
      0,
      axisCosine,
      axisSine,
      0,
      -axisSine,
      axisCosine,
    ]
    : [
      axisCosine,
      0,
      -axisSine,
      0,
      1,
      0,
      axisSine,
      0,
      axisCosine,
    ];
  return Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3);
    const column = index % 3;
    return (
      yaw[row * 3] * axis[column]
      + yaw[row * 3 + 1] * axis[3 + column]
      + yaw[row * 3 + 2] * axis[6 + column]
    );
  });
}

export function axisSwapRotation(matrix) {
  return [
    matrix[0],
    matrix[6],
    matrix[3],
    matrix[2],
    matrix[8],
    matrix[5],
    matrix[1],
    matrix[7],
    matrix[4],
  ];
}

export function webglRotationQuarter(yawRadians, flags) {
  const yawCosine = Math.cos(yawRadians);
  const yawSine = Math.sin(yawRadians);
  const yawRotation = [
    yawCosine,
    yawSine,
    0,
    -yawSine,
    yawCosine,
    0,
    0,
    0,
    1,
  ];
  let clientRotation = yawRotation;
  if (flags !== 0) {
    const quarterTurn = (flags & 0xff) % 4;
    const axisCosine = quarterTurn === 0
      ? 1
      : quarterTurn === 2
        ? -1
        : 0;
    const axisSine = quarterTurn === 1
      ? 1
      : quarterTurn === 3
        ? -1
        : 0;
    const axisRotation = (flags & 0x8000) === 0
      ? [
        1,
        0,
        0,
        0,
        axisCosine,
        axisSine,
        0,
        -axisSine,
        axisCosine,
      ]
      : [
        axisCosine,
        0,
        -axisSine,
        0,
        1,
        0,
        axisSine,
        0,
        axisCosine,
      ];
    clientRotation = Array.from({ length: 9 }, (_, index) => {
      const row = Math.floor(index / 3);
      const column = index % 3;
      return (
        yawRotation[row * 3] * axisRotation[column]
        + yawRotation[row * 3 + 1] * axisRotation[3 + column]
        + yawRotation[row * 3 + 2] * axisRotation[6 + column]
      );
    });
  }
  return axisSwapRotation(clientRotation);
}

export function recomputeEnvironmentGroundOffset(
  bounds,
  yawRadians,
  flags,
) {
  if (!bounds?.min || !bounds?.max) return 0;
  const rotation = webglRotationQuarter(yawRadians, flags);
  const minimumY =
    Math.min(
      rotation[1] * bounds.min[0],
      rotation[1] * bounds.max[0],
    )
    + Math.min(
      rotation[4] * bounds.min[1],
      rotation[4] * bounds.max[1],
    )
    + Math.min(
      rotation[7] * bounds.min[2],
      rotation[7] * bounds.max[2],
    );
  return Number.isFinite(minimumY) ? -minimumY : 0;
}

export function recomputeEnvironmentModelMatrix(
  record,
  {
    elevation,
    bounds,
    recommendedScale,
    anchorToTerrain,
  },
) {
  const rawScale = Number(record.scale);
  const sourceScale = !Number.isFinite(rawScale) || rawScale === 0
    ? 1
    : Math.abs(rawScale);
  const scale = Number(recommendedScale) * sourceScale;
  const groundOffset = anchorToTerrain
    ? recomputeEnvironmentGroundOffset(
      bounds,
      record.yawRadians,
      record.flags,
    )
    : 0;
  const rotation = webglRotationQuarter(
    record.yawRadians,
    record.flags,
  );
  const matrix = [
    rotation[0] * scale,
    rotation[1] * scale,
    rotation[2] * scale,
    0,
    rotation[3] * scale,
    rotation[4] * scale,
    rotation[5] * scale,
    0,
    rotation[6] * scale,
    rotation[7] * scale,
    rotation[8] * scale,
    0,
    Number(record.x),
    Number(elevation) + groundOffset * scale,
    Number(record.y),
    1,
  ];
  return {
    placement: {
      scale,
      groundOffset,
      anchorToTerrain,
    },
    matrix,
  };
}

function inspectExactDirectory(directory, expectedNames, code) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(directory);
  } catch (error) {
    reject(code, {
      directory,
      reason: error?.code ?? error?.message ?? String(error),
    });
  }
  guard(
    !directoryStat.isSymbolicLink(),
    'input-directory-is-symlink-or-junction',
    { directory },
  );
  guard(
    directoryStat.isDirectory(),
    'input-path-is-not-directory',
    { directory },
  );
  const entries = fs.readdirSync(directory, {
    withFileTypes: true,
  }).map((entry) => entry.name).sort((left, right) => (
    left.localeCompare(right)
  ));
  requireEqual(
    entries,
    [...expectedNames].sort((left, right) => left.localeCompare(right)),
    code,
    'exact-file-set',
  );
  return entries;
}

function readPinnedBuffer(
  absolutePath,
  logicalPath,
  pin,
  bufferOverrides,
) {
  const entryStat = fs.lstatSync(absolutePath);
  guard(
    !entryStat.isSymbolicLink() && entryStat.isFile(),
    'input-entry-not-regular-file',
    { logicalPath },
  );
  const diskBuffer = fs.readFileSync(absolutePath);
  const buffer = bufferOverrides?.has(logicalPath)
    ? Buffer.from(bufferOverrides.get(logicalPath))
    : diskBuffer;
  const actualHash = sha256(buffer);
  guard(
    buffer.length === pin.bytes && actualHash === pin.sha256,
    'input-artifact-identity-mismatch',
    {
      logicalPath,
      actualBytes: buffer.length,
      expectedBytes: pin.bytes,
      actualSha256: actualHash,
      expectedSha256: pin.sha256,
    },
  );
  return {
    buffer,
    identity: {
      logicalPath,
      bytes: buffer.length,
      lines: countLines(buffer),
      sha256: actualHash,
    },
  };
}

function parseJsonBuffer(buffer, logicalPath) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    reject('input-json-invalid', {
      logicalPath,
      message: error?.message ?? String(error),
    });
  }
}

function sourceFixturePathFor(logicalPath) {
  return `source/${logicalPath}`;
}

function expectedSourceFixtureDirectories() {
  const directories = new Set(['']);
  for (const filePath of RF_W041_SOURCE_FIXTURE_EXPECTED_FILES) {
    const segments = filePath.split('/');
    segments.pop();
    for (let index = 1; index <= segments.length; index += 1) {
      directories.add(segments.slice(0, index).join('/'));
    }
  }
  return [...directories].sort(
    (left, right) => left.localeCompare(right),
  );
}

function inspectSourceFixtureTree(sourceFixtureRoot) {
  let rootStat;
  try {
    rootStat = fs.lstatSync(sourceFixtureRoot);
  } catch (error) {
    reject('source-fixture-directory-unreadable', {
      sourceFixtureRoot,
      reason: error?.code ?? error?.message ?? String(error),
    });
  }
  guard(
    !rootStat.isSymbolicLink(),
    'source-fixture-root-is-symlink-or-junction',
    { sourceFixtureRoot },
  );
  guard(
    rootStat.isDirectory(),
    'source-fixture-root-not-directory',
    { sourceFixtureRoot },
  );

  const expectedFiles = [
    ...RF_W041_SOURCE_FIXTURE_EXPECTED_FILES,
  ].sort((left, right) => left.localeCompare(right));
  const expectedDirectories = expectedSourceFixtureDirectories();
  const seenFiles = [];
  const seenDirectories = [];

  const walk = (absoluteDirectory, relativeDirectory) => {
    seenDirectories.push(relativeDirectory);
    const entries = fs.readdirSync(absoluteDirectory, {
      withFileTypes: true,
    }).map((entry) => entry.name).sort(
      (left, right) => left.localeCompare(right),
    );
    for (const name of entries) {
      const relativePath = relativeDirectory
        ? `${relativeDirectory}/${name}`
        : name;
      const absolutePath = path.join(absoluteDirectory, name);
      const entryStat = fs.lstatSync(absolutePath);
      const scope = entryStat.isDirectory()
        ? 'directory'
        : 'leaf';
      guard(
        !entryStat.isSymbolicLink(),
        'source-fixture-entry-is-symlink-or-junction',
        { relativePath, scope },
      );
      if (entryStat.isDirectory()) {
        guard(
          expectedDirectories.includes(relativePath),
          'source-fixture-extra-directory',
          { relativePath },
        );
        walk(absolutePath, relativePath);
        continue;
      }
      guard(
        entryStat.isFile(),
        'source-fixture-entry-not-regular-file',
        { relativePath },
      );
      guard(
        expectedFiles.includes(relativePath),
        'source-fixture-extra-file',
        { relativePath },
      );
      seenFiles.push(relativePath);
    }
  };

  walk(sourceFixtureRoot, '');
  seenFiles.sort((left, right) => left.localeCompare(right));
  seenDirectories.sort((left, right) => left.localeCompare(right));
  requireEqual(
    seenFiles,
    expectedFiles,
    'source-fixture-exact-file-set-mismatch',
    'fixture files',
  );
  requireEqual(
    seenDirectories,
    expectedDirectories,
    'source-fixture-exact-directory-set-mismatch',
    'fixture directories',
  );
  return {
    fileSet: seenFiles,
    directorySet: seenDirectories,
  };
}

function sourceAnchorMetadata(text, anchor) {
  const firstIndex = text.indexOf(anchor);
  return {
    anchor,
    occurrences: text.split(anchor).length - 1,
    firstLine: firstIndex === -1
      ? null
      : text.slice(0, firstIndex).split('\n').length,
  };
}

export function loadRfW041SourceFixture({
  repoRoot = REPO_PATH,
  sourceFixtureRoot = path.join(
    path.resolve(repoRoot),
    RF_W041_SOURCE_FIXTURE_DIRECTORY,
  ),
  workspaceSourcePins = RF_W041_WORKSPACE_SOURCE_PINS,
  bufferOverrides = new Map(),
} = {}) {
  requireEqual(
    workspaceSourcePins,
    RF_W041_WORKSPACE_SOURCE_PINS,
    'source-fixture-pins-mismatch',
    'workspace source pins',
  );
  guard(
    typeof sourceFixtureRoot === 'string'
      && sourceFixtureRoot.trim().length > 0,
    'source-fixture-root-invalid',
    'sourceFixtureRoot must be a non-empty string',
  );
  const resolvedSourceFixtureRoot = path.resolve(
    sourceFixtureRoot,
  );
  const tree = inspectSourceFixtureTree(
    resolvedSourceFixtureRoot,
  );
  const indexPath = path.join(
    resolvedSourceFixtureRoot,
    RF_W041_SOURCE_FIXTURE_INDEX_FILE,
  );
  const indexStat = fs.lstatSync(indexPath);
  guard(
    !indexStat.isSymbolicLink() && indexStat.isFile(),
    'source-fixture-index-not-regular-file',
    { indexPath },
  );
  const diskIndexBuffer = fs.readFileSync(indexPath);
  const indexOverride = bufferOverrides?.has(
    RF_W041_SOURCE_FIXTURE_INDEX_PATH,
  )
    ? Buffer.from(
      bufferOverrides.get(RF_W041_SOURCE_FIXTURE_INDEX_PATH),
    )
    : null;
  const indexBuffer = indexOverride ?? diskIndexBuffer;
  const indexIdentity = {
    logicalPath: RF_W041_SOURCE_FIXTURE_INDEX_PATH,
    bytes: indexBuffer.length,
    lines: countLines(indexBuffer),
    sha256: sha256(indexBuffer),
  };
  requireEqual(
    {
      bytes: indexIdentity.bytes,
      lines: indexIdentity.lines,
      sha256: indexIdentity.sha256,
    },
    RF_W041_SOURCE_FIXTURE_INDEX_PIN,
    'source-fixture-index-identity-mismatch',
    'fixture index',
  );
  let storedIndex;
  try {
    storedIndex = JSON.parse(indexBuffer.toString('utf8'));
  } catch (error) {
    reject('source-fixture-index-invalid', {
      message: error?.message ?? String(error),
    });
  }

  const sourceRows = [];
  const workspaceSources = [];
  const sourceBuffersByKey = new Map();
  const sourceManifestHashRows = [];
  for (const [key, pin] of Object.entries(
    RF_W041_WORKSPACE_SOURCE_PINS,
  )) {
    const fixturePath = sourceFixturePathFor(pin.logicalPath);
    const absolutePath = path.join(
      resolvedSourceFixtureRoot,
      ...fixturePath.split('/'),
    );
    const entryStat = fs.lstatSync(absolutePath);
    guard(
      !entryStat.isSymbolicLink() && entryStat.isFile(),
      'source-fixture-source-not-regular-file',
      { key, fixturePath },
    );
    const diskBuffer = fs.readFileSync(absolutePath);
    const overrideBuffer = bufferOverrides?.has(fixturePath)
      ? Buffer.from(bufferOverrides.get(fixturePath))
      : (
        bufferOverrides?.has(pin.logicalPath)
          ? Buffer.from(bufferOverrides.get(pin.logicalPath))
          : null
      );
    const buffer = overrideBuffer ?? diskBuffer;
    const actualLines = countLines(buffer);
    const actualSha256 = sha256(buffer);
    const expectedLines =
      RF_W041_SOURCE_FIXTURE_SOURCE_LINES[key];
    guard(
      buffer.length === pin.bytes
        && actualLines === expectedLines
        && actualSha256 === pin.sha256,
      'source-fixture-source-identity-mismatch',
      {
        key,
        logicalPath: pin.logicalPath,
        fixturePath,
        actualBytes: buffer.length,
        expectedBytes: pin.bytes,
        actualLines,
        expectedLines,
        actualSha256,
        expectedSha256: pin.sha256,
      },
    );
    const text = buffer.toString('utf8');
    const detailedAnchors = pin.anchors.map((anchor) => (
      sourceAnchorMetadata(text, anchor)
    ));
    const missingAnchors = detailedAnchors.filter(
      (entry) => entry.occurrences === 0,
    );
    guard(
      missingAnchors.length === 0,
      'source-fixture-anchor-mismatch',
      {
        key,
        logicalPath: pin.logicalPath,
        missing: missingAnchors.map((entry) => entry.anchor),
      },
    );
    sourceRows.push({
      key,
      logicalPath: pin.logicalPath,
      fixturePath,
      role: pin.role,
      bytes: buffer.length,
      lines: actualLines,
      sha256: actualSha256,
      anchors: detailedAnchors,
    });
    workspaceSources.push({
      key,
      logicalPath: pin.logicalPath,
      role: pin.role,
      bytes: buffer.length,
      lines: actualLines,
      sha256: actualSha256,
      anchors: detailedAnchors.map((entry) => ({
        anchor: entry.anchor,
        occurrences: entry.occurrences,
        matched: true,
      })),
    });
    sourceBuffersByKey.set(key, buffer);
    sourceManifestHashRows.push(
      `${pin.logicalPath}\t${buffer.length}\t${actualSha256}\n`,
    );
  }
  const totalSourceBytes = sourceRows.reduce(
    (total, entry) => total + entry.bytes,
    0,
  );
  const aggregateSourceManifestSha256 = sha256(
    Buffer.from(sourceManifestHashRows.join(''), 'utf8'),
  );
  requireEqual(
    {
      totalSourceBytes,
      aggregateSourceManifestSha256,
    },
    {
      totalSourceBytes: RF_W041_SOURCE_FIXTURE_TOTAL_BYTES,
      aggregateSourceManifestSha256:
        RF_W041_SOURCE_FIXTURE_AGGREGATE_MANIFEST_SHA256,
    },
    'source-fixture-aggregate-mismatch',
    'fixture aggregate',
  );
  const expectedIndex = {
    schema: RF_W041_SOURCE_FIXTURE_SCHEMA,
    schemaVersion: 1,
    fixtureIdentifier: RF_W041_SOURCE_FIXTURE_IDENTIFIER,
    fixedTimestamp: RF_W041_GENERATED_AT,
    observedWorkItem: RF_W041_WORK_ITEM,
    observedIssue: RF_W041_ISSUE_NUMBER,
    observedRound: RF_W041_ROUND,
    snapshotScope: 'observed-w041-working-tree',
    claimedGloballyFrozen: true,
    sourceCount: 7,
    totalBytes: totalSourceBytes,
    aggregateSourceManifestSha256,
    exactFileSet: [
      ...RF_W041_SOURCE_FIXTURE_EXPECTED_FILES,
    ],
    sources: sourceRows,
  };
  requireEqual(
    storedIndex,
    expectedIndex,
    'source-fixture-index-content-mismatch',
    'fixture index content',
  );
  requireCanonicalDigest(
    workspaceSources,
    RF_W041_WORKSPACE_SOURCES_CANONICAL_SHA256,
    'source-fixture-workspace-sources-digest-mismatch',
    'fixture workspace sources',
  );
  return {
    schema: RF_W041_SOURCE_FIXTURE_SCHEMA,
    fixtureIdentifier: RF_W041_SOURCE_FIXTURE_IDENTIFIER,
    fixtureDirectory: RF_W041_SOURCE_FIXTURE_DIRECTORY,
    resolvedSourceFixtureRoot,
    exactFileSet: tree.fileSet,
    directorySet: tree.directorySet,
    index: storedIndex,
    indexIdentity,
    sourceRows,
    workspaceSources,
    sourceBuffersByKey,
  };
}

export function loadRfW041FrozenInputs({
  repoRoot = REPO_PATH,
  pins = RF_W041_FROZEN_INPUTS,
  workspaceSourcePins = RF_W041_WORKSPACE_SOURCE_PINS,
  sourceFixtureRoot = path.join(
    path.resolve(repoRoot),
    RF_W041_SOURCE_FIXTURE_DIRECTORY,
  ),
  bufferOverrides = new Map(),
} = {}) {
  const groups = [];
  const fileIdentities = new Map();
  const buffersByKey = new Map();
  for (const pinGroup of pins) {
    const directory = path.join(repoRoot, pinGroup.directory);
    const expectedNames = Object.keys(pinGroup.files);
    const entries = inspectExactDirectory(
      directory,
      expectedNames,
      'input-exact-file-set-mismatch',
    );
    const files = [];
    for (const name of entries) {
      const relativePath = `${pinGroup.directory}/${name}`;
      const read = readPinnedBuffer(
        path.join(directory, name),
        relativePath,
        pinGroup.files[name],
        bufferOverrides,
      );
      files.push(read.identity);
      fileIdentities.set(relativePath, read.identity);
      buffersByKey.set(`${pinGroup.id}/${name}`, read.buffer);
    }
    groups.push({
      id: pinGroup.id,
      role: pinGroup.role,
      directory: pinGroup.directory,
      exactFileSet: entries,
      totalBytes: files.reduce(
        (total, entry) => total + entry.bytes,
        0,
      ),
      files,
    });
  }

  const hasWorkspaceSources = (
    Object.keys(workspaceSourcePins).length > 0
  );
  const sourceFixture = hasWorkspaceSources
    ? loadRfW041SourceFixture({
      repoRoot,
      sourceFixtureRoot,
      workspaceSourcePins,
      bufferOverrides,
    })
    : null;
  const workspaceSources = sourceFixture
    ? sourceFixture.workspaceSources
    : [];
  if (sourceFixture) {
    const pinsByKey = new Map(
      sourceFixture.sourceRows.map((entry) => [entry.key, entry]),
    );
    for (const identity of workspaceSources) {
      const sourceRow = pinsByKey.get(identity.key);
      fileIdentities.set(identity.logicalPath, identity);
      buffersByKey.set(
        `source/${identity.key}`,
        sourceFixture.sourceBuffersByKey.get(identity.key),
      );
      guard(
        Boolean(sourceRow)
          && sourceRow.sha256 === identity.sha256,
        'source-fixture-workspace-source-link-mismatch',
        { key: identity.key },
      );
    }
  }

  const parse = (key) => parseJsonBuffer(buffersByKey.get(key), key);
  const documents = {
    e144: {
      coverageMatrix: parse(
        'E144/active-interior-coverage-matrix.json',
      ),
      evidence: parse('E144/evidence.json'),
      sourceTransformContract: parse(
        'E144/source-transform-contract.json',
      ),
    },
    e147: {
      bridgeMatrix: parse(
        'E147/bridge-footprint-candidate-matrix.json',
      ),
      evidence: parse('E147/evidence.json'),
      sceneGraphMatrix: parse(
        'E147/scene-graph-transform-matrix.json',
      ),
      terrainRecoveryMatrix: parse(
        'E147/terrain-recovery-matrix.json',
      ),
    },
    e148: {
      bridgeMatrix: parse('E148/bridge-semantics-matrix.json'),
      evidence: parse('E148/evidence.json'),
      originalTransformContract: parse(
        'E148/original-transform-elevation-contract.json',
      ),
    },
    w036: {
      activeZoneMatrix: parse(
        'RF-W036/active-zone-matrix.json',
      ),
      classificationMatrix: parse(
        'RF-W036/classification-matrix.json',
      ),
      report: parse('RF-W036/report.json'),
    },
    w038: {
      manifest: parse('RF-W038/manifest.json'),
      matrix: parse('RF-W038/matrix.json'),
    },
  };

  return {
    schema: 'gayax-rf-w041-frozen-inputs-v1',
    repoRoot,
    groups,
    workspaceSources,
    sourceFixture,
    sourceObservation: sourceFixture
      ? RF_W041_SOURCE_OBSERVATION_BINDING
      : null,
    fileIdentities,
    buffersByKey,
    documents,
  };
}

function inspectCurrentSourceRootBoundary(currentSourceRoot) {
  guard(
    typeof currentSourceRoot === 'string'
      && currentSourceRoot.trim().length > 0,
    'current-source-root-invalid',
    'currentSourceRoot must be a non-empty string',
  );
  const resolvedRoot = path.resolve(currentSourceRoot);
  let rootStat;
  try {
    rootStat = fs.lstatSync(resolvedRoot);
  } catch (error) {
    reject('current-source-root-unreadable', {
      currentSourceRoot: resolvedRoot,
      reason: error?.code ?? error?.message ?? String(error),
    });
  }
  guard(
    !rootStat.isSymbolicLink(),
    'current-source-root-is-symlink-or-junction',
    { currentSourceRoot: resolvedRoot },
  );
  guard(
    rootStat.isDirectory(),
    'current-source-root-not-directory',
    { currentSourceRoot: resolvedRoot },
  );
  return resolvedRoot;
}

function pathContains(root, target) {
  const relative = path.relative(root, target);
  return (
    relative === ''
    || (
      relative !== '..'
      && !relative.startsWith(`..${path.sep}`)
      && !path.isAbsolute(relative)
    )
  );
}

function inspectCurrentSourcePathBoundary(
  resolvedRoot,
  logicalPath,
) {
  guard(
    typeof logicalPath === 'string'
      && logicalPath.length > 0,
    'current-source-logical-path-invalid',
    { logicalPath },
  );
  const normalizedPath = logicalPath.replaceAll('\\', '/');
  guard(
    !path.isAbsolute(logicalPath)
      && normalizedPath === logicalPath
      && !normalizedPath.split('/').some(
        (segment) => segment === '' || segment === '.' || segment === '..',
      ),
    'current-source-logical-path-invalid',
    { logicalPath },
  );
  const segments = logicalPath.split('/');
  let cursor = resolvedRoot;
  for (let index = 0; index < segments.length; index += 1) {
    cursor = path.join(cursor, segments[index]);
    guard(
      pathContains(resolvedRoot, cursor),
      'current-source-path-escapes-root',
      { logicalPath },
    );
    let stat;
    try {
      stat = fs.lstatSync(cursor);
    } catch (error) {
      if (error?.code === 'ENOENT') {
        return {
          target: cursor,
          stat: null,
          boundary: 'missing',
        };
      }
      reject('current-source-path-unreadable', {
        logicalPath,
        reason: error?.code ?? error?.message ?? String(error),
      });
    }
    if (stat.isSymbolicLink()) {
      reject(
        index === segments.length - 1
          ? 'current-source-leaf-is-symlink-or-junction'
          : 'current-source-nested-is-symlink-or-junction',
        { logicalPath, target: cursor },
      );
    }
    if (index < segments.length - 1 && !stat.isDirectory()) {
      reject('current-source-ancestor-not-directory', {
        logicalPath,
        segment: segments.slice(0, index + 1).join('/'),
      });
    }
    if (index === segments.length - 1) {
      return {
        target: cursor,
        stat,
        boundary: stat.isFile() ? 'regular-file' : 'non-regular',
      };
    }
  }
  reject('current-source-path-unresolved', { logicalPath });
}

export function inspectRfW041SourceDrift({
  repoRoot = REPO_PATH,
  sourceFixtureRoot = path.join(
    path.resolve(repoRoot),
    RF_W041_SOURCE_FIXTURE_DIRECTORY,
  ),
  currentSourceRoot = repoRoot,
  workspaceSourcePins = RF_W041_WORKSPACE_SOURCE_PINS,
  bufferOverrides = new Map(),
} = {}) {
  const fixture = loadRfW041SourceFixture({
    repoRoot,
    sourceFixtureRoot,
    workspaceSourcePins,
    bufferOverrides,
  });
  const resolvedCurrentRoot = inspectCurrentSourceRootBoundary(
    currentSourceRoot,
  );
  const sourceEntries = [];
  const anchorEntries = [];
  for (const historical of fixture.sourceRows) {
    const boundary = inspectCurrentSourcePathBoundary(
      resolvedCurrentRoot,
      historical.logicalPath,
    );
    let status;
    let reason = null;
    let actual = null;
    let currentText = null;
    if (!boundary.stat) {
      status = 'missing';
      reason = 'missing';
    } else if (!boundary.stat.isFile()) {
      status = 'drifted';
      reason = 'non-regular';
    } else {
      const buffer = fs.readFileSync(boundary.target);
      actual = {
        bytes: buffer.length,
        lines: countLines(buffer),
        sha256: sha256(buffer),
      };
      currentText = buffer.toString('utf8');
      status = (
        actual.bytes === historical.bytes
        && actual.lines === historical.lines
        && actual.sha256 === historical.sha256
      )
        ? 'unchanged'
        : 'drifted';
      reason = status === 'unchanged'
        ? null
        : 'source-identity-mismatch';
    }
    const sourceAnchors = historical.anchors.map((anchor) => {
      const current = typeof currentText === 'string'
        ? sourceAnchorMetadata(currentText, anchor.anchor)
        : {
          anchor: anchor.anchor,
          occurrences: 0,
          firstLine: null,
        };
      const occurrenceDrift = (
        current.occurrences !== anchor.occurrences
      );
      const lineDrift = current.firstLine !== anchor.firstLine;
      const entry = {
        sourceKey: historical.key,
        logicalPath: historical.logicalPath,
        anchor: anchor.anchor,
        historicalOccurrences: anchor.occurrences,
        currentOccurrences: current.occurrences,
        historicalFirstLine: anchor.firstLine,
        currentFirstLine: current.firstLine,
        occurrenceDrift,
        lineDrift,
        exact: !occurrenceDrift && !lineDrift,
      };
      anchorEntries.push(entry);
      return entry;
    });
    sourceEntries.push({
      key: historical.key,
      logicalPath: historical.logicalPath,
      fixturePath: historical.fixturePath,
      status,
      reason,
      byteDrift: status !== 'unchanged',
      expected: {
        bytes: historical.bytes,
        lines: historical.lines,
        sha256: historical.sha256,
      },
      actual,
      anchors: {
        checkedCount: sourceAnchors.length,
        exactCount: sourceAnchors.filter(
          (entry) => entry.exact,
        ).length,
        driftCount: sourceAnchors.filter(
          (entry) => !entry.exact,
        ).length,
        entries: sourceAnchors,
      },
    });
  }
  const byteDrift = {
    sourceRootBoundary: 'current-working-tree-read-only',
    rootLstatRegularDirectory: true,
    nestedJunctionsRejected: true,
    leafJunctionsRejected: true,
    lexicalPathContainmentVerified: true,
    checkedSourceCount: sourceEntries.length,
    unchangedSourceCount: sourceEntries.filter(
      (entry) => entry.status === 'unchanged',
    ).length,
    driftedSourceCount: sourceEntries.filter(
      (entry) => entry.status === 'drifted',
    ).length,
    missingSourceCount: sourceEntries.filter(
      (entry) => entry.status === 'missing',
    ).length,
    totalHistoricalBytes: fixture.index.totalBytes,
    totalCurrentBytes: sourceEntries.reduce(
      (total, entry) => total + (entry.actual?.bytes ?? 0),
      0,
    ),
    entries: sourceEntries,
  };
  const anchorDrift = {
    checkedCount: anchorEntries.length,
    exactCount: anchorEntries.filter(
      (entry) => entry.exact,
    ).length,
    driftCount: anchorEntries.filter(
      (entry) => !entry.exact,
    ).length,
    entries: anchorEntries,
  };
  const driftDetected = (
    byteDrift.driftedSourceCount > 0
    || byteDrift.missingSourceCount > 0
    || anchorDrift.driftCount > 0
  );
  return {
    mode: 'source-drift',
    workItem: RF_W041_WORK_ITEM,
    issue: RF_W041_ISSUE,
    sourceDriftIssue: '#129',
    status: driftDetected ? 'drift-detected' : 'no-drift',
    driftDetected,
    sourceFixture: {
      schema: RF_W041_SOURCE_FIXTURE_SCHEMA,
      fixtureIdentifier: RF_W041_SOURCE_FIXTURE_IDENTIFIER,
      fixtureDirectory: RF_W041_SOURCE_FIXTURE_DIRECTORY,
      snapshotIndexPin: {
        ...RF_W041_SOURCE_FIXTURE_INDEX_PIN,
      },
      exactFileCount:
        RF_W041_SOURCE_FIXTURE_EXPECTED_FILES.length,
      sourceFileCount: fixture.sourceRows.length,
      totalSourceBytes:
        RF_W041_SOURCE_FIXTURE_TOTAL_BYTES,
      aggregateSourceManifestSha256:
        RF_W041_SOURCE_FIXTURE_AGGREGATE_MANIFEST_SHA256,
    },
    byteDrift,
    anchorDrift,
    readonlyBoundary: {
      currentProductModulesImported: false,
      currentSourcesParticipateInHistoricalExitCode: false,
      historicalFixtureModified: false,
      historicalOutputsModified: false,
      gitMutation: false,
    },
  };
}

function assertRfW041FrozenInputIdentity(
  frozenInputs,
  {
    expectedSchema = 'gayax-rf-w041-frozen-inputs-v1',
    requireDocuments = true,
  } = {},
) {
  guard(
    Boolean(frozenInputs) && typeof frozenInputs === 'object',
    'frozen-inputs-invalid',
    'frozenInputs must be an object',
  );
  requireEqual(
    {
      schema: frozenInputs.schema,
      groupCount: Array.isArray(frozenInputs.groups)
        ? frozenInputs.groups.length
        : null,
      workspaceSourceCount: Array.isArray(
        frozenInputs.workspaceSources,
      )
        ? frozenInputs.workspaceSources.length
        : null,
      fileCount: Array.isArray(frozenInputs.groups)
        ? frozenInputs.groups.reduce(
          (total, group) => (
            total + (Array.isArray(group?.files) ? group.files.length : 0)
          ),
          0,
        )
        : null,
      documentsObject:
        !requireDocuments
        || (
          Boolean(frozenInputs.documents)
          && typeof frozenInputs.documents === 'object'
        ),
    },
    {
      schema: expectedSchema,
      groupCount: 5,
      workspaceSourceCount: 7,
      fileCount: 37,
      documentsObject: true,
    },
    'frozen-inputs-identity-mismatch',
    'frozen inputs',
  );
  requireCanonicalDigest(
    frozenInputs.groups,
    RF_W041_FROZEN_GROUPS_CANONICAL_SHA256,
    'frozen-input-groups-digest-mismatch',
    'frozen input groups',
  );
  requireCanonicalDigest(
    frozenInputs.workspaceSources,
    RF_W041_WORKSPACE_SOURCES_CANONICAL_SHA256,
    'frozen-input-workspace-sources-digest-mismatch',
    'workspace sources',
  );
  if (
    Object.prototype.hasOwnProperty.call(
      frozenInputs,
      'sourceObservation',
    )
    && frozenInputs.workspaceSources.length > 0
  ) {
    requireEqual(
      frozenInputs.sourceObservation,
      RF_W041_SOURCE_OBSERVATION_BINDING,
      'frozen-input-source-observation-mismatch',
      'source observation',
    );
  }
  return true;
}

function indexByZone(rows, code, label) {
  const map = new Map();
  for (const row of rows) {
    const zoneId = String(row.zoneId);
    guard(!map.has(zoneId), `${code}-duplicate-zone`, {
      label,
      zoneId,
    });
    map.set(zoneId, row);
  }
  return map;
}

function sortedZoneIds(rows) {
  return rows.map((row) => String(row.zoneId)).sort();
}

function canonicalNumber(value) {
  return Number.isFinite(value) ? roundNumber(value, 6) : value;
}

function alignRotationFixtures(e148TransformEvidence) {
  const storedFixtures = e148TransformEvidence.rotationFixtures;
  requireEqual(
    storedFixtures.map((entry) => entry.id),
    [...RF_W041_ROTATION_FIXTURE_IDS],
    'rotation-fixture-set-mismatch',
    'fixture ids',
  );
  const fixtures = storedFixtures.map((fixture) => {
    const clientRotation = clientRotationFromTrig(
      fixture.yawRadians,
      fixture.flags,
    );
    const expectedWebgl = axisSwapRotation(clientRotation);
    const recomputedWebgl = webglRotationQuarter(
      fixture.yawRadians,
      fixture.flags,
    );
    const roundedClient = clientRotation.map(
      (value) => roundNumber(value, 12),
    );
    const roundedWebgl = recomputedWebgl.map(
      (value) => roundNumber(value, 12),
    );
    const parityDifference = flatMaxDifference(
      recomputedWebgl,
      expectedWebgl,
    );
    guard(
      parityDifference <= 1e-12,
      'rotation-fixture-parity-failed',
      { id: fixture.id, parityDifference },
    );
    requireUniformClose(
      clientRotation,
      fixture.clientRotationFlatRowMajor,
      1e-12,
      'rotation-fixture-client-mismatch',
      fixture.id,
    );
    requireUniformClose(
      recomputedWebgl,
      fixture.webglRotationFlatRowMajor,
      1e-12,
      'rotation-fixture-webgl-mismatch',
      fixture.id,
    );
    requireClose(
      fixture.maxAbsDifference,
      parityDifference,
      1e-12,
      'rotation-fixture-recorded-difference-mismatch',
      fixture.id,
    );
    return {
      id: fixture.id,
      yawRadians: fixture.yawRadians,
      flags: fixture.flags,
      lowByteQuarterTurn: (fixture.flags & 0xff) % 4,
      highBitClientYAxis: (fixture.flags & 0x8000) !== 0,
      clientRotationFlatRowMajor: roundedClient,
      webglRotationFlatRowMajor: roundedWebgl,
      recomputedMaxAbsDifference: parityDifference,
      storedMaxAbsDifference: fixture.maxAbsDifference,
      matched: true,
    };
  });

  let periodicCheckCount = 0;
  let periodicMaxAbsDifference = 0;
  const periodicFlags = [];
  for (let lowByte = 0; lowByte <= 255; lowByte += 1) {
    periodicFlags.push(lowByte, 0x8000 | lowByte);
  }
  for (const flags of periodicFlags) {
    const exact = axisSwapRotation(
      clientRotationFromTrig(0.7, flags),
    );
    const quarter = webglRotationQuarter(0.7, flags);
    const difference = flatMaxDifference(exact, quarter);
    periodicMaxAbsDifference = Math.max(
      periodicMaxAbsDifference,
      difference,
    );
    periodicCheckCount += 1;
  }
  guard(
    periodicMaxAbsDifference <= 1e-12,
    'rotation-low-byte-periodicity-failed',
    { periodicMaxAbsDifference, periodicCheckCount },
  );
  return {
    fixtures,
    fixtureCount: fixtures.length,
    maximumFixtureDifference: Math.max(
      ...fixtures.map((entry) => entry.recomputedMaxAbsDifference),
    ),
    lowBytePeriodicity: {
      checkedFlagCount: periodicCheckCount,
      maxAbsDifference: periodicMaxAbsDifference,
      equivalentWithinTolerance: true,
      tolerance: 1e-12,
      formula: '(flags & 0xff) % 4 is periodic-equivalent to the trig angle for integer flags',
      mappedLowBytesAtMostThree: true,
    },
  };
}

function alignGroundOffsetFixtures(e148TransformEvidence) {
  const storedFixtures = e148TransformEvidence.groundOffsetFixtures;
  requireEqual(
    storedFixtures.map((entry) => entry.id),
    [...RF_W041_GROUND_OFFSET_FIXTURE_IDS],
    'ground-offset-fixture-set-mismatch',
    'fixture ids',
  );
  const fixtures = storedFixtures.map((fixture) => {
    const rebuilt = recomputeEnvironmentModelMatrix(
      {
        x: 100,
        y: 200,
        yawRadians: fixture.yawRadians,
        flags: fixture.flags,
        scale: 2,
      },
      {
        elevation: 10,
        bounds: fixture.bounds,
        recommendedScale: 0.05,
        anchorToTerrain: fixture.anchorToTerrain,
      },
    );
    const rebuiltMatrix = rebuilt.matrix.map(
      (value) => roundNumber(value, 6),
    );
    const rebuiltScale = roundNumber(rebuilt.placement.scale, 6);
    const rebuiltOffset = roundNumber(
      rebuilt.placement.groundOffset,
      6,
    );
    const rebuiltBaseY = roundNumber(rebuilt.matrix[13], 6);
    requireClose(
      rebuilt.placement.groundOffset,
      fixture.expectedGroundOffset,
      1e-12,
      'ground-offset-fixture-offset-mismatch',
      fixture.id,
    );
    requireClose(
      rebuilt.matrix[13],
      fixture.expectedPlacementBaseY,
      1e-6,
      'ground-offset-fixture-base-y-mismatch',
      fixture.id,
    );
    requireEqual(
      rebuiltMatrix,
      fixture.expectedWebglMatrix,
      'ground-offset-fixture-matrix-mismatch',
      fixture.id,
    );
    requireClose(
      rebuiltScale,
      fixture.effectiveScale,
      1e-12,
      'ground-offset-fixture-scale-mismatch',
      fixture.id,
    );
    requireClose(
      rebuiltOffset,
      fixture.actualGroundOffset,
      1e-12,
      'ground-offset-fixture-recorded-offset-mismatch',
      fixture.id,
    );
    requireClose(
      rebuiltBaseY,
      fixture.actualPlacementBaseY,
      1e-6,
      'ground-offset-fixture-recorded-base-y-mismatch',
      fixture.id,
    );
    requireEqual(
      rebuiltMatrix,
      fixture.actualWebglMatrix,
      'ground-offset-fixture-recorded-matrix-mismatch',
      fixture.id,
    );
    return {
      id: fixture.id,
      yawRadians: fixture.yawRadians,
      flags: fixture.flags,
      anchorToTerrain: fixture.anchorToTerrain,
      bounds: fixture.bounds,
      effectiveScale: rebuiltScale,
      groundOffset: rebuiltOffset,
      placementBaseY: rebuiltBaseY,
      webglMatrix: rebuiltMatrix,
      matched: true,
    };
  });
  return {
    fixtures,
    fixtureCount: fixtures.length,
    maximumAbsoluteMatrixDifference: 0,
  };
}

function compareTransformScalar(actual, expected, label, zoneId) {
  const normalizedActual = canonicalNumber(actual);
  const normalizedExpected = canonicalNumber(expected);
  requireEqual(
    normalizedActual,
    normalizedExpected,
    'presentation-transform-mismatch',
    `${zoneId}:${label}`,
  );
}

function compareTransformVector(actual, expected, label, zoneId) {
  requireEqual(
    actual,
    expected,
    'presentation-transform-vector-mismatch',
    `${zoneId}:${label}`,
  );
}

function alignPresentationTransforms(e144, e147) {
  const e144Transform = e144.contract.transform;
  requireEqual(
    {
      presentationOnly: e144Transform.presentationOnly,
      placementSource: e144Transform.placementSource,
      precision: e144Transform.precision,
      authoritativeCollision: e144Transform.authoritativeCollision,
      scale: e144Transform.scale,
      sourceToWorldRatio: e144Transform.sourceToWorldRatio,
      axisSigns: e144Transform.axisSigns,
      reflectionAxis: e144Transform.reflectionAxis,
      determinantSign: e144Transform.determinantSign,
      yawRadians: e144Transform.yawRadians,
    },
    {
      presentationOnly: true,
      placementSource: 'web-replica-presentation-fit',
      precision: 'B-inferred/presentation-only',
      authoritativeCollision: false,
      scale: 0.05,
      sourceToWorldRatio: 20,
      axisSigns: [1, 1, -1],
      reflectionAxis: 'z',
      determinantSign: -1,
      yawRadians: 0,
    },
    'e144-presentation-transform-policy-changed',
    'common transform policy',
  );
  requireEqual(
    e144Transform.translationFormula,
    {
      x: '-serverBounds.minX',
      y: '-serverOrigin.z',
      z: '-serverBounds.minY',
    },
    'e144-translation-formula-changed',
    'translation formula',
  );
  const e147Scenes = indexByZone(
    e147.scenes.scenes,
    'e147-scene',
    'scene graph',
  );
  requireEqual(
    sortedZoneIds(e147.scenes.scenes),
    [...RF_W041_CANONICAL_INTERIOR_SCENE_IDS].sort(),
    'e147-canonical-scene-set-mismatch',
    'canonical scenes',
  );
  const comparisons = e144Transform.perZone.map((row) => {
    const scene = e147Scenes.get(String(row.assetZoneId));
    guard(
      Boolean(scene),
      'e147-scene-missing-for-e144-zone',
      {
        zoneId: row.zoneId,
        assetZoneId: row.assetZoneId,
      },
    );
    const presentation = scene.presentation;
    requireEqual(
      {
        placementSource: presentation.placementSource,
        precision: presentation.precision,
        authoritativeCollision: presentation.authoritativeCollision,
        scale: presentation.scale,
        sourceToWorldRatio: presentation.sourceToWorldRatio,
        axisSigns: presentation.axisSigns,
        reflectionAxis: presentation.reflectionAxis,
        determinantSign: presentation.determinantSign,
        yawRadians: presentation.yawRadians,
      },
      {
        placementSource: row.placementSource,
        precision: row.precision,
        authoritativeCollision: row.authoritativeCollision,
        scale: row.transform.scale,
        sourceToWorldRatio: row.transform.sourceToWorldRatio,
        axisSigns: row.transform.axisSigns,
        reflectionAxis: row.transform.reflectionAxis,
        determinantSign: row.transform.determinantSign,
        yawRadians: row.transform.yawRadians,
      },
      'e144-e147-presentation-policy-mismatch',
      row.zoneId,
    );
    compareTransformVector(
      presentation.axisSigns,
      row.transform.axisSigns,
      'axisSigns',
      row.zoneId,
    );
    for (const axis of ['x', 'y', 'z']) {
      compareTransformScalar(
        presentation.translation[axis],
        row.transform.translation[axis],
        `translation.${axis}`,
        row.zoneId,
      );
    }
    for (const bound of ['min', 'max']) {
      requireEqual(
        presentation.mappedBounds[bound].map(canonicalNumber),
        row.mappedBounds[bound].map(canonicalNumber),
        'e144-e147-mapped-bounds-mismatch',
        `${row.zoneId}:${bound}`,
      );
    }
    for (const key of ['minX', 'maxX', 'minZ', 'maxZ']) {
      compareTransformScalar(
        presentation.boundsOverflow[key],
        row.boundsOverflow[key],
        `boundsOverflow.${key}`,
        row.zoneId,
      );
    }
    for (const key of ['minX', 'minY', 'maxX', 'maxY']) {
      compareTransformScalar(
        presentation.serverBounds[key],
        row.serverBounds[key],
        `serverBounds.${key}`,
        row.zoneId,
      );
    }
    for (const key of ['x', 'y', 'z']) {
      compareTransformScalar(
        presentation.serverOrigin[key],
        row.serverOrigin[key],
        `serverOrigin.${key}`,
        row.zoneId,
      );
    }
    return {
      zoneId: row.zoneId,
      assetZoneId: row.assetZoneId,
      isAlias: row.isAlias,
      boundsOverflow: row.boundsOverflow,
      mappedBounds: row.mappedBounds,
      translation: row.transform.translation,
      matched: true,
    };
  });
  const overflowRows = comparisons.filter((entry) => (
    Object.values(entry.boundsOverflow).some((value) => value !== 0)
  ));
  requireEqual(
    overflowRows.map((entry) => entry.zoneId),
    ['120'],
    'presentation-bounds-overflow-set-mismatch',
    'bounds overflow',
  );
  return {
    commonPolicy: {
      presentationOnly: true,
      placementSource: 'web-replica-presentation-fit',
      precision: 'B-inferred/presentation-only',
      authoritativeCollision: false,
      scale: 0.05,
      sourceToWorldRatio: 20,
      axisSigns: [1, 1, -1],
      reflectionAxis: 'z',
      determinantSign: -1,
      yawRadians: 0,
      translationFormula: e144Transform.translationFormula,
      boundsOverflowOnlyZoneId: '120',
    },
    e144RouteCount: comparisons.length,
    canonicalSceneComparisonCount: e147Scenes.size,
    comparisons,
    allMatched: true,
  };
}

function alignCanonicalResources(e144, e147) {
  const resources = e144.contract.resources;
  requireEqual(
    resources.canonicalSceneIds,
    [...RF_W041_CANONICAL_INTERIOR_SCENE_IDS],
    'e144-canonical-scene-set-mismatch',
    'canonical scene ids',
  );
  const e147Scenes = indexByZone(
    e147.scenes.scenes,
    'e147-resource',
    'scene graph',
  );
  const rows = resources.canonicalResources.map((resource) => {
    const scene = e147Scenes.get(String(resource.zoneId));
    guard(
      Boolean(scene),
      'e147-canonical-resource-missing',
      { zoneId: resource.zoneId },
    );
    requireEqual(
      {
        nifBytes: resource.nifBytes,
        nifSha256: resource.nifSha256,
        modelBytes: resource.modelBytes,
        modelSha256: resource.modelSha256,
      },
      {
        nifBytes: scene.source.nifBytes,
        nifSha256: scene.source.nifSha256,
        modelBytes: scene.source.modelBytes,
        modelSha256: scene.source.modelSha256,
      },
      'e144-e147-canonical-resource-identity-mismatch',
      resource.zoneId,
    );
    requireEqual(
      {
        primitiveCount: resource.primitiveCount,
        vertexCount: resource.vertexCount,
        triangleCount: resource.triangleCount,
        skippedShapes: resource.conversion.skippedShapes,
        skippedShapeReasons:
          resource.conversion.skippedShapeReasons,
      },
      {
        primitiveCount:
          scene.primitiveReconstruction.renderedPrimitiveCount,
        vertexCount:
          scene.primitiveReconstruction.renderedVertexCount,
        triangleCount:
          scene.primitiveReconstruction.renderedTriangleCount,
        skippedShapes:
          scene.primitiveReconstruction.skippedShapeCount,
        skippedShapeReasons:
          scene.primitiveReconstruction.skippedShapeReasons,
      },
      'e144-e147-canonical-resource-count-mismatch',
      resource.zoneId,
    );
    return {
      zoneId: resource.zoneId,
      nifBytes: resource.nifBytes,
      nifSha256: resource.nifSha256,
      modelBytes: resource.modelBytes,
      modelSha256: resource.modelSha256,
      primitiveCount: resource.primitiveCount,
      vertexCount: resource.vertexCount,
      triangleCount: resource.triangleCount,
      usedTextureCount: resource.usedTextureCount,
      skippedShapes: resource.conversion.skippedShapes,
      matched: true,
    };
  });
  const totals = {
    canonicalSceneCount: resources.canonicalSceneIds.length,
    primitiveCount: resources.canonicalResources.reduce(
      (total, row) => total + row.primitiveCount,
      0,
    ),
    vertexCount: resources.canonicalResources.reduce(
      (total, row) => total + row.vertexCount,
      0,
    ),
    triangleCount: resources.canonicalResources.reduce(
      (total, row) => total + row.triangleCount,
      0,
    ),
    skippedShapeCount: resources.canonicalResources.reduce(
      (total, row) => total + row.conversion.skippedShapes,
      0,
    ),
    referencedSourceTextureCount:
      resources.canonicalTextureTotals.referencedSourceTextures,
    usedTextureCount:
      resources.canonicalTextureTotals.usedTextures,
    runtimeTextureCount:
      resources.canonicalTextureTotals.runtimeTextures,
  };
  requireEqual(
    totals,
    {
      canonicalSceneCount: 9,
      primitiveCount: 12_000,
      vertexCount: 1_048_758,
      triangleCount: 727_206,
      skippedShapeCount: 25_787,
      referencedSourceTextureCount: 180,
      usedTextureCount: 172,
      runtimeTextureCount: 180,
    },
    'canonical-resource-totals-mismatch',
    'totals',
  );
  requireEqual(
    resources.activeRouteTotals,
    {
      routeCount: 11,
      canonicalSceneCount: 9,
      aliasRouteCount: 2,
      primitiveCount: 12_226,
      vertexCount: 1_075_832,
      triangleCount: 751_446,
      usedTextureCount: 184,
      referencedSourceTextureCount: 194,
      runtimeTextureCount: 194,
    },
    'active-route-resource-totals-mismatch',
    'active route totals',
  );
  requireEqual(
    e147.scenes.summary.aggregate,
    {
      blocks: 128_691,
      nodes: 40_307,
      shapes: 37_787,
      skippedShapes: 25_787,
      skippedShapeReasons: {
        'no-base-texture': 25_787,
      },
      renderedPrimitives: 12_000,
      renderedVertices: 1_048_758,
      renderedTriangles: 727_206,
      duplicateReferences: 0,
      allSceneGraphBlocksParsed: true,
      allBlocksAccounted: true,
    },
    'e147-scene-graph-aggregate-mismatch',
    'aggregate',
  );
  return {
    canonicalScenes: rows,
    totals,
    activeRouteTotals: resources.activeRouteTotals,
    e147Aggregate: e147.scenes.summary.aggregate,
    boundary:
      'canonical interior resources are statically reconciled across E144 and E147; runtime rendering remains outside this alignment contract',
  };
}

function validateE144(e144Documents) {
  const coverage = e144Documents.coverageMatrix;
  const evidence = e144Documents.evidence;
  const contract = e144Documents.sourceTransformContract;
  requireEqual(
    {
      evidenceId: evidence.evidenceId,
      issue: evidence.issue,
      round: evidence.round,
      status: evidence.status,
      residuals: evidence.residuals.map((row) => ({
        id: row.id,
        status: row.status,
        area: row.area,
      })),
    },
    {
      evidenceId: 'E144',
      issue: 111,
      round: 111,
      status: 'static-baseline-complete-runtime-open',
      residuals: [
        {
          id: 'E144-R01',
          status: 'open',
          area:
            'interior-tob-placement-and-elevation-runtime-semantics',
        },
        {
          id: 'E144-R02',
          status: 'open',
          area: 'semantic-bridge-projection-blocked',
        },
        {
          id: 'E144-R03',
          status: 'open',
          area: 'rendered-footprint-aabb-screening',
        },
        {
          id: 'E144-R04',
          status: 'open',
          area: 'missing-server-terrain-four-interiors',
        },
        {
          id: 'E144-R05',
          status: 'open',
          area: 'npc-and-patrol-runtime-semantics',
        },
        {
          id: 'E144-R06',
          status: 'open',
          area: 'client-terrain-alignment-absent',
        },
        {
          id: 'E144-R07',
          status: 'open',
          area: 'alias-shadow-indoor-and-loader-history',
        },
        {
          id: 'E144-R08',
          status: 'open',
          area: 'fixed-frame-w023-and-history-boundary',
        },
      ],
    },
    'e144-evidence-residual-mismatch',
    'E144 evidence identity',
  );
  requireEqual(
    coverage.coverage.activeZoneIds,
    [...RF_W041_ACTIVE_ZONE_IDS],
    'e144-active-zone-set-mismatch',
    'active zone ids',
  );
  requireEqual(
    coverage.coverage.mappedBaselineZoneIds,
    [...RF_W041_OUTDOOR_ZONE_IDS],
    'e144-mapped-baseline-set-mismatch',
    'mapped baseline zone ids',
  );
  requireEqual(
    coverage.coverage.activeInteriorIds,
    [...RF_W041_INTERIOR_ZONE_IDS],
    'e144-active-interior-set-mismatch',
    'active interior ids',
  );
  requireEqual(
    coverage.coverage.canonicalSceneIds,
    [...RF_W041_CANONICAL_INTERIOR_SCENE_IDS],
    'e144-canonical-scene-set-mismatch',
    'canonical scene ids',
  );
  requireEqual(
    coverage.coverage.aliasSceneIds,
    RF_W041_ALIAS_MAP,
    'e144-alias-map-mismatch',
    'alias scene ids',
  );
  requireEqual(
    coverage.coverage.serverOnlyShadowIds,
    [...RF_W041_SHADOW_ZONE_IDS],
    'e144-shadow-set-mismatch',
    'shadow ids',
  );
  requireEqual(
    contract.identityAuthorityContract.activeZoneIds,
    [...RF_W041_ACTIVE_ZONE_IDS],
    'e144-identity-active-zone-mismatch',
    'identity authority',
  );
  requireEqual(
    contract.identityAuthorityContract.aliases,
    RF_W041_ALIAS_MAP,
    'e144-identity-alias-mismatch',
    'identity aliases',
  );
  requireEqual(
    contract.identityAuthorityContract.serverOnlyShadowIds,
    [...RF_W041_SHADOW_ZONE_IDS],
    'e144-identity-shadow-mismatch',
    'identity shadow',
  );
  requireEqual(
    contract.terrain.serverTerrainPresentIds,
    ['121', '122', '131', '221', '222', '321', '322'],
    'e144-server-terrain-present-set-mismatch',
    'server terrain present',
  );
  requireEqual(
    contract.terrain.serverTerrainMissingIds,
    [...RF_W041_TERRAIN_MISSING_IDS],
    'e144-server-terrain-missing-set-mismatch',
    'server terrain missing',
  );
  requireEqual(
    contract.terrain.clientTerrainRegisteredIds,
    ['100', '410'],
    'e144-client-terrain-registry-mismatch',
    'client terrain registry',
  );
  requireEqual(
    contract.terrain.activeInteriorsWithClientTerrain,
    [],
    'e144-active-interior-client-terrain-mismatch',
    'active interiors client terrain',
  );
  requireEqual(
    contract.transform.perZone.map((entry) => String(entry.zoneId)),
    [...RF_W041_INTERIOR_ZONE_IDS],
    'e144-transform-zone-set-mismatch',
    'transform rows',
  );
  for (const row of contract.transform.perZone) {
    requireEqual(
      {
        presentationOnly: contract.transform.presentationOnly,
        placementSource: row.placementSource,
        precision: row.precision,
        authoritativeCollision: row.authoritativeCollision,
        scale: row.transform.scale,
        axisSigns: row.transform.axisSigns,
        determinantSign: row.transform.determinantSign,
        yawRadians: row.transform.yawRadians,
      },
      {
        presentationOnly: true,
        placementSource: 'web-replica-presentation-fit',
        precision: 'B-inferred/presentation-only',
        authoritativeCollision: false,
        scale: 0.05,
        axisSigns: [1, 1, -1],
        determinantSign: -1,
        yawRadians: 0,
      },
      'e144-presentation-row-mismatch',
      row.zoneId,
    );
  }
  const expectedAliases = new Map([
    ['122', '222'],
    ['322', '222'],
  ]);
  for (const row of contract.transform.perZone) {
    const expectedAlias = expectedAliases.get(String(row.zoneId));
    requireEqual(
      {
        assetZoneId: String(row.assetZoneId),
        isAlias: row.isAlias,
      },
      {
        assetZoneId: expectedAlias ?? String(row.zoneId),
        isAlias: Boolean(expectedAlias),
      },
      'e144-transform-alias-mismatch',
      row.zoneId,
    );
  }
  const interiorZones = indexByZone(
    coverage.zones,
    'e144-zone',
    'active coverage',
  );
  const transformByZone = indexByZone(
    contract.transform.perZone,
    'e144-transform-resource',
    'transform resource',
  );
  const activeResourceByZone = indexByZone(
    contract.resources.activeRouteResourceRows,
    'e144-active-resource',
    'active resource',
  );
  requireEqual(
    sortedZoneIds(coverage.zones),
    [...RF_W041_ACTIVE_ZONE_IDS].sort(),
    'e144-coverage-row-set-mismatch',
    'coverage rows',
  );
  requireEqual(
    coverage.zones.filter((row) => row.mappedBaselineZone).length,
    6,
    'e144-mapped-baseline-count-mismatch',
    'mapped baseline count',
  );
  for (const zoneId of RF_W041_INTERIOR_ZONE_IDS) {
    const row = interiorZones.get(zoneId);
    const transformRow = transformByZone.get(zoneId);
    const resourceRow = activeResourceByZone.get(zoneId);
    guard(
      Boolean(row?.counts?.resources && resourceRow),
      'e144-coverage-resource-missing',
      zoneId,
    );
    const expectedAssetZoneId =
      RF_W041_ALIAS_MAP[zoneId] ?? zoneId;
    const expectedIsAlias =
      RF_W041_ALIAS_MAP[zoneId] !== undefined;
    requireEqual(
      {
        assetZoneId: String(transformRow.assetZoneId),
        isAlias: transformRow.isAlias,
        coverageAssetZoneId: row.counts.assetZoneId,
        coverageLogicalZoneId: row.counts.logicalZoneId,
        coverageIsAlias: row.counts.isAlias,
        resourceZoneId: String(resourceRow.zoneId),
        resourceAssetZoneId: String(resourceRow.assetZoneId),
        resourceIsAlias: resourceRow.isAlias,
      },
      {
        assetZoneId: expectedAssetZoneId,
        isAlias: expectedIsAlias,
        coverageAssetZoneId: expectedAssetZoneId,
        coverageLogicalZoneId: zoneId,
        coverageIsAlias: expectedIsAlias,
        resourceZoneId: zoneId,
        resourceAssetZoneId: expectedAssetZoneId,
        resourceIsAlias: expectedIsAlias,
      },
      'e144-coverage-resource-identity-mismatch',
      zoneId,
    );
    requireEqual(
      {
        primitives: row.counts.resources.primitives,
        vertices: row.counts.resources.vertices,
        triangles: row.counts.resources.triangles,
        textures: row.counts.resources.textures,
      },
      {
        primitives: resourceRow.primitives,
        vertices: resourceRow.vertices,
        triangles: resourceRow.triangles,
        textures: resourceRow.usedTextures,
      },
      'e144-coverage-resource-mismatch',
      zoneId,
    );
  }
  requireEqual(
    contract.resources.bridgeTokenInventory.tokenMatchCount,
    0,
    'e144-bridge-semantic-token-mismatch',
    'bridge token count',
  );
  requireCanonicalDigest(
    coverage,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e144Coverage,
    'e144-coverage-document-digest-mismatch',
    'E144 coverage matrix',
  );
  requireCanonicalDigest(
    evidence,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e144Evidence,
    'e144-evidence-document-digest-mismatch',
    'E144 evidence',
  );
  requireCanonicalDigest(
    contract,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e144Transform,
    'e144-transform-document-digest-mismatch',
    'E144 source transform contract',
  );
  return {
    coverage,
    contract,
    evidence,
    interiorZones,
  };
}

function validateE147(e147Documents) {
  const recovery = e147Documents.terrainRecoveryMatrix;
  const evidence = e147Documents.evidence;
  const scenes = e147Documents.sceneGraphMatrix;
  const bridge = e147Documents.bridgeMatrix;
  requireEqual(
    {
      evidenceId: evidence.evidenceId,
      issue: evidence.issue,
      round: evidence.round,
      status: evidence.status,
      residuals: evidence.residuals.map((row) => ({
        id: row.id,
        status: row.status,
        area: row.area,
      })),
    },
    {
      evidenceId: 'E147',
      issue: 118,
      round: 118,
      status: 'static-closure-complete-runtime-open',
      residuals: [
        {
          id: 'E147-R01',
          status: 'open',
          area: 'nif-local-to-world-placement-and-render-order',
        },
        {
          id: 'E147-R02',
          status: 'open',
          area: 'semantic-bridge-projection-blocked',
        },
        {
          id: 'E147-R03',
          status: 'open',
          area: 'footprint-arbitration-and-runtime-collision',
        },
        {
          id: 'E147-R06',
          status: 'open',
          area: 'terrain-archive-runtime-parity',
        },
      ],
    },
    'e147-evidence-residual-mismatch',
    'E147 evidence identity',
  );
  requireEqual(
    recovery.recoveryRows.map((row) => String(row.zoneId)),
    [...RF_W041_INTERIOR_ZONE_IDS],
    'e147-recovery-zone-set-mismatch',
    'recovery rows',
  );
  requireEqual(
    recovery.pinnedFrozenRaw.map((row) => String(row.zoneId)),
    ['121', '122', '131', '221', '222', '321', '322'],
    'e147-pinned-raw-set-mismatch',
    'pinned raw',
  );
  requireEqual(
    recovery.pinnedFrozenRaw.map((row) => ({
      zoneId: String(row.zoneId),
      canonicalSceneId: String(row.canonicalSceneId),
      alias: row.alias,
      heightSha256: row.heightSource.sha256,
      heightBytes: row.heightSource.bytes,
      tinfoSha256: row.tinfoSource.sha256,
      tinfoBytes: row.tinfoSource.bytes,
      decodedHeightStats: row.decodedHeightStats,
      forbiddenCells: row.forbiddenCells,
      mappedSampleReferenceSceneId: String(
        row.mappedSampleReferenceSceneId,
      ),
      mappedSampleSummary: row.mappedSampleSummary,
    })),
    [
      {
        zoneId: '121',
        canonicalSceneId: '121',
        alias: false,
        heightSha256:
          'd310124ddae05510c4d2374c272da403b531d6e20cce810967b1805905761da9',
        heightBytes: 821_762,
        tinfoSha256:
          '686b5d1a86bc8b38c248e6194bd58791dddd1e1533c5447ae4ea6c1c32943424',
        tinfoBytes: 409_600,
        decodedHeightStats: {
          cells: 410_881,
          minRaw: 0,
          maxRaw: 10_128,
          minZ: -500,
          maxZ: 6.4,
          zeroCells: 397_664,
          sum: 100_740_530,
          distinctValues: 144,
        },
        forbiddenCells: 397_575,
        mappedSampleReferenceSceneId: '121',
        mappedSampleSummary: {
          count: 9,
          min: -500,
          max: -500,
          distinctValueCount: 1,
          clampSemantics:
            'sampleTerrainHeight clamps mapped coordinates to terrain grid bounds',
        },
      },
      {
        zoneId: '122',
        canonicalSceneId: '222',
        alias: true,
        heightSha256:
          '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b',
        heightBytes: 821_762,
        tinfoSha256:
          '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c',
        tinfoBytes: 409_600,
        decodedHeightStats: {
          cells: 410_881,
          minRaw: 0,
          maxRaw: 3_057,
          minZ: -500,
          maxZ: -347.15,
          zeroCells: 405_387,
          sum: 8_822_723,
          distinctValues: 69,
        },
        forbiddenCells: 404_278,
        mappedSampleReferenceSceneId: '222',
        mappedSampleSummary: {
          count: 9,
          min: -500,
          max: -422.15,
          distinctValueCount: 2,
          clampSemantics:
            'sampleTerrainHeight clamps mapped coordinates to terrain grid bounds',
        },
      },
      {
        zoneId: '131',
        canonicalSceneId: '131',
        alias: false,
        heightSha256:
          'bf135aa0603dc5b2e920bce5bada8ad8a31db8ddd3ba69c11a03e5507d1cccad',
        heightBytes: 821_762,
        tinfoSha256:
          'd0c2ac2405088c1d465aeca42a40e6fd9431de6e81ce4a0cca1b6494bfdb9ae7',
        tinfoBytes: 409_600,
        decodedHeightStats: {
          cells: 410_881,
          minRaw: 0,
          maxRaw: 7_062,
          minZ: -500,
          maxZ: -146.9,
          zeroCells: 392_155,
          sum: 109_683_778,
          distinctValues: 45,
        },
        forbiddenCells: 392_674,
        mappedSampleReferenceSceneId: '131',
        mappedSampleSummary: {
          count: 9,
          min: -500,
          max: -482.76032,
          distinctValueCount: 2,
          clampSemantics:
            'sampleTerrainHeight clamps mapped coordinates to terrain grid bounds',
        },
      },
      {
        zoneId: '221',
        canonicalSceneId: '221',
        alias: false,
        heightSha256:
          'b12b652040ad5d4edffc4efdfb3ba639ca1ee6c0a6f2d8380c11bec58e1a1826',
        heightBytes: 821_762,
        tinfoSha256:
          '76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243',
        tinfoBytes: 409_600,
        decodedHeightStats: {
          cells: 410_881,
          minRaw: 0,
          maxRaw: 8_508,
          minZ: -500,
          maxZ: -74.6,
          zeroCells: 399_240,
          sum: 50_756_332,
          distinctValues: 2_956,
        },
        forbiddenCells: 400_083,
        mappedSampleReferenceSceneId: '221',
        mappedSampleSummary: {
          count: 9,
          min: -500,
          max: -500,
          distinctValueCount: 1,
          clampSemantics:
            'sampleTerrainHeight clamps mapped coordinates to terrain grid bounds',
        },
      },
      {
        zoneId: '222',
        canonicalSceneId: '222',
        alias: false,
        heightSha256:
          '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b',
        heightBytes: 821_762,
        tinfoSha256:
          '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c',
        tinfoBytes: 409_600,
        decodedHeightStats: {
          cells: 410_881,
          minRaw: 0,
          maxRaw: 3_057,
          minZ: -500,
          maxZ: -347.15,
          zeroCells: 405_387,
          sum: 8_822_723,
          distinctValues: 69,
        },
        forbiddenCells: 404_278,
        mappedSampleReferenceSceneId: '222',
        mappedSampleSummary: {
          count: 9,
          min: -500,
          max: -422.15,
          distinctValueCount: 2,
          clampSemantics:
            'sampleTerrainHeight clamps mapped coordinates to terrain grid bounds',
        },
      },
      {
        zoneId: '321',
        canonicalSceneId: '321',
        alias: false,
        heightSha256:
          'b3bf8ee2750517a1d4738b8488c3f19e656b6dc39ac5d74c1d2c6a110349af9a',
        heightBytes: 821_762,
        tinfoSha256:
          '9cbec66c953f7e6d7a08acd7cbdc9cd928b6d1b676054fa350fd21ca1e246093',
        tinfoBytes: 409_600,
        decodedHeightStats: {
          cells: 410_881,
          minRaw: 0,
          maxRaw: 15_552,
          minZ: -500,
          maxZ: 277.6,
          zeroCells: 385_586,
          sum: 175_185_671,
          distinctValues: 613,
        },
        forbiddenCells: 387_806,
        mappedSampleReferenceSceneId: '321',
        mappedSampleSummary: {
          count: 9,
          min: -500,
          max: -482.22339,
          distinctValueCount: 2,
          clampSemantics:
            'sampleTerrainHeight clamps mapped coordinates to terrain grid bounds',
        },
      },
      {
        zoneId: '322',
        canonicalSceneId: '222',
        alias: true,
        heightSha256:
          '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b',
        heightBytes: 821_762,
        tinfoSha256:
          '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c',
        tinfoBytes: 409_600,
        decodedHeightStats: {
          cells: 410_881,
          minRaw: 0,
          maxRaw: 3_057,
          minZ: -500,
          maxZ: -347.15,
          zeroCells: 405_387,
          sum: 8_822_723,
          distinctValues: 69,
        },
        forbiddenCells: 404_278,
        mappedSampleReferenceSceneId: '222',
        mappedSampleSummary: {
          count: 9,
          min: -500,
          max: -422.15,
          distinctValueCount: 2,
          clampSemantics:
            'sampleTerrainHeight clamps mapped coordinates to terrain grid bounds',
        },
      },
    ],
    'e147-pinned-frozen-raw-mismatch',
    'pinned frozen raw',
  );
  requireCanonicalDigest(
    recovery.pinnedFrozenRaw,
    '9b9d9d59ff8455627d3df10527419a28089466ee69f2783d92ab85fd8eae9005',
    'e147-pinned-frozen-raw-digest-mismatch',
    'pinned frozen raw rows',
  );
  requireEqual(
    {
      directory: {
        path: recovery.rawVmdkInventory.directory.path,
        inode: recovery.rawVmdkInventory.directory.inode,
        inodeSize: recovery.rawVmdkInventory.directory.inodeSize,
        bytes: recovery.rawVmdkInventory.directory.bytes,
      },
      descriptorFile:
        recovery.rawVmdkInventory.source.descriptorFile,
      extentCount: recovery.rawVmdkInventory.source.extentCount,
      extentSummary:
        recovery.rawVmdkInventory.source.extentSummary,
      height220: recovery.rawVmdkInventory.height220,
      height320: recovery.rawVmdkInventory.height320,
    },
    {
      directory: {
        path: '/game/newworld/zoned',
        inode: 196609,
        inodeSize: 106496,
        bytes: 106496,
      },
      descriptorFile: {
        name: 'Red Hat Linux.vmdk',
        bytes: 1887,
        sha256:
          '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
      },
      extentCount: 32,
      extentSummary: {
        descriptorSectors: [26214400],
        capacitySectors: [26214400],
        grainSectors: [128],
        gtesPerGrainTable: [512],
        headerSha256: [
          '34a0526b0dda81139f4a67342b7a1dde6f619cdab5319247b06936bec129efb4',
        ],
        headerSha256Uniform: true,
        physicalBytes: 10733617152,
        logicalBytes: 429496729600,
      },
      height220: {
        file: {
          fileName: 'height220.raw',
          zoneId: 220,
          vmdkPath: '/game/newworld/zoned/height220.raw',
          inode: 196758,
          inodeSize: 821762,
          bytes: 821762,
          blockPointerCount: 15,
          sha256:
            '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627',
        },
        decodedStats: {
          cells: 410881,
          minRaw: 0,
          maxRaw: 23671,
          minZ: -500,
          maxZ: 683.55,
          zeroCells: 345345,
          sum: 1007566094,
          distinctValues: 11181,
        },
        tinfoFilePresent: false,
      },
      height320: {
        file: {
          fileName: 'height320.raw',
          zoneId: 320,
          vmdkPath: '/game/newworld/zoned/height320.raw',
          inode: 196767,
          inodeSize: 821762,
          bytes: 821762,
          blockPointerCount: 15,
          sha256:
            '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1',
        },
        decodedStats: {
          cells: 410881,
          minRaw: 14906,
          maxRaw: 14906,
          minZ: 245.3,
          maxZ: 245.3,
          zeroCells: 0,
          sum: 6124592186,
          distinctValues: 1,
        },
        tinfoFilePresent: false,
      },
    },
    'e147-raw-vmdk-inventory-mismatch',
    'raw VMDK inventory',
  );
  requireEqual(
    {
      logicalPath: recovery.rawVmdkInventory.logicalPath,
      sourceKind: recovery.rawVmdkInventory.sourceKind,
      sourceAvailable: recovery.rawVmdkInventory.sourceAvailable,
      directoryEntryCount:
        recovery.rawVmdkInventory.directory.entryCount,
      directoryTerrainEntryCount:
        recovery.rawVmdkInventory.directory.terrainEntryCount,
      directoryNonTerrainEntryCount:
        recovery.rawVmdkInventory.directory.nonTerrainEntryCount,
      allTerrainEntriesRegularFiles:
        recovery.rawVmdkInventory.directory
          .allTerrainEntriesRegularFiles,
      terrainFileCount:
        recovery.rawVmdkInventory.terrainFileCount,
      totalBytes: recovery.rawVmdkInventory.totalBytes,
      nonTerrainFileCount:
        recovery.rawVmdkInventory.nonTerrainFileCount,
      heightCount: recovery.rawVmdkInventory.kinds.height.count,
      heightTotalBytes:
        recovery.rawVmdkInventory.kinds.height.totalBytes,
      heightAggregateSha256:
        recovery.rawVmdkInventory.kinds.height.aggregateSha256,
      heightListedIds:
        recovery.rawVmdkInventory.kinds.height.ids.length,
      heightListedFiles:
        recovery.rawVmdkInventory.kinds.height.files.length,
      tinfoCount: recovery.rawVmdkInventory.kinds.tinfo.count,
      tinfoTotalBytes:
        recovery.rawVmdkInventory.kinds.tinfo.totalBytes,
      tinfoAggregateSha256:
        recovery.rawVmdkInventory.kinds.tinfo.aggregateSha256,
      tinfoListedIds:
        recovery.rawVmdkInventory.kinds.tinfo.ids.length,
      tinfoListedFiles:
        recovery.rawVmdkInventory.kinds.tinfo.files.length,
      activeInteriorMembership:
        recovery.rawVmdkInventory.activeInteriorMembership,
      height220Sha256:
        recovery.rawVmdkInventory.height220.file.sha256,
      height220TinfoFilePresent:
        recovery.rawVmdkInventory.height220.tinfoFilePresent,
      height320Sha256:
        recovery.rawVmdkInventory.height320.file.sha256,
      height320TinfoFilePresent:
        recovery.rawVmdkInventory.height320.tinfoFilePresent,
      pinnedFrozenComparison:
        recovery.rawVmdkInventory.pinnedFrozenComparison.map(
          (row) => ({
            zoneId: String(row.zoneId),
            kind: row.kind,
            bytes: row.bytes,
            sha256: row.sha256,
            byteExact: row.byteExact,
          }),
        ),
    },
    {
      logicalPath: 'Red Hat Linux.vmdk:/game/newworld/zoned',
      sourceKind: 'raw-sparse-vmdk-ext3-memory-extraction',
      sourceAvailable: true,
      directoryEntryCount: 547,
      directoryTerrainEntryCount: 104,
      directoryNonTerrainEntryCount: 443,
      allTerrainEntriesRegularFiles: true,
      terrainFileCount: 104,
      totalBytes: 136_978_794,
      nonTerrainFileCount: 443,
      heightCount: 53,
      heightTotalBytes: 91_922_794,
      heightAggregateSha256:
        'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
      heightListedIds: 53,
      heightListedFiles: 53,
      tinfoCount: 51,
      tinfoTotalBytes: 45_056_000,
      tinfoAggregateSha256:
        '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
      tinfoListedIds: 51,
      tinfoListedFiles: 51,
      activeInteriorMembership: {
        heightPresentIds: [
          '121',
          '122',
          '131',
          '220',
          '221',
          '222',
          '320',
          '321',
          '322',
        ],
        heightMissingIds: ['120', '520'],
        tinfoPresentIds: [
          '121',
          '122',
          '131',
          '221',
          '222',
          '321',
          '322',
        ],
        tinfoMissingIds: ['120', '220', '320', '520'],
      },
      height220Sha256:
        '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627',
      height220TinfoFilePresent: false,
      height320Sha256:
        '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1',
      height320TinfoFilePresent: false,
      pinnedFrozenComparison: [
        {
          zoneId: '121',
          kind: 'height',
          bytes: 821_762,
          sha256:
            'd310124ddae05510c4d2374c272da403b531d6e20cce810967b1805905761da9',
          byteExact: true,
        },
        {
          zoneId: '121',
          kind: 'tinfo',
          bytes: 409_600,
          sha256:
            '686b5d1a86bc8b38c248e6194bd58791dddd1e1533c5447ae4ea6c1c32943424',
          byteExact: true,
        },
        {
          zoneId: '122',
          kind: 'height',
          bytes: 821_762,
          sha256:
            '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b',
          byteExact: true,
        },
        {
          zoneId: '122',
          kind: 'tinfo',
          bytes: 409_600,
          sha256:
            '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c',
          byteExact: true,
        },
        {
          zoneId: '131',
          kind: 'height',
          bytes: 821_762,
          sha256:
            'bf135aa0603dc5b2e920bce5bada8ad8a31db8ddd3ba69c11a03e5507d1cccad',
          byteExact: true,
        },
        {
          zoneId: '131',
          kind: 'tinfo',
          bytes: 409_600,
          sha256:
            'd0c2ac2405088c1d465aeca42a40e6fd9431de6e81ce4a0cca1b6494bfdb9ae7',
          byteExact: true,
        },
        {
          zoneId: '221',
          kind: 'height',
          bytes: 821_762,
          sha256:
            'b12b652040ad5d4edffc4efdfb3ba639ca1ee6c0a6f2d8380c11bec58e1a1826',
          byteExact: true,
        },
        {
          zoneId: '221',
          kind: 'tinfo',
          bytes: 409_600,
          sha256:
            '76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243',
          byteExact: true,
        },
        {
          zoneId: '222',
          kind: 'height',
          bytes: 821_762,
          sha256:
            '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b',
          byteExact: true,
        },
        {
          zoneId: '222',
          kind: 'tinfo',
          bytes: 409_600,
          sha256:
            '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c',
          byteExact: true,
        },
        {
          zoneId: '321',
          kind: 'height',
          bytes: 821_762,
          sha256:
            'b3bf8ee2750517a1d4738b8488c3f19e656b6dc39ac5d74c1d2c6a110349af9a',
          byteExact: true,
        },
        {
          zoneId: '321',
          kind: 'tinfo',
          bytes: 409_600,
          sha256:
            '9cbec66c953f7e6d7a08acd7cbdc9cd928b6d1b676054fa350fd21ca1e246093',
          byteExact: true,
        },
        {
          zoneId: '322',
          kind: 'height',
          bytes: 821_762,
          sha256:
            '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b',
          byteExact: true,
        },
        {
          zoneId: '322',
          kind: 'tinfo',
          bytes: 409_600,
          sha256:
            '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c',
          byteExact: true,
        },
      ],
    },
    'e147-vmdk-identity-mismatch',
    'vmdk inventory',
  );
  requireEqual(
    {
      pinnedRawFileCount: recovery.summary.pinnedRawFileCount,
      vmdkTerrainFileCount: recovery.summary.vmdkTerrainFileCount,
      vmdkHeightCount: recovery.summary.vmdkHeightCount,
      vmdkTinfoCount: recovery.summary.vmdkTinfoCount,
      syntheticTinfoPredictionCount:
        recovery.summary.syntheticTinfoPredictionCount,
      clientPackageCount: recovery.summary.clientPackageCount,
      clientRegionPackageCount:
        recovery.summary.clientRegionPackageCount,
      clientSharedPackageCount:
        recovery.summary.clientSharedPackageCount,
      clientRegistryIds: recovery.summary.clientRegistryIds,
      activeInteriorRecoveryRows:
        recovery.summary.activeInteriorRecoveryRows,
    },
    {
      pinnedRawFileCount: 14,
      vmdkTerrainFileCount: 104,
      vmdkHeightCount: 53,
      vmdkTinfoCount: 51,
      syntheticTinfoPredictionCount: 2,
      clientPackageCount: 42,
      clientRegionPackageCount: 30,
      clientSharedPackageCount: 12,
      clientRegistryIds: ['100', '410'],
      activeInteriorRecoveryRows: 11,
    },
    'e147-terrain-summary-mismatch',
    'terrain summary',
  );
  requireEqual(
    recovery.policy,
    {
      doNotCreateFabricatedTerrainFiles: true,
      syntheticPredictionNotWritten: true,
      tinfo220And320ExistingFile: false,
      mutationAllowed: false,
      frozenTerrainGapWhereAbsentRemainsOpen: true,
      clientTerrainAbsentAll11Interiors: true,
      runtimeClaim: false,
    },
    'e147-terrain-policy-mismatch',
    'terrain policy',
  );
  requireEqual(
    recovery.syntheticTinfoPredictions,
    [
      {
        zoneId: '220',
        predictionType:
          'algorithm-only-synthetic-not-existing-file',
        existingFile: false,
        mutationAllowed: false,
        inputHeight: {
          fileName: 'height220.raw',
          zoneId: 220,
          vmdkPath: '/game/newworld/zoned/height220.raw',
          inode: 196758,
          inodeSize: 821762,
          bytes: 821762,
          blockPointerCount: 15,
          sha256:
            '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627',
        },
        inputHeightStats: {
          cells: 410881,
          minRaw: 0,
          maxRaw: 23671,
          minZ: -500,
          maxZ: 683.55,
          zeroCells: 345345,
          sum: 1007566094,
          distinctValues: 11181,
        },
        outputBytes: 409_600,
        predictedTinfoSha256:
          'cb96638f3dfa47f443e6e922010237a9bd5b6ec3ab9ba6a8f42727fdec062546',
        predictedHistogram: {
          0: 59623,
          128: 349977,
        },
      },
      {
        zoneId: '320',
        predictionType:
          'algorithm-only-synthetic-not-existing-file',
        existingFile: false,
        mutationAllowed: false,
        inputHeight: {
          fileName: 'height320.raw',
          zoneId: 320,
          vmdkPath: '/game/newworld/zoned/height320.raw',
          inode: 196767,
          inodeSize: 821762,
          bytes: 821762,
          blockPointerCount: 15,
          sha256:
            '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1',
        },
        inputHeightStats: {
          cells: 410881,
          minRaw: 14906,
          maxRaw: 14906,
          minZ: 245.3,
          maxZ: 245.3,
          zeroCells: 0,
          sum: 6124592186,
          distinctValues: 1,
        },
        outputBytes: 409_600,
        predictedTinfoSha256:
          'd58201a30b35a60612306667b083ca4dfaf9efa107386fff36188e42c34c3c19',
        predictedHistogram: {
          0: 409600,
        },
      },
    ],
    'e147-synthetic-tinfo-contract-mismatch',
    'synthetic tinfo',
  );
  const recoveryByZone = indexByZone(
    recovery.recoveryRows,
    'e147-recovery',
    'recovery',
  );
  for (const zoneId of RF_W041_INTERIOR_ZONE_IDS) {
    const row = recoveryByZone.get(zoneId);
    const expectPresent = [
      '121',
      '122',
      '131',
      '221',
      '222',
      '321',
      '322',
    ].includes(zoneId);
    const expectRecoverableHeight = expectPresent
      || RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS.includes(zoneId);
    requireEqual(
      row,
      {
        zoneId,
        canonicalSceneId:
          RF_W041_ALIAS_MAP[zoneId] ?? zoneId,
        alias: RF_W041_ALIAS_MAP[zoneId] !== undefined,
        vmdkHeightPresent: expectRecoverableHeight,
        vmdkTinfoPresent: expectPresent,
        pinnedFrozenHeightPresent: expectPresent,
        pinnedFrozenTinfoPresent: expectPresent,
        webTerrainMetadataPresent: expectPresent,
        clientTerrainRegistered: false,
        clientTerrainPackagePresent: false,
        recoveryClass: expectPresent
          ? 'frozen-archived'
          : (
            RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS.includes(zoneId)
              ? 'height-recoverable-tinfo-non-derivable'
              : 'height-and-tinfo-non-derivable'
          ),
        heightRecoverable: expectRecoverableHeight,
        tinfoRecoverable: expectPresent,
        syntheticTinfoPredictionAvailable:
          RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS.includes(zoneId),
        existingTinfoFile: expectPresent,
        mutationAllowed: false,
      },
      'e147-recovery-row-mismatch',
      zoneId,
    );
    requireEqual(
      row.syntheticTinfoPredictionAvailable,
      RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS.includes(zoneId),
      'e147-synthetic-tinfo-row-mismatch',
      zoneId,
    );
  }
  requireEqual(
    recovery.clientTerrainInventory,
    {
      logicalPath:
        'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone',
      totalFiles: 42,
      regionPackageCount: 30,
      sharedPackageCount: 12,
      totalBytes: 563_443_084,
      fingerprintRule:
        'sorted "<name>\\0<bytes>\\n" lines, SHA-256 (directory metadata only)',
      fingerprintSha256:
        '8a01f70f560f5f5879b30ea5494a5641e6571c2be2c6a6e10a3b53fda1c722fc',
      regionPackageIds: [
        '100',
        '101',
        '102',
        '103',
        '104',
        '200',
        '201',
        '202',
        '203',
        '204',
        '300',
        '301',
        '302',
        '303',
        '304',
        '400',
        '401',
        '402',
        '403',
        '404',
        '405',
        '406',
        '407',
        '408',
        '409',
        '410',
        '500',
        '501',
        '502',
        '503',
      ],
      sharedPackageNames: [
        'detail.grs',
        'detailinfo_dds.grs',
        'detailmap_dds.grs',
        'etc.grs',
        'etc_dds.grs',
        'etc_png.grs',
        'info.grs',
        'map_dds.grs',
        'map_png.grs',
        'water.grs',
        'water_dds.grs',
        'water_png.grs',
      ],
      registryIds: ['100', '410'],
      activeInteriorRegisteredIds: [],
      activeInteriorPackageIds: [],
      allActiveInteriorsAbsent: true,
    },
    'e147-client-terrain-inventory-mismatch',
    'client terrain inventory',
  );
  requireEqual(
    scenes.summary.canonicalSceneCount,
    9,
    'e147-canonical-scene-count-mismatch',
    'scene count',
  );
  requireEqual(
    scenes.summary.aggregate,
    {
      blocks: 128_691,
      nodes: 40_307,
      shapes: 37_787,
      skippedShapes: 25_787,
      skippedShapeReasons: {
        'no-base-texture': 25_787,
      },
      renderedPrimitives: 12_000,
      renderedVertices: 1_048_758,
      renderedTriangles: 727_206,
      duplicateReferences: 0,
      allSceneGraphBlocksParsed: true,
      allBlocksAccounted: true,
    },
    'e147-scene-graph-aggregate-mismatch',
    'scene aggregate',
  );
  requireEqual(
    bridge.semanticBridgeProjection,
    {
      value: null,
      confirmedInstanceCount: null,
      status: 'blocked',
      blocker:
        'no-confirmed-bridge-semantic-token-or-authoritative-runtime-source',
      semanticTokenPattern:
        'bridge|titanbridge|viaduct|aqueduct|trestle|桥',
      semanticTokenMatchCount: 0,
      shortTokenPattern: 'brg',
      shortTokenMatchCount: 42,
      shortTokenZoneIds: {
        220: 42,
      },
      candidateCount: 1,
      classification:
        'raw-name-and-topology-candidate-excluded-untextured-collision-branch',
    },
    'e147-bridge-semantic-projection-mismatch',
    'bridge semantics',
  );
  requireCanonicalDigest(
    bridge,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e147Bridge,
    'e147-bridge-document-digest-mismatch',
    'E147 bridge matrix',
  );
  requireCanonicalDigest(
    evidence,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e147Evidence,
    'e147-evidence-document-digest-mismatch',
    'E147 evidence',
  );
  requireCanonicalDigest(
    scenes,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e147Scenes,
    'e147-scenes-document-digest-mismatch',
    'E147 scene graph matrix',
  );
  requireCanonicalDigest(
    recovery,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e147TerrainRecovery,
    'e147-terrain-recovery-document-digest-mismatch',
    'E147 terrain recovery matrix',
  );
  return {
    recovery,
    recoveryByZone,
    evidence,
    scenes,
    bridge,
  };
}

function validateOriginalLoaderDirectCallScan(transform) {
  const spans = transform.binaryEvidence?.functionSpans;
  const expectedSpanMetadata = [
    {
      id: 'piInitializer',
      name: 'FUN_005bbff0',
      start: '0x005bbff0',
      endInclusive: '0x005bc007',
      startVa: 6_012_912,
      endInclusiveVa: 6_012_935,
      sizeBytes: 24,
      instructionCount: 7,
      directCallCount: 0,
    },
    {
      id: 'axisX',
      name: 'FUN_005bae90',
      start: '0x005bae90',
      endInclusive: '0x005baec2',
      startVa: 6_008_464,
      endInclusiveVa: 6_008_514,
      sizeBytes: 51,
      instructionCount: 17,
      directCallCount: 0,
    },
    {
      id: 'axisY',
      name: 'FUN_005baed0',
      start: '0x005baed0',
      endInclusive: '0x005baf04',
      startVa: 6_008_528,
      endInclusiveVa: 6_008_580,
      sizeBytes: 53,
      instructionCount: 18,
      directCallCount: 0,
    },
    {
      id: 'yaw',
      name: 'FUN_005baf10',
      start: '0x005baf10',
      endInclusive: '0x005baf42',
      startVa: 6_008_592,
      endInclusiveVa: 6_008_642,
      sizeBytes: 51,
      instructionCount: 17,
      directCallCount: 0,
    },
    {
      id: 'axisAngle',
      name: 'FUN_005baf50',
      start: '0x005baf50',
      endInclusive: '0x005bb016',
      startVa: 6_008_656,
      endInclusiveVa: 6_008_854,
      sizeBytes: 199,
      instructionCount: 62,
      directCallCount: 0,
    },
    {
      id: 'matrixMultiply',
      name: 'FUN_005bb1f0',
      start: '0x005bb1f0',
      endInclusive: '0x005bb2f5',
      startVa: 6_009_328,
      endInclusiveVa: 6_009_589,
      sizeBytes: 262,
      instructionCount: 94,
      directCallCount: 0,
    },
    {
      id: 'matrixApplyPoint',
      name: 'FUN_005bb380',
      start: '0x005bb380',
      endInclusive: '0x005bb3d0',
      startVa: 6_009_728,
      endInclusiveVa: 6_009_808,
      sizeBytes: 81,
      instructionCount: 30,
      directCallCount: 0,
    },
    {
      id: 'buildTransform',
      name: 'FUN_00582ed0',
      start: '0x00582ed0',
      endInclusive: '0x00582f87',
      startVa: 5_779_152,
      endInclusiveVa: 5_779_335,
      sizeBytes: 184,
      instructionCount: 57,
      directCallCount: 5,
    },
    {
      id: 'loadSceneTransform',
      name: 'FUN_00582f90',
      start: '0x00582f90',
      endInclusive: '0x005831fe',
      startVa: 5_779_344,
      endInclusiveVa: 5_779_966,
      sizeBytes: 623,
      instructionCount: 189,
      directCallCount: 13,
    },
    {
      id: 'type7Loader',
      name: 'FUN_005749f0',
      start: '0x005749f0',
      endInclusive: '0x00574adf',
      startVa: 5_720_560,
      endInclusiveVa: 5_720_799,
      sizeBytes: 240,
      instructionCount: 72,
      directCallCount: 1,
    },
    {
      id: 'xyzWriter',
      name: 'FUN_00638e20',
      start: '0x00638e20',
      endInclusive: '0x00638ea6',
      startVa: 6_524_448,
      endInclusiveVa: 6_524_582,
      sizeBytes: 135,
      instructionCount: 37,
      directCallCount: 0,
    },
    {
      id: 'loaderA',
      name: 'FUN_0057ac10',
      start: '0x0057ac10',
      endInclusive: '0x0057b00f',
      startVa: 5_745_680,
      endInclusiveVa: 5_746_703,
      sizeBytes: 1_024,
      instructionCount: 338,
      directCallCount: 15,
    },
    {
      id: 'loaderB',
      name: 'FUN_0057cfb0',
      start: '0x0057cfb0',
      endInclusive: '0x0057d312',
      startVa: 5_754_800,
      endInclusiveVa: 5_755_666,
      sizeBytes: 867,
      instructionCount: 261,
      directCallCount: 17,
    },
    {
      id: 'worldMatrix',
      name: 'FUN_005b7c90',
      start: '0x005b7c90',
      endInclusive: '0x005b7dde',
      startVa: 5_995_664,
      endInclusiveVa: 5_995_998,
      sizeBytes: 335,
      instructionCount: 106,
      directCallCount: 3,
    },
    {
      id: 'mountA',
      name: 'FUN_0057a0e0',
      start: '0x0057a0e0',
      endInclusive: '0x0057ac03',
      startVa: 5_742_816,
      endInclusiveVa: 5_745_667,
      sizeBytes: 2_852,
      instructionCount: 867,
      directCallCount: 95,
    },
    {
      id: 'mountB',
      name: 'FUN_0057d9e0',
      start: '0x0057d9e0',
      endInclusive: '0x0057dcc2',
      startVa: 5_757_408,
      endInclusiveVa: 5_758_146,
      sizeBytes: 739,
      instructionCount: 227,
      directCallCount: 27,
    },
  ];
  const expectedCallCounts = {
    piInitializer: 0,
    axisX: 0,
    axisY: 0,
    yaw: 0,
    axisAngle: 0,
    matrixMultiply: 0,
    matrixApplyPoint: 0,
    buildTransform: 5,
    loadSceneTransform: 13,
    type7Loader: 1,
    xyzWriter: 0,
    loaderA: 15,
    loaderB: 17,
    worldMatrix: 3,
    mountA: 95,
    mountB: 27,
  };
  guard(
    Array.isArray(spans) && spans.length === 16,
    'e148-direct-call-span-count-mismatch',
    { spanCount: spans?.length ?? null },
  );
  requireEqual(
    spans.map((span) => span.id).sort(),
    Object.keys(expectedCallCounts).sort(),
    'e148-direct-call-span-set-mismatch',
    'span ids',
  );
  requireEqual(
    spans.map((span) => ({
      id: span.id,
      name: span.name,
      start: span.start,
      endInclusive: span.endInclusive,
      startVa: span.startVa,
      endInclusiveVa: span.endInclusiveVa,
      sizeBytes: span.sizeBytes,
      instructionCount: span.instructionCount,
      directCallCount: span.directCallCount,
    })),
    expectedSpanMetadata,
    'e148-direct-call-span-metadata-mismatch',
    'span metadata',
  );
  const directCallScan =
    transform.binaryEvidence?.spanDirectCallScan;
  guard(
    Boolean(directCallScan),
    'e148-span-direct-call-scan-missing',
    'spanDirectCallScan',
  );
  requireEqual(
    {
      method: directCallScan.method,
      claimBoundary: directCallScan.claimBoundary,
      spanCount: directCallScan.spanCount,
      instructionCount: directCallScan.instructionCount,
      decodedByteCount: directCallScan.decodedByteCount,
      directCallCount: directCallScan.directCallCount,
      terrainSamplerTarget: directCallScan.terrainSamplerTarget,
    },
    {
      method:
        'complete linear x86 length decode across all 16 byte-pinned function spans',
      claimBoundary:
        'Covers direct E8 rel32 calls at decoded instruction boundaries inside the 16 spans only; it is not a transitive or indirect call graph.',
      spanCount: 16,
      instructionCount: 2_399,
      decodedByteCount: 7_720,
      directCallCount: 176,
      terrainSamplerTarget: {
        va: '0x00581850',
        directCallCount: 0,
        directCallerVas: [],
      },
    },
    'e148-top-level-span-scan-mismatch',
    'top-level span scan',
  );
  requireEqual(
    directCallScan.spans,
    expectedSpanMetadata.map((span) => ({
      id: span.id,
      name: span.name,
      startVa: span.startVa,
      endInclusive: span.endInclusiveVa,
      sizeBytes: span.sizeBytes,
      instructionCount: span.instructionCount,
      decodedByteCount: span.sizeBytes,
      linearDecodeExactEnd: true,
      directCallCount: span.directCallCount,
    })),
    'e148-top-level-span-scan-rows-mismatch',
    'top-level span rows',
  );
  const terrainSamplerVa = '0x00581850';
  let totalDirectCalls = 0;
  const verifiedSpans = [];
  for (const span of spans) {
    const spanBytes = Buffer.from(span.bytesHex, 'hex');
    requireEqual(
      {
        decodedByteCount: span.decodedByteCount,
        sizeBytes: span.sizeBytes,
        linearDecodeExactEnd: span.linearDecodeExactEnd,
        byteHexValid:
          spanBytes.length === span.sizeBytes
          && spanBytes.toString('hex') === span.bytesHex.toLowerCase(),
        sha256: sha256(spanBytes),
        rangeClosed:
          span.endInclusiveVa - span.startVa + 1 === span.sizeBytes,
      },
      {
        decodedByteCount: span.sizeBytes,
        sizeBytes: span.sizeBytes,
        linearDecodeExactEnd: true,
        byteHexValid: true,
        sha256: span.sha256,
        rangeClosed: true,
      },
      'e148-direct-call-span-byte-mismatch',
      span.id,
    );
    requireEqual(
      span.directCallCount,
      expectedCallCounts[span.id],
      'e148-direct-call-count-mismatch',
      span.id,
    );
    requireEqual(
      span.directCalls.length,
      span.directCallCount,
      'e148-direct-call-list-length-mismatch',
      span.id,
    );
    for (const call of span.directCalls) {
      const callBytes = Buffer.from(call.bytesHex, 'hex');
      const callerVa = Number.parseInt(call.callerVa, 16);
      const offset = callerVa - span.startVa;
      guard(
        callBytes.length === 5
          && callBytes[0] === 0xe8
          && offset >= 0
          && offset + 5 <= spanBytes.length
          && spanBytes.subarray(offset, offset + 5).equals(callBytes),
        'e148-direct-call-byte-slice-mismatch',
        {
          spanId: span.id,
          callerVa: call.callerVa,
        },
      );
      const resolvedTarget = `0x${
        (BigInt(call.callerVa) + 5n + BigInt(callBytes.readInt32LE(1)))
          .toString(16)
          .padStart(8, '0')
      }`;
      requireEqual(
        resolvedTarget,
        call.resolvedTarget,
        'e148-direct-call-target-mismatch',
        `${span.id}:${call.callerVa}`,
      );
    }
    totalDirectCalls += span.directCallCount;
    verifiedSpans.push({
      id: span.id,
      functionName: span.name,
      span: `${span.start}..${span.endInclusive}`,
      directCallCount: span.directCallCount,
      terrainSamplerDirectCallCount: span.directCalls.filter(
        (call) => call.resolvedTarget === terrainSamplerVa,
      ).length,
      targetValues: span.directCalls.map(
        (call) => call.resolvedTarget,
      ),
    });
  }
  requireCanonicalDigest(
    spans,
    '88261412b918f66d64b4566f22992ac5f12f1ee8a3654c4887913d3ece6a5b23',
    'e148-function-spans-digest-mismatch',
    'function spans',
  );
  requireCanonicalDigest(
    directCallScan,
    'b8be1c2ff1237b8d8484b1b246c339309330e9ff683c02fa597a566b8b19bf54',
    'e148-span-direct-call-scan-digest-mismatch',
    'span direct-call scan',
  );
  requireEqual(
    totalDirectCalls,
    176,
    'e148-direct-call-total-mismatch',
    'total direct calls',
  );
  requireEqual(
    verifiedSpans.reduce(
      (total, span) => total + span.terrainSamplerDirectCallCount,
      0,
    ),
    0,
    'e148-terrain-sampler-direct-call-nonzero',
    'terrain sampler calls',
  );
  const ordinary = verifiedSpans.find(
    (span) => span.id === 'loadSceneTransform',
  );
  const type7 = verifiedSpans.find(
    (span) => span.id === 'type7Loader',
  );
  requireEqual(
    {
      ordinaryFunctionName: ordinary.functionName,
      ordinarySpan: ordinary.span,
      ordinaryDirectCallCount: ordinary.directCallCount,
      ordinaryTerrainSamplerCalls:
        ordinary.terrainSamplerDirectCallCount,
      ordinaryType7TargetCalls: ordinary.targetValues.filter(
        (target) => target === '0x005749f0',
      ).length,
      type7FunctionName: type7.functionName,
      type7Span: type7.span,
      type7DirectCallCount: type7.directCallCount,
      type7TerrainSamplerCalls:
        type7.terrainSamplerDirectCallCount,
      type7XyzWriterTargetCalls: type7.targetValues.filter(
        (target) => target === '0x00638e20',
      ).length,
    },
    {
      ordinaryFunctionName: 'FUN_00582f90',
      ordinarySpan: '0x00582f90..0x005831fe',
      ordinaryDirectCallCount: 13,
      ordinaryTerrainSamplerCalls: 0,
      ordinaryType7TargetCalls: 1,
      type7FunctionName: 'FUN_005749f0',
      type7Span: '0x005749f0..0x00574adf',
      type7DirectCallCount: 1,
      type7TerrainSamplerCalls: 0,
      type7XyzWriterTargetCalls: 1,
    },
    'e148-loader-direct-call-summary-mismatch',
    'loader direct calls',
  );
  requireEqual(
    {
      ordinary: transform.transformEvidence.originalLoaderContract
        .ordinaryLoader,
      type7: transform.transformEvidence.originalLoaderContract
        .type7Loader,
    },
    {
      ordinary: {
        functionName: 'FUN_00582f90',
        span: '0x00582f90..0x005831fe',
        staticFact:
          'Writes raw clientWorldX/clientWorldY/elevation/transform-derived fields and builds the client rotation; complete linear decoding of the span yields 13 direct E8 calls, none targeting terrain sampler 0x00581850. Indirect and transitive calls are outside this scan.',
        evidenceGrade: 'A-static-bytes-and-control-flow',
      },
      type7: {
        functionName: 'FUN_005749f0',
        span: '0x005749f0..0x00574adf',
        staticFact:
          'Called directly by the type7 branch in FUN_00582f90 (0x005830bc); its 240-byte span decodes one direct E8 call to FUN_00638e20 and writes raw XYZ/elevation through local offsets. It has no direct call to 0x00581850; indirect and transitive calls are outside this scan.',
        evidenceGrade: 'A-static-bytes-and-control-flow',
      },
    },
    'e148-original-loader-contract-mismatch',
    'original loader contract',
  );
  return {
    spanCount: verifiedSpans.length,
    totalDirectCallCount: totalDirectCalls,
    terrainSamplerVa,
    terrainSamplerDirectCallCount: 0,
    ordinaryLoader: {
      functionName: ordinary.functionName,
      span: ordinary.span,
      directCallCount: ordinary.directCallCount,
      terrainSamplerDirectCallCount:
        ordinary.terrainSamplerDirectCallCount,
      type7TargetCallCount: 1,
    },
    type7Loader: {
      functionName: type7.functionName,
      span: type7.span,
      directCallCount: type7.directCallCount,
      terrainSamplerDirectCallCount:
        type7.terrainSamplerDirectCallCount,
      xyzWriterTargetCallCount: 1,
    },
    decodedAtInstructionBoundaries: true,
    transitiveOrIndirectCallsClaimed: false,
    verifiedSpans,
  };
}

function validateE148(e148Documents) {
  const evidence = e148Documents.evidence;
  const transform = e148Documents.originalTransformContract;
  const bridge = e148Documents.bridgeMatrix;
  requireEqual(
    {
      rows: evidence.mappingSummary.rows,
      uniqueInstanceIds: evidence.mappingSummary.uniqueInstanceIds,
      terrainSamplesAvailable:
        evidence.mappingSummary.terrainSamplesAvailable,
      terrainSamplesUnavailable:
        evidence.mappingSummary.terrainSamplesUnavailable,
      terrainDeltaCount:
        evidence.mappingSummary.terrainDelta.count,
    },
    {
      rows: 12_873,
      uniqueInstanceIds: 12_873,
      terrainSamplesAvailable: 12_873,
      terrainSamplesUnavailable: 0,
      terrainDeltaCount: 11_775,
    },
    'e148-mapping-summary-mismatch',
    'mapping summary',
  );
  requireEqual(
    {
      count: evidence.candidateSummary.count,
      uniqueInstanceIds:
        evidence.candidateSummary.uniqueInstanceIds,
      policyCounts: evidence.candidateSummary.policyCounts,
      bridgeCandidates:
        evidence.candidateSummary.triggerCounts.bridgeCandidate,
      meshAssets: evidence.candidateSummary.meshAssets,
      exactFieldMismatchCount:
        evidence.candidateSummary.comparison.exactFieldMismatchCount,
      toleranceMismatchCount:
        evidence.candidateSummary.comparison.toleranceMismatchCount,
    },
    {
      count: 4_558,
      uniqueInstanceIds: 4_558,
      policyCounts: {
        'source-elevation-authoritative': 883,
        'terrain-anchored-origin': 3_675,
      },
      bridgeCandidates: 52,
      meshAssets: 277,
      exactFieldMismatchCount: 0,
      toleranceMismatchCount: 0,
    },
    'e148-candidate-summary-mismatch',
    'candidate summary',
  );
  requireEqual(
    {
      templateCount: evidence.collisionSummary.templateCount,
      instanceCount: evidence.collisionSummary.instanceCount,
      mappedRowsSkipped:
        evidence.collisionSummary.mappedRowsSkipped,
      missingMappingCount:
        evidence.collisionSummary.missingMappingCount,
      mismatchCount: evidence.collisionSummary.mismatchCount,
    },
    {
      templateCount: 510,
      instanceCount: 12_339,
      mappedRowsSkipped: 534,
      missingMappingCount: 0,
      mismatchCount: 0,
    },
    'e148-collision-summary-mismatch',
    'collision summary',
  );
  requireEqual(
    {
      candidateCount: evidence.bridgeSummary.candidateCount,
      uniqueAssetCount: evidence.bridgeSummary.uniqueAssetCount,
      zoneCounts: evidence.bridgeSummary.zoneCounts,
      classifiedShapeCount:
        evidence.bridgeSummary.aggregate.collision
          .classifiedShapeCount,
      usableShapeCount:
        evidence.bridgeSummary.aggregate.collision.usableShapeCount,
      skippedShapeCount:
        evidence.bridgeSummary.aggregate.collision.skippedShapeCount,
      semanticLabels: evidence.bridgeSummary.semanticLabels,
    },
    {
      candidateCount: 52,
      uniqueAssetCount: 25,
      zoneCounts: {
        199: 17,
        299: 15,
        399: 9,
        499: 8,
        599: 3,
      },
      classifiedShapeCount: 5_426,
      usableShapeCount: 5_115,
      skippedShapeCount: 311,
      semanticLabels: {
        deck: null,
        pier: null,
        approachSlab: null,
        status: 'open-not-inferred-from-name-or-ancestor-tokens',
      },
    },
    'e148-bridge-summary-mismatch',
    'bridge summary',
  );
  requireEqual(
    bridge.summary,
    evidence.bridgeSummary,
    'e148-bridge-evidence-matrix-mismatch',
    'bridge summary parity',
  );
  requireEqual(
    bridge.bridgeContract.semanticLabelContract,
    {
      deck: null,
      pier: null,
      approachSlab: null,
      status: 'open-not-inferred-from-name-or-ancestor-tokens',
      explanation:
        'Bridge identity is recorded only at the asset-class level; no deck, pier or approach-slab subpart label was inferred from names, ancestor tokens or shape bounds.',
    },
    'e148-bridge-label-contract-mismatch',
    'semantic label contract',
  );
  requireEqual(
    {
      classificationRule:
        bridge.bridgeContract.classificationRule,
      classificationEvidenceGrade:
        bridge.bridgeContract.classificationEvidenceGrade,
    },
    {
      classificationRule:
        'classifySceneAsset asset-id regex: bridge|titanbridge|viaduct|aqueduct|trestle token or titanbridge|titan-bottom substring',
      classificationEvidenceGrade: 'B-name-rule-only',
    },
    'e148-bridge-classification-contract-mismatch',
    'bridge classification contract',
  );
  requireEqual(
    evidence.bridgeSummary.collisionUsablePropagateValues,
    { '2|2': 5_115 },
    'e148-usable-propagate-mismatch',
    'usable propagate',
  );
  requireEqual(
    evidence.bridgeSummary.collisionSkippedPropagateValues,
    { '2|4': 311 },
    'e148-skipped-propagate-mismatch',
    'skipped propagate',
  );
  requireEqual(
    evidence.bridgeSummary.collisionAllRawPropagateValues,
    { 2: 5_426 },
    'e148-raw-propagate-mismatch',
    'raw propagate',
  );
  requireEqual(
    bridge.bridgeContract.collisionGateContract.rules.includes(
      'collision bundle remains candidate-diagnostic-only with authoritativeBlockingApplied=false',
    ),
    true,
    'e148-authoritative-collision-boundary-missing',
    'authoritative collision boundary',
  );
  requireEqual(
    transform.conclusions,
    {
      ordinaryLoaderSamplesTerrain: false,
      type7LoaderSamplesTerrain: false,
      clientRotationAndWebglParity: true,
      webTerrainAnchoringIsOriginalBehavior: false,
      productChangesAuthorized: false,
    },
    'e148-conclusion-mismatch',
    'conclusions',
  );
  requireEqual(
    transform.terrainContract.policy,
    {
      staticArchiveAuthority: true,
      clientRuntimeParityProven: false,
      terrainRelocationApproved: false,
      bilinearFormula:
        'z=(bilinear(uint16LE heights, flipped Y)-10000)/20',
    },
    'e148-terrain-policy-mismatch',
    'terrain policy',
  );
  requireEqual(
    transform.terrainContract.zones.map((row) => String(row.zoneId)),
    [...RF_W041_OUTDOOR_ZONE_IDS],
    'e148-terrain-zone-set-mismatch',
    'mapped terrain zones',
  );
  requireEqual(
    transform.terrainContract.zones.map((row) => ({
      zoneId: String(row.zoneId),
      label: row.label,
      width: row.width,
      height: row.height,
      mapWidth: row.mapWidth,
      mapHeight: row.mapHeight,
    })),
    RF_W041_OUTDOOR_ZONE_IDS.map((zoneId) => ({
      zoneId,
      label: null,
      ...RF_W041_OUTDOOR_TERRAIN_GEOMETRY[zoneId],
    })),
    'e148-terrain-geometry-mismatch',
    'mapped terrain geometry',
  );
  requireCanonicalDigest(
    transform.terrainContract.zones,
    '29333a5043676324b408b1a9e74625d4217843ffa97cfe6f54163d437e1e4103',
    'e148-terrain-zones-digest-mismatch',
    'mapped terrain zones',
  );
  requireEqual(
    evidence.residuals.map((row) => ({
      id: row.id,
      status: row.status,
      area: row.area,
    })),
    RF_W041_PRIOR_RESIDUAL_FAMILIES.find(
      (family) => family.family === 'E148',
    ).residuals,
    'e148-residual-evidence-mismatch',
    'residuals',
  );
  const directCallScan =
    validateOriginalLoaderDirectCallScan(transform);
  const rotation = alignRotationFixtures(
    transform.transformEvidence,
  );
  const groundOffset = alignGroundOffsetFixtures(
    transform.transformEvidence,
  );
  requireCanonicalDigest(
    bridge,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e148Bridge,
    'e148-bridge-document-digest-mismatch',
    'E148 bridge matrix',
  );
  requireCanonicalDigest(
    evidence,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e148Evidence,
    'e148-evidence-document-digest-mismatch',
    'E148 evidence',
  );
  requireCanonicalDigest(
    transform,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.e148Transform,
    'e148-transform-document-digest-mismatch',
    'E148 transform contract',
  );
  return {
    evidence,
    transform,
    bridge,
    directCallScan,
    rotation,
    groundOffset,
  };
}

function validateW036(w036Documents) {
  const active = w036Documents.activeZoneMatrix;
  const classification = w036Documents.classificationMatrix;
  const report = w036Documents.report;
  requireEqual(
    active.activeZoneIds,
    [...RF_W041_ACTIVE_ZONE_IDS],
    'w036-active-zone-set-mismatch',
    'active zone ids',
  );
  requireEqual(
    active.auditedOutdoorZoneIds,
    [...RF_W041_OUTDOOR_ZONE_IDS],
    'w036-audited-zone-set-mismatch',
    'audited outdoor ids',
  );
  requireEqual(
    active.explicitlyUnauditedActiveInteriorZoneIds,
    [...RF_W041_INTERIOR_ZONE_IDS],
    'w036-interior-zone-set-mismatch',
    'interior ids',
  );
  requireEqual(
    active.zones.map((row) => String(row.zoneId)),
    [...RF_W041_ACTIVE_ZONE_IDS],
    'w036-active-zone-row-order-mismatch',
    'active rows',
  );
  requireEqual(
    active.summary,
    {
      activeZoneCount: 17,
      auditedMappedZoneCount: 6,
      explicitlyUnauditedActiveInteriorCount: 11,
      unauditedCountsRepresentZero: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
    },
    'w036-active-summary-mismatch',
    'active summary',
  );
  const zoneRows = indexByZone(
    active.zones,
    'w036-zone',
    'active zone',
  );
  for (const zoneId of RF_W041_INTERIOR_ZONE_IDS) {
    const row = zoneRows.get(zoneId);
    requireEqual(
      {
        auditStatus: row.auditStatus,
        mappedBaselineZone: row.mappedBaselineZone,
        counts: row.counts,
        classificationCounts: row.classificationCounts,
        grounding: row.grounding,
        disposition: row.disposition,
      },
      {
        auditStatus: 'explicitly-unaudited-active-interior',
        mappedBaselineZone: false,
        counts: null,
        classificationCounts: null,
        grounding: null,
        disposition:
          '11 个 Active Interior 尚无映射/接地基线；保持显式 null，禁止写成 0。',
      },
      'w036-historical-interior-null-mismatch',
      zoneId,
    );
  }
  const expectedOutdoorDisposition =
    '保留原版候选与当前 Web 策略；运行态修正未批准、未施加。';
  for (const zoneId of RF_W041_OUTDOOR_ZONE_IDS) {
    const row = zoneRows.get(zoneId);
    guard(
      row.auditStatus === 'audited-mapped-outdoor'
        && row.mappedBaselineZone === true
        && row.counts
        && row.grounding
        && row.disposition === expectedOutdoorDisposition,
      'w036-outdoor-audit-row-mismatch',
      { zoneId },
    );
    const classificationZone = classification.zones[zoneId];
    guard(
      Boolean(classificationZone),
      'w036-classification-zone-missing',
      zoneId,
    );
    requireEqual(
      {
        mappedTotal: row.counts.mappedTotal,
        rawTotal: row.counts.rawTotal,
        rawExceptions: row.counts.rawExceptions,
        diagnosticOnlyRecords: row.counts.diagnosticOnlyRecords,
        classificationCounts: row.classificationCounts,
        grounding: row.grounding,
        layerTotals: row.counts.layerTotals,
        rawByCategory: row.counts.rawByCategory,
        rawExceptionByCategory: row.counts.rawExceptionByCategory,
        diagnosticByCategory: row.counts.diagnosticByCategory,
      },
      {
        mappedTotal: classificationZone.mappedTotal,
        rawTotal: classificationZone.rawTotal,
        rawExceptions: classificationZone.rawExceptionTotal,
        diagnosticOnlyRecords:
          classificationZone.diagnosticOnlyTotal,
        classificationCounts: classificationZone.mappedByCategory,
        grounding: classificationZone.grounding,
        layerTotals: classificationZone.layerTotals,
        rawByCategory: classificationZone.rawByCategory,
        rawExceptionByCategory:
          classificationZone.rawExceptionByCategory,
        diagnosticByCategory:
          classificationZone.diagnosticByCategory,
      },
      'w036-active-classification-zone-mismatch',
      zoneId,
    );
    requireEqual(
      row.grounding.checked,
      row.counts.mappedTotal,
      'w036-outdoor-checked-mismatch',
      zoneId,
    );
    requireEqual(
      row.grounding.unresolved,
      0,
      'w036-outdoor-unresolved-mismatch',
      zoneId,
    );
    requireCanonicalDigest(
      {
        auditStatus: row.auditStatus,
        mappedBaselineZone: row.mappedBaselineZone,
        counts: row.counts,
        classificationCounts: row.classificationCounts,
        grounding: row.grounding,
        disposition: row.disposition,
      },
      RF_W041_W036_OUTDOOR_HISTORY_DIGESTS[zoneId],
      'w036-outdoor-history-digest-mismatch',
      zoneId,
    );
  }
  requireEqual(
    classification.capabilityDeclaration,
    {
      applied: [
        'classification-matrix',
        'fail-closed-approval-gate',
        'active-zone-matrix',
        'chromium-runtime-diagnostics',
      ],
      notApplied: [
        'runtime-relocation',
        'asset-height-edit',
        'pivot-rewrite',
        'default-placement-policy-change',
        'collision-change',
        'terrain-movement-change',
        'importer-change',
        'canonical-499-change',
        'npc-portal-water-change',
      ],
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      note:
        'applied 仅指分类矩阵、blocker 门禁、Active17 矩阵与浏览器诊断；不代表任何运行态高度、pivot、碰撞或默认落点策略已修改。',
    },
    'w036-capability-boundary-mismatch',
    'capability',
  );
  requireEqual(
    classification.summary,
    {
      categories: 11,
      rawReconciliation: {
        rawModernRecords: 13_272,
        mappedSceneRecords: 12_873,
        rawExceptions: 23,
        diagnosticOnlyRecords: 376,
        reconciledRawRecords: 13_272,
        unclassifiedRawRecords: 0,
        rawEqualsMappedPlusExceptionsPlusDiagnostics: true,
      },
      runtimeCorrectionApprovedCount: 0,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      layerTotals: {
        environment: {
          raw: 1_483,
          mapped: 1_098,
          rawExceptions: 9,
          diagnosticOnly: 376,
        },
        vegetation: {
          raw: 5_653,
          mapped: 5_649,
          rawExceptions: 4,
          diagnosticOnly: 0,
        },
        scatter: {
          raw: 6_136,
          mapped: 6_126,
          rawExceptions: 10,
          diagnosticOnly: 0,
        },
      },
    },
    'w036-classification-summary-mismatch',
    'classification summary',
  );
  requireEqual(
    classification.categories.map((category) => ({
      id: category.id,
      currentWebPolicy: category.currentWebPolicy,
      approvalDecision: category.approvalDecision,
      renderable: category.renderable,
      diagnosticOnly: category.diagnosticOnly,
      failClosed: category.failClosed,
      runtimeCorrectionApproved:
        category.runtimeCorrectionApproved,
      runtimeCorrectionApplied:
        category.runtimeCorrectionApplied,
      assetRelocationApproved:
        category.assetRelocationApproved,
      assetRelocationApplied:
        category.assetRelocationApplied,
      defaultPlacementPolicyChanged:
        category.defaultPlacementPolicyChanged,
      rawRecords: category.rawRecords,
      mappedRecords: category.mappedRecords,
      rawExceptionRecords:
        category.rawExceptionRecords,
      diagnosticOnlyRecords:
        category.diagnosticOnlyRecords,
      groundingMismatchRecords:
        category.groundingMismatchRecords,
      applied: category.applied,
      notApplied: category.notApplied,
    })),
    RF_W041_W036_CATEGORIES,
    'w036-category-contract-mismatch',
    'classification categories',
  );
  const categorySums = {
    categoryCount: classification.categories.length,
    rawRecords: classification.categories.reduce(
      (total, category) => total + category.rawRecords,
      0,
    ),
    mappedRecords: classification.categories.reduce(
      (total, category) => total + category.mappedRecords,
      0,
    ),
    rawExceptionRecords: classification.categories.reduce(
      (total, category) => total + category.rawExceptionRecords,
      0,
    ),
    diagnosticOnlyRecords: classification.categories.reduce(
      (total, category) => total + category.diagnosticOnlyRecords,
      0,
    ),
    groundingMismatchRecords: classification.categories.reduce(
      (total, category) => (
        total + category.groundingMismatchRecords
      ),
      0,
    ),
    runtimeCorrectionApprovedCount:
      classification.categories.filter(
        (category) => category.runtimeCorrectionApproved,
      ).length,
    runtimeCorrectionAppliedCount:
      classification.categories.filter(
        (category) => category.runtimeCorrectionApplied,
      ).length,
    assetRelocationApplied: classification.categories.reduce(
      (total, category) => (
        total + category.assetRelocationApplied
      ),
      0,
    ),
  };
  requireEqual(
    categorySums,
    {
      categoryCount: 11,
      rawRecords: 13_272,
      mappedRecords: 12_873,
      rawExceptionRecords: 23,
      diagnosticOnlyRecords: 376,
      groundingMismatchRecords: 4_558,
      runtimeCorrectionApprovedCount: 0,
      runtimeCorrectionAppliedCount: 0,
      assetRelocationApplied: 0,
    },
    'w036-category-summary-reconciliation-mismatch',
    'category reconciliation',
  );
  requireEqual(
    classification.baselineInvariants,
    {
      groundedChecked: 12_873,
      environmentChecked: 1_098,
      vegetationChecked: 5_649,
      scatterChecked: 6_126,
      floatingCandidates: 80,
      terrainPenetrationCandidates: 3_986,
      unevenSupportCandidates: 3_235,
      groundingMismatchCandidates: 4_558,
      webTransformDrift: 3_675,
      sourceGeometryDesign: 883,
      bridgeRelated: 52,
      boundsOverlapPairs: 609,
      npcOver10Groups: 1_056,
      patrolOver10Nodes: 4,
      rawExceptions: 23,
    },
    'w036-baseline-invariants-mismatch',
    'baseline invariants',
  );
  requireEqual(
    {
      sourceTypes: classification.typeDispatch.sourceTypes,
      unknownPolicy: {
        id: classification.typeDispatch.unknownPolicy?.id,
        currentWebPolicy:
          classification.typeDispatch.unknownPolicy
            ?.currentWebPolicy,
        approvalDecision:
          classification.typeDispatch.unknownPolicy
            ?.approvalDecision,
        renderable:
          classification.typeDispatch.unknownPolicy?.renderable,
        diagnosticOnly:
          classification.typeDispatch.unknownPolicy
            ?.diagnosticOnly,
        failClosed:
          classification.typeDispatch.unknownPolicy?.failClosed,
        runtimeCorrectionApproved:
          classification.typeDispatch.unknownPolicy
            ?.runtimeCorrectionApproved,
        runtimeCorrectionApplied:
          classification.typeDispatch.unknownPolicy
            ?.runtimeCorrectionApplied,
        assetRelocationApproved:
          classification.typeDispatch.unknownPolicy
            ?.assetRelocationApproved,
        assetRelocationApplied:
          classification.typeDispatch.unknownPolicy
            ?.assetRelocationApplied,
        defaultPlacementPolicyChanged:
          classification.typeDispatch.unknownPolicy
            ?.defaultPlacementPolicyChanged,
      },
    },
    {
      sourceTypes: [0, 1, 2, 3, 4, 6, 7, 10, 100, 101, 102, 103],
      unknownPolicy: {
        id: 'unknown-tob-type',
        currentWebPolicy: 'fail-closed-no-placement-authority',
        approvalDecision: 'fail-closed-unclassified',
        renderable: false,
        diagnosticOnly: true,
        failClosed: true,
        runtimeCorrectionApproved: false,
        runtimeCorrectionApplied: false,
        assetRelocationApproved: false,
        assetRelocationApplied: 0,
        defaultPlacementPolicyChanged: false,
      },
    },
    'w036-type-dispatch-mismatch',
    'type dispatch',
  );
  requireCanonicalDigest(
    classification.baselineInvariants,
    '0cb8547bde7e79a01f00193ee9be7239ca066ff7fde31f0d392ad99e7276ed5e',
    'w036-baseline-invariants-digest-mismatch',
    'baseline invariants',
  );
  requireCanonicalDigest(
    classification.typeDispatch,
    'd6a763f3f75cfddb6dcc086eb9ca39de30120929c9cad0769c82241152867895',
    'w036-type-dispatch-digest-mismatch',
    'type dispatch',
  );
  requireCanonicalDigest(
    classification.zones,
    '652572a72f7dfe36b02d0ab3a665365b4bc093dd00239221f3ca3bfaa04efc7e',
    'w036-classification-zones-digest-mismatch',
    'classification zones',
  );
  requireEqual(
    {
      workItem: report.workItem,
      issue: report.issue,
      status: report.status,
      residualLedger: report.residualLedger.map((row) => ({
        id: row.id,
        status: row.status,
        area: row.area,
        candidateCount: row.candidateCount,
      })),
    },
    {
      workItem: 'RF-W036',
      issue: '#113',
      status:
        'classification-blocked-browser-diagnostics-complete-original-proof-open',
      residualLedger: [
        {
          id: 'RF-W036-R01',
          status: 'open',
          area: 'web-transform-drift-product-policy',
          candidateCount: 3_675,
        },
        {
          id: 'RF-W036-R02',
          status: 'open',
          area: 'source-elevation-building-group-bridge',
          candidateCount: 883,
        },
        {
          id: 'RF-W036-R03',
          status: 'open',
          area: 'type7-fun-005749f0-downstream',
          candidateCount: 1_835,
        },
        {
          id: 'RF-W036-R04',
          status: 'open',
          area: 'type0-type1-type3-type4-final-install',
          candidateCount: 3_675,
        },
        {
          id: 'RF-W036-R05',
          status: 'open',
          area: 'aabb-overlap-and-triangle-contact',
          candidateCount: 609,
        },
        {
          id: 'RF-W036-R06',
          status: 'open',
          area: 'eleven-active-interiors-unaudited',
          candidateCount: 11,
        },
        {
          id: 'RF-W036-R07',
          status:
            'closed-web-diagnostics-original-proof-open',
          area: 'chromium-runtime-diagnostics',
          candidateCount: 0,
        },
        {
          id: 'RF-W036-R08',
          status: 'open',
          area: 'npc-patrol-original-runtime-semantics',
          candidateCount: 1_060,
        },
      ],
    },
    'w036-report-residual-mismatch',
    'RF-W036 report',
  );
  requireCanonicalDigest(
    active.zones,
    '9e840644c5987ab34631d8e23b62dc204777433ee8086d73a1e5cf3ef2afe908',
    'w036-active-zone-rows-digest-mismatch',
    'active zone rows',
  );
  requireCanonicalDigest(
    classification.categories,
    'fdf364b73391565144aea79ceb81816087997c3fdca1ee7e9c99f421d686d27c',
    'w036-category-rows-digest-mismatch',
    'classification category rows',
  );
  requireCanonicalDigest(
    active,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.w036Active,
    'w036-active-document-digest-mismatch',
    'RF-W036 active zone matrix',
  );
  requireCanonicalDigest(
    classification,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.w036Classification,
    'w036-classification-document-digest-mismatch',
    'RF-W036 classification matrix',
  );
  requireCanonicalDigest(
    report,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.w036Report,
    'w036-report-document-digest-mismatch',
    'RF-W036 report',
  );
  return {
    active,
    classification,
    report,
    zoneRows,
  };
}

function validateW038(w038Documents, e148TerrainZones) {
  const matrix = w038Documents.matrix;
  const manifest = w038Documents.manifest;
  const e148ZoneById = new Map(
    e148TerrainZones.map((row) => [String(row.zoneId), row]),
  );
  requireEqual(
    matrix.entries.map((row) => String(row.zoneId)),
    [...RF_W041_ACTIVE_ZONE_IDS],
    'w038-active-zone-set-mismatch',
    'entry rows',
  );
  requireEqual(
    matrix.summary,
    {
      activeZones: 17,
      presentTerrainZones: 13,
      missingTerrainZones: 4,
      outdoorZones: 6,
      interiorZones: 11,
      serverCode2Witnesses: 13,
      clientCode2Witnesses: 13,
      jumpCode2Witnesses: 13,
      missingFailClosedEntries: 4,
      forgedReturnCodesRejected: 5,
      forgedCode2HeightMismatchRejected: 1,
      forgedCode2StateCasesTotal: 33,
      forgedCode2StateRejected: 33,
      outOfBoundsFailClosed: 3,
      invalidInputFailClosed: 1,
      allEntryChecksPassed: true,
      allProbeChecksPassed: true,
      movementConstantsUnchanged: true,
      allPassed: true,
    },
    'w038-summary-mismatch',
    'matrix summary',
  );
  requireEqual(
    manifest.summary,
    {
      activeZones: 17,
      presentTerrainZones: 13,
      missingTerrainZones: 4,
      outdoorZones: 6,
      interiorZones: 11,
      serverCode2Witnesses: 13,
      clientCode2Witnesses: 13,
      jumpCode2Witnesses: 13,
      missingFailClosedEntries: 4,
      forgedReturnCodesRejected: 5,
      forgedCode2StateCasesTotal: 33,
      forgedCode2StateRejected: 33,
      outOfBoundsFailClosed: 3,
      invalidInputFailClosed: 1,
      browserScenarios: 5,
      browserPassed: 5,
      browserFailed: 0,
      screenshots: 5,
      consoleErrors: 0,
      pageErrors: 0,
      requestFailures: 0,
      failedResponses: 0,
      serverErrors: 0,
      exactFiles: 10,
      movementConstantsUnchanged: true,
      allChecksPassed: true,
    },
    'w038-manifest-summary-mismatch',
    'manifest summary',
  );
  requireEqual(
    matrix.movementConstants,
    {
      values: {
        worldUnitsPerSpeedPointPerSecond: 0.1,
        speed100WorldUnitsPerSecond: 10,
        worldJumpInitialSpeedAt100: 25,
        worldJumpGravity: 49,
        jumpPhysicsDefaults: {
          initialSpeed: 25,
          gravity: 49,
          landingCooldownMs: 100,
          terrainFallback: 0,
        },
        historicalW035AppliedToMovement: false,
      },
      checks: {
        speedPointScaleUnchanged: true,
        speedProfileUnchanged: true,
        jumpInitialSpeedUnchanged: true,
        jumpGravityUnchanged: true,
        landingCooldownUnchanged: true,
        historicalW035FlagRetained: true,
      },
      allPassed: true,
    },
    'w038-movement-constants-changed',
    'movement constants',
  );
  requireEqual(
    matrix.authority.applied,
    {
      baseHeightOnly: true,
      returnCode2Only: true,
      otherReturnCodesFailClosed: true,
      terrainUnavailableFailClosed: true,
      invalidInputFailClosed: true,
    },
    'w038-authority-applied-mismatch',
    'authority applied',
  );
  requireEqual(
    matrix.authority.notApplied,
    {
      auxiliarySurfacesFOrW: true,
      threeProbeSweepAndSideSlip: true,
      staticNifProxy0x85: true,
      dynamicBridgeStepWallGoldenTrajectories: true,
      swimmingOrWaterLevel: true,
    },
    'w038-authority-not-applied-mismatch',
    'authority not applied',
  );
  requireEqual(
    {
      schema: matrix.authority.schema,
      source: matrix.authority.source,
      functionAddress: matrix.authority.functionAddress,
      clientUnitsPerWorldUnit:
        matrix.authority.clientUnitsPerWorldUnit,
      radiusClient: matrix.authority.radiusClient,
      mode: matrix.authority.mode,
      defaultDistance: matrix.authority.defaultDistance,
      scope: matrix.authority.scope,
      capabilityReadyFor299:
        matrix.authority.capabilityReadyFor299,
    },
    {
      schema: 'gayax-base-only-code2-terrain-authority-v1',
      source: 'original-client-FUN_004a41f0-base-only-code2',
      functionAddress: '0x004a41f0',
      clientUnitsPerWorldUnit: 20,
      radiusClient: 180,
      mode: 1,
      defaultDistance: 10000,
      scope: 'base-height-only-return-code-2',
      capabilityReadyFor299: true,
    },
    'w038-authority-scalars-mismatch',
    'authority scalars',
  );
  requireEqual(
    matrix.authority.residualLedger,
    [
      {
        id: 'RF-W038-R01',
        area: 'auxiliary-surfaces-f-w',
        status: 'open',
        requirement:
          '第一/第二辅助面 f/w 未接入；base-only code 2 不读取辅助表面。',
      },
      {
        id: 'RF-W038-R02',
        area: 'three-probe-sweep-and-side-slip',
        status: 'open',
        requirement:
          'FUN_004a36e0 三探针水平扫掠、停靠余量与侧滑未接入本切片。',
      },
      {
        id: 'RF-W038-R03',
        area: 'static-nif-proxy-0x85',
        status: 'open',
        requirement:
          '静态 NIF 0x85 分派过滤、传播时序与运行态实例尚未接入。',
      },
      {
        id: 'RF-W038-R04',
        area: 'dynamic-bridge-wall-step-golden',
        status: 'open',
        requirement:
          '动态桥面、墙角、台阶与黄金轨迹未接入；不得用经验几何替代。',
      },
      {
        id: 'RF-W038-R05',
        area: 'swimming-and-water-level',
        status: 'open',
        requirement:
          '返回码 2 不代表水面、涉水或游泳；水位与游泳逻辑保持关闭。',
      },
    ],
    'w038-authority-residual-ledger-mismatch',
    'authority residual ledger',
  );
  requireCanonicalDigest(
    matrix.authority,
    '15b8a5668255a76d6f1ce2eae8d532fbe079ae916305d04efc8374bce46e6d04',
    'w038-authority-digest-mismatch',
    'authority block',
  );
  const entries = indexByZone(
    matrix.entries,
    'w038-entry',
    'entry',
  );
  for (const row of matrix.entries) {
    const zoneId = String(row.zoneId);
    const present = RF_W041_SERVER_TERRAIN_PRESENT_IDS.includes(zoneId);
    requireEqual(
      row.terrainAvailable,
      present,
      'w038-terrain-availability-mismatch',
      zoneId,
    );
    const isInterior = RF_W041_INTERIOR_ZONE_IDS.includes(zoneId);
    const expectedGeometry = isInterior
      ? RF_W041_INTERIOR_TERRAIN_GEOMETRY
      : RF_W041_OUTDOOR_TERRAIN_GEOMETRY[zoneId];
    if (!isInterior) {
      const e148Zone = e148ZoneById.get(zoneId);
      guard(
        Boolean(e148Zone),
        'w038-e148-terrain-zone-missing',
        zoneId,
      );
      requireEqual(
        {
          width: e148Zone.width,
          height: e148Zone.height,
          mapWidth: e148Zone.mapWidth,
          mapHeight: e148Zone.mapHeight,
        },
        expectedGeometry,
        'w038-e148-terrain-geometry-mismatch',
        zoneId,
      );
    }
    requireEqual(
      {
        name: row.name,
        category: row.category,
        witness: row.witness,
        checks: row.checks,
      },
      {
        name: RF_W041_ZONE_NAMES[zoneId],
        category: isInterior ? 'interior' : 'outdoor',
        witness: RF_W041_W038_WITNESSES[zoneId],
        checks: {
          terrainPresenceMatchesContract: true,
          serverMatchesContract: true,
          clientMatchesContract: true,
          jumpMatchesContract: true,
          groundAndHeightMatch: true,
          noAuxiliaryOrCollisionOverreach: true,
          residualLedgerExact: true,
          allPassed: true,
        },
      },
      'w038-entry-metadata-mismatch',
      zoneId,
    );
    requireEqual(
      row.terrain,
      present
        ? {
          id: zoneId,
          source: 'server-zoned',
          ...expectedGeometry,
          tileWorldSize: 7.8125,
        }
        : {
          available: false,
          fabricated: false,
        },
      'w038-terrain-object-mismatch',
      zoneId,
    );
    if (present) {
      for (const channel of ['server', 'client', 'jump']) {
        const witness = row[channel];
        requireEqual(
          {
            returnCode: witness.returnCode,
            usedCode2: witness.usedCode2,
            appliedToMovement: witness.appliedToMovement,
            appliedAuxiliaryOrCollision:
              witness.appliedAuxiliaryOrCollision,
            blocker: witness.blocker ?? null,
          },
          {
            returnCode: 2,
            usedCode2: true,
            appliedToMovement: true,
            appliedAuxiliaryOrCollision: false,
            blocker: null,
          },
          'w038-present-channel-mismatch',
          `${zoneId}:${channel}`,
        );
        const expectedGround = Number(row.witness.expectedGround);
        requireClose(
          witness.ground,
          expectedGround,
          1e-9 * Math.max(1, Math.abs(expectedGround)),
          'w038-present-channel-ground-mismatch',
          `${zoneId}:${channel}`,
        );
      }
      requireClose(
        row.server.appliedBaseHeightWorld,
        row.witness.expectedGround,
        1e-9 * Math.max(
          1,
          Math.abs(Number(row.witness.expectedGround)),
        ),
        'w038-server-applied-height-mismatch',
        zoneId,
      );
      requireClose(
        row.client.appliedBaseHeightWorld,
        row.witness.expectedGround,
        1e-9 * Math.max(
          1,
          Math.abs(Number(row.witness.expectedGround)),
        ),
        'w038-client-applied-height-mismatch',
        zoneId,
      );
    } else {
      requireEqual(
        {
          terrainAvailable: row.server.terrainAvailable,
          returnCode: row.server.returnCode,
          usedCode2: row.server.usedCode2,
          appliedToMovement: row.server.appliedToMovement,
          appliedBaseHeightWorld:
            row.server.appliedBaseHeightWorld,
          fallbackGround: row.server.fallbackGround,
          ground: row.server.ground,
          reason: row.server.reason,
          blocker: row.server.blocker,
        },
        {
          terrainAvailable: false,
          returnCode: null,
          usedCode2: false,
          appliedToMovement: false,
          appliedBaseHeightWorld: null,
          fallbackGround: 0,
          ground: 0,
          reason: 'terrain-unavailable',
          blocker: {
            code: 'terrain-unavailable',
            returnCode: null,
            reason: 'terrain-unavailable',
          },
        },
        'w038-missing-server-failclosed-mismatch',
        zoneId,
      );
      requireEqual(
        {
          terrainAvailable: row.client.terrainAvailable,
          returnCode: row.client.returnCode,
          usedCode2: row.client.usedCode2,
          appliedToMovement: row.client.appliedToMovement,
          appliedAuxiliaryOrCollision:
            row.client.appliedAuxiliaryOrCollision,
          appliedBaseHeightWorld:
            row.client.appliedBaseHeightWorld,
          fallbackGround: row.client.fallbackGround,
          ground: row.client.ground,
          reason: row.client.reason,
          blocker: row.client.blocker,
        },
        {
          terrainAvailable: false,
          returnCode: null,
          usedCode2: false,
          appliedToMovement: false,
          appliedAuxiliaryOrCollision: false,
          appliedBaseHeightWorld: null,
          fallbackGround: 0,
          ground: 0,
          reason: 'terrain-unavailable',
          blocker: {
            code: 'terrain-unavailable',
            returnCode: null,
            reason: 'terrain-unavailable',
          },
        },
        'w038-missing-client-failclosed-mismatch',
        zoneId,
      );
      requireEqual(
        {
          returnCode: row.jump.returnCode,
          usedCode2: row.jump.usedCode2,
          appliedToMovement: row.jump.appliedToMovement,
          appliedAuxiliaryOrCollision:
            row.jump.appliedAuxiliaryOrCollision,
          ground: row.jump.ground,
          reason: row.jump.reason,
          blocker: row.jump.blocker,
        },
        {
          returnCode: null,
          usedCode2: false,
          appliedToMovement: false,
          appliedAuxiliaryOrCollision: false,
          ground: 0,
          reason: 'terrain-unavailable',
          blocker: {
            code: 'terrain-unavailable',
            returnCode: null,
            reason: 'terrain-unavailable',
          },
        },
        'w038-missing-jump-failclosed-mismatch',
        zoneId,
      );
    }
  }
  for (const zoneId of RF_W041_TERRAIN_MISSING_IDS) {
    requireEqual(
      entries.get(zoneId).terrain.fabricated,
      false,
      'w038-missing-terrain-fabricated',
      zoneId,
    );
  }
  const authoritativeZero = matrix.entries.filter((row) => (
    row.terrainAvailable && row.server.appliedBaseHeightWorld === 0
  ));
  requireEqual(
    authoritativeZero.map((row) => String(row.zoneId)),
    [...RF_W041_AUTHORITATIVE_ZERO_ZONE_IDS],
    'w038-authoritative-zero-set-mismatch',
    'authoritative zero',
  );
  requireEqual(
    {
      returnCode: entries.get('410').server.returnCode,
      usedCode2: entries.get('410').server.usedCode2,
      appliedBaseHeightWorld:
        entries.get('410').server.appliedBaseHeightWorld,
      fallbackGround: entries.get('410').server.fallbackGround,
      ground: entries.get('410').server.ground,
      blocker: entries.get('410').server.blocker,
    },
    {
      returnCode: 2,
      usedCode2: true,
      appliedBaseHeightWorld: 0,
      fallbackGround: 0,
      ground: 0,
      blocker: null,
    },
    'w038-410-authoritative-zero-mismatch',
    'Zone 410',
  );
  requireEqual(
    matrix.checks,
    {
      activeZoneOrderExact: true,
      presentZoneOrderExact: true,
      missingZoneOrderExact: true,
      allEntryChecksPassed: true,
      allProbeChecksPassed: true,
      movementConstantsUnchanged: true,
      authorityScopeExact: true,
      authorityNotAppliedExact: true,
      allPassed: true,
    },
    'w038-checks-mismatch',
    'checks',
  );
  requireEqual(
    matrix.probes.forged.returnCode2HeightMismatch,
    {
      usedCode2: false,
      appliedToMovement: false,
      ground: 21,
      blockerCode: 'code2-support-height-mismatch',
      passed: true,
    },
    'w038-forged-height-probe-mismatch',
    'forged height mismatch probe',
  );
  requireEqual(
    matrix.probes.forged.forgedReturnCodes.map((probe) => ({
      returnCode: probe.returnCode,
      usedCode2: probe.usedCode2,
      appliedToMovement: probe.appliedToMovement,
      ground: probe.ground,
      blockerCode: probe.blocker?.code ?? null,
      passed: probe.passed,
    })),
    [
      {
        returnCode: 0,
        usedCode2: false,
        appliedToMovement: false,
        ground: 21,
        blockerCode: 'return-code-not-2',
        passed: true,
      },
      {
        returnCode: 1,
        usedCode2: false,
        appliedToMovement: false,
        ground: 21,
        blockerCode: 'return-code-not-2',
        passed: true,
      },
      {
        returnCode: 3,
        usedCode2: false,
        appliedToMovement: false,
        ground: 21,
        blockerCode: 'return-code-not-2',
        passed: true,
      },
      {
        returnCode: 4,
        usedCode2: false,
        appliedToMovement: false,
        ground: 21,
        blockerCode: 'return-code-not-2',
        passed: true,
      },
      {
        returnCode: 5,
        usedCode2: false,
        appliedToMovement: false,
        ground: 21,
        blockerCode: 'return-code-not-2',
        passed: true,
      },
    ],
    'w038-forged-return-code-probe-mismatch',
    'forged return-code probes',
  );
  requireEqual(
    {
      count:
        matrix.probes.forged.forgedStateConsistency.length,
      allPassed: matrix.probes.forged
        .forgedStateConsistency.every((probe) => (
          probe.passed === true
          && probe.usedCode2 === false
          && probe.appliedToMovement === false
          && probe.appliedAuxiliaryOrCollision === false
          && probe.appliedBaseHeightWorld === null
        )),
      reportedTotal:
        matrix.probes.forged.forgedCode2StateCasesTotal,
      reportedRejected:
        matrix.probes.forged.forgedCode2StateRejected,
    },
    {
      count: 33,
      allPassed: true,
      reportedTotal: 33,
      reportedRejected: 33,
    },
    'w038-forged-state-probe-mismatch',
    'forged state probes',
  );
  requireEqual(
    matrix.probes.outOfBounds,
    {
      x: 20_001,
      y: 3_500,
      mapWidth: 20_000,
      server: {
        usedCode2: false,
        appliedToMovement: false,
        ground: 7,
        blockerCode: 'terrain-sample-unavailable',
        passed: true,
      },
      client: {
        usedCode2: false,
        appliedToMovement: false,
        ground: 7,
        blockerCode: 'base-height-unavailable',
        passed: true,
      },
      jump: {
        usedCode2: false,
        appliedToMovement: false,
        ground: 0,
        blockerCode: 'terrain-sample-unavailable',
        reason: 'terrain-sample-unavailable',
        passed: true,
      },
    },
    'w038-out-of-bounds-probe-mismatch',
    'out-of-bounds probe',
  );
  requireEqual(
    matrix.probes.invalidInput,
    {
      usedCode2: false,
      appliedToMovement: false,
      ground: 33,
      blockerCode: 'support-input-invalid',
      passed: true,
    },
    'w038-invalid-input-probe-mismatch',
    'invalid input probe',
  );
  requireCanonicalDigest(
    matrix.probes,
    '0b7dc405e5c121bf777045ddff4223e72fcb8ebd5173eb6e05c2ef1b9b45ab06',
    'w038-probes-digest-mismatch',
    'probe block',
  );
  requireEqual(
    {
      expectedArtifactCount: manifest.expectedArtifactCount,
      artifactContract: manifest.artifactContract,
      repro: manifest.repro,
    },
    {
      expectedArtifactCount: 10,
      artifactContract: {
        expectedArtifactCount: 10,
        regularFilesOnly: true,
        reportSelfHashIncluded: false,
        selfExcluded: 'manifest.json',
        requiresByteIdenticalDoubleRun: true,
      },
      repro: {
        write:
          'node scripts/qa-rf-w038-base-only-code2-authority.mjs --write',
        verify:
          'node scripts/verify-rf-w038-base-only-code2-authority.mjs --verify',
      },
    },
    'w038-manifest-contract-mismatch',
    'manifest contract',
  );
  requireEqual(
    manifest.files,
    [
      {
        path: 'matrix.json',
        bytes: 101_140,
        lines: 3_321,
        sha256:
          'fa754ea445b52710443f8b35a9377cdfb37fe371d1227bb178e4fcc1e7801c2a',
      },
      {
        path: 'browser-witness.json',
        bytes: 54_781,
        lines: 1_869,
        sha256:
          'ce94792ca9c940468238aa8de5cac7cc4e840d7ab4fcb0eb8008e24e84f13fd8',
      },
      {
        path: 'report.json',
        bytes: 169_714,
        lines: 5_284,
        sha256:
          'f572db3a8e20af7f87afb8861211f7afafc78772c1c7b350e887f56d602a5e6a',
      },
      {
        path: 'report.md',
        bytes: 9_905,
        lines: 94,
        sha256:
          '0ae8ff90fa5a1fa55d5e191b2cddb1c6da7cbfe6a79c5d110bc814394a691f65',
      },
      {
        path: 'zone299-slope-code2.png',
        bytes: 1_566_549,
        lines: null,
        sha256:
          'e70037599bd2642014943e24b412938011ec831bb6120d2e833c14cd024a6abc',
      },
      {
        path: 'zone199-bridge-code2.png',
        bytes: 1_085_898,
        lines: null,
        sha256:
          '27f0935b94585eb0bcd459713420c4e3691464c1fd70aee6cced4148837b6798',
      },
      {
        path: 'zone131-interior-code2.png',
        bytes: 282_760,
        lines: null,
        sha256:
          '35d7ee43f6ef5390529c6d7357e500e699ed4b56719ba770e113a70ef5326bfa',
      },
      {
        path: 'zone410-outdoor-code2.png',
        bytes: 1_183_855,
        lines: null,
        sha256:
          '2b89ed68cbe5ef1d2124ba1522452768e454a46baf964cc61a991795b2e03db5',
      },
      {
        path: 'zone120-missing-failclosed.png',
        bytes: 1_628_213,
        lines: null,
        sha256:
          'fd11bea77ba4814b293363218d95b4d40f2894b3542feb48b20910d27bcefea2',
      },
    ],
    'w038-manifest-files-mismatch',
    'manifest files',
  );
  requireEqual(
    manifest.exactFileSet,
    [
      'matrix.json',
      'browser-witness.json',
      'report.json',
      'report.md',
      'zone299-slope-code2.png',
      'zone199-bridge-code2.png',
      'zone131-interior-code2.png',
      'zone410-outdoor-code2.png',
      'zone120-missing-failclosed.png',
      'manifest.json',
    ],
    'w038-manifest-exact-set-mismatch',
    'manifest exact set',
  );
  requireCanonicalDigest(
    matrix.entries,
    '599fb1d21c3eede8823f25076d18bb8e0ed2d55868f524d76f644f39177fbaee',
    'w038-entry-rows-digest-mismatch',
    'entry rows',
  );
  requireCanonicalDigest(
    manifest,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.w038Manifest,
    'w038-manifest-document-digest-mismatch',
    'RF-W038 manifest',
  );
  requireCanonicalDigest(
    matrix,
    RF_W041_SOURCE_DOCUMENT_DIGESTS.w038Matrix,
    'w038-matrix-document-digest-mismatch',
    'RF-W038 matrix',
  );
  return {
    matrix,
    manifest,
    entries,
  };
}

function buildZoneMatrix({
  e144,
  e147,
  e148,
  w036,
  w038,
}) {
  const e144TerrainByZone = indexByZone(
    e144.contract.terrain.perZone,
    'e144-terrain',
    'terrain rows',
  );
  const e144TransformByZone = indexByZone(
    e144.contract.transform.perZone,
    'e144-transform-row',
    'transform rows',
  );
  const e147SceneByZone = indexByZone(
    e147.scenes.scenes,
    'e147-scene-row',
    'scene rows',
  );
  const e148MappingByZone = e148.evidence.mappingSummary
    .zoneLayerCounts;
  const e148CandidatesByZone = e148.evidence.candidateSummary
    .zoneCounts;
  const e148TerrainZones = new Set(
    e148.transform.terrainContract.zones.map(
      (row) => String(row.zoneId),
    ),
  );

  const presentTerrainIds = [];
  const missingTerrainIds = [];
  const rows = RF_W041_ACTIVE_ZONE_IDS.map((zoneId) => {
    const w036Historical = w036.zoneRows.get(zoneId);
    const w038Entry = w038.entries.get(zoneId);
    const isInterior = RF_W041_INTERIOR_ZONE_IDS.includes(zoneId);
    const canonicalSceneId = RF_W041_ALIAS_MAP[zoneId] ?? zoneId;
    const e144InteriorRow = isInterior
      ? e144.interiorZones.get(zoneId)
      : null;
    const e144TerrainRow = isInterior
      ? e144TerrainByZone.get(zoneId)
      : null;
    const e144TransformRow = isInterior
      ? e144TransformByZone.get(zoneId)
      : null;
    const e147RecoveryRow = isInterior
      ? e147.recoveryByZone.get(zoneId)
      : null;
    const e147Scene = isInterior
      ? e147SceneByZone.get(canonicalSceneId)
      : null;
    const e148TerrainPresent = !isInterior
      && e148TerrainZones.has(zoneId);
    const e144TerrainPresent = isInterior
      ? Boolean(e144TerrainRow.serverTerrainPresent)
      : null;
    const expectedW038TerrainPresent = isInterior
      ? e144TerrainPresent
      : e148TerrainPresent;
    requireEqual(
      w038Entry.terrainAvailable,
      expectedW038TerrainPresent,
      'terrain-cross-evidence-availability-mismatch',
      zoneId,
    );
    if (w038Entry.terrainAvailable) {
      presentTerrainIds.push(zoneId);
    } else {
      missingTerrainIds.push(zoneId);
    }
    if (e147RecoveryRow) {
      requireEqual(
        e147RecoveryRow.webTerrainMetadataPresent,
        e144TerrainPresent,
        'terrain-e144-e147-metadata-mismatch',
        zoneId,
      );
      if (
        RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS.includes(zoneId)
      ) {
        requireEqual(
          {
            heightRecoverable: e147RecoveryRow.heightRecoverable,
            tinfoRecoverable: e147RecoveryRow.tinfoRecoverable,
            existingTinfoFile: e147RecoveryRow.existingTinfoFile,
            mutationAllowed: e147RecoveryRow.mutationAllowed,
            w038TerrainAvailable: w038Entry.terrainAvailable,
          },
          {
            heightRecoverable: true,
            tinfoRecoverable: false,
            existingTinfoFile: false,
            mutationAllowed: false,
            w038TerrainAvailable: false,
          },
          'e147-220-320-promotion-mismatch',
          zoneId,
        );
      }
    }
    if (e144InteriorRow) {
      requireEqual(
        e144InteriorRow.counts.terrain.serverTerrainPresent,
        e144TerrainPresent,
        'e144-interior-terrain-row-mismatch',
        zoneId,
      );
      requireEqual(
        e144InteriorRow.counts.terrain.clientTerrainPresent,
        false,
        'e144-interior-client-terrain-mismatch',
        zoneId,
      );
      requireEqual(
        e144TransformRow.isAlias,
        RF_W041_ALIAS_MAP[zoneId] !== undefined,
        'alias-identity-mismatch',
        zoneId,
      );
    }
    let zeroClassification = 'non-zero-terrain';
    if (!w038Entry.terrainAvailable) {
      zeroClassification = 'missing-terrain-failure-fallback-zero';
      requireEqual(
        {
          fallbackGround: w038Entry.server.fallbackGround,
          ground: w038Entry.server.ground,
          appliedBaseHeightWorld:
            w038Entry.server.appliedBaseHeightWorld,
          returnCode: w038Entry.server.returnCode,
        },
        {
          fallbackGround: 0,
          ground: 0,
          appliedBaseHeightWorld: null,
          returnCode: null,
        },
        'missing-fallback-zero-mismatch',
        zoneId,
      );
    } else if (w038Entry.server.appliedBaseHeightWorld === 0) {
      zeroClassification = 'authoritative-terrain-zero';
    }
    const w036HistoricalPreserved = isInterior
      ? {
        auditStatus: w036Historical.auditStatus,
        mappedBaselineZone:
          w036Historical.mappedBaselineZone,
        counts: w036Historical.counts,
        classificationCounts:
          w036Historical.classificationCounts,
        grounding: w036Historical.grounding,
        disposition: w036Historical.disposition,
      }
      : {
        auditStatus: w036Historical.auditStatus,
        mappedBaselineZone:
          w036Historical.mappedBaselineZone,
        counts: w036Historical.counts,
        classificationCounts:
          w036Historical.classificationCounts,
        grounding: w036Historical.grounding,
        disposition: w036Historical.disposition,
      };
    const sourceArtifacts = [
      'RF-W036 active-zone-matrix.json',
      'RF-W038 matrix.json',
    ];
    if (isInterior) {
      sourceArtifacts.push(
        'E144 active-interior-coverage-matrix.json',
        'E144 source-transform-contract.json',
        'E147 terrain-recovery-matrix.json',
        'E147 scene-graph-transform-matrix.json',
      );
    } else {
      sourceArtifacts.push(
        'E148 evidence.json',
        'E148 original-transform-elevation-contract.json',
      );
    }
    return {
      zoneId,
      name: w038Entry.name,
      category: isInterior ? 'interior' : 'outdoor',
      canonicalSceneId: isInterior ? canonicalSceneId : null,
      isAlias: RF_W041_ALIAS_MAP[zoneId] !== undefined,
      aliasTargetZoneId: RF_W041_ALIAS_MAP[zoneId] ?? null,
      w036Historical: w036HistoricalPreserved,
      e144: isInterior
        ? {
          assetZoneId: String(e144TransformRow.assetZoneId),
          isAlias: e144TransformRow.isAlias,
          primitives: e144InteriorRow.counts.resources.primitives,
          vertices: e144InteriorRow.counts.resources.vertices,
          triangles: e144InteriorRow.counts.resources.triangles,
          usedTextures: e144InteriorRow.counts.resources.textures,
          serverTerrainPresent: e144TerrainPresent,
          clientTerrainPresent: false,
          presentationTransform: {
            placementSource: e144TransformRow.placementSource,
            precision: e144TransformRow.precision,
            scale: e144TransformRow.transform.scale,
            axisSigns: e144TransformRow.transform.axisSigns,
            translation: e144TransformRow.transform.translation,
            boundsOverflow:
              e144TransformRow.boundsOverflow,
          },
          semanticBridgeProjection:
            e144InteriorRow.counts.semanticBridgeProjection.value,
        }
        : null,
      e147: e147RecoveryRow
        ? {
          canonicalSceneId: String(
            e147RecoveryRow.canonicalSceneId,
          ),
          vmdkHeightPresent:
            e147RecoveryRow.vmdkHeightPresent,
          vmdkHeightRecoverable:
            e147RecoveryRow.heightRecoverable,
          vmdkTinfoPresent:
            e147RecoveryRow.vmdkTinfoPresent,
          pinnedFrozenHeightPresent:
            e147RecoveryRow.pinnedFrozenHeightPresent,
          pinnedFrozenTinfoPresent:
            e147RecoveryRow.pinnedFrozenTinfoPresent,
          webTerrainMetadataPresent:
            e147RecoveryRow.webTerrainMetadataPresent,
          syntheticTinfoPredictionAvailable:
            e147RecoveryRow.syntheticTinfoPredictionAvailable,
          existingTinfoFile:
            e147RecoveryRow.existingTinfoFile,
          mutationAllowed:
            e147RecoveryRow.mutationAllowed,
          presentationScale:
            e147Scene.presentation.scale,
          presentationAxisSigns:
            e147Scene.presentation.axisSigns,
          canonicalAssetZoneId: String(e147Scene.zoneId),
          boundary: e147RecoveryRow.recoveryClass,
        }
        : null,
      e148: isInterior
        ? null
        : {
          mappedRows: e148MappingByZone[zoneId].total,
          mismatchCandidates:
            e148CandidatesByZone[zoneId],
          terrainPresent: e148TerrainPresent,
          mappedLayerCounts: {
            environment:
              e148MappingByZone[zoneId].environment,
            vegetation:
              e148MappingByZone[zoneId].vegetation,
            scatter: e148MappingByZone[zoneId].scatter,
          },
        },
      terrain: {
        available: w038Entry.terrainAvailable,
        source: w038Entry.terrainAvailable
          ? w038Entry.terrain.source
          : null,
        e144ServerTerrainPresent: e144TerrainPresent,
        e148TerrainPresent: isInterior
          ? null
          : e148TerrainPresent,
        e147HeightRecoverable: e147RecoveryRow
          ? e147RecoveryRow.heightRecoverable
          : null,
        clientTerrainRegistryPresent:
          ['100', '410'].includes(zoneId),
        e144ClientTerrainPresent: isInterior ? false : null,
        e147ActiveInteriorPackagePresent: isInterior
          ? false
          : null,
        clientCode2WitnessDoesNotImplyClientTerrainPackage:
          isInterior ? true : null,
        zeroClassification,
      },
      w038: {
        terrainAvailable: w038Entry.terrainAvailable,
        witness: w038Entry.witness,
        server: {
          terrainAvailable: w038Entry.server.terrainAvailable,
          returnCode: w038Entry.server.returnCode,
          usedCode2: w038Entry.server.usedCode2,
          appliedToMovement:
            w038Entry.server.appliedToMovement,
          appliedAuxiliaryOrCollision:
            w038Entry.server.appliedAuxiliaryOrCollision,
          appliedBaseHeightWorld:
            w038Entry.server.appliedBaseHeightWorld,
          fallbackGround: w038Entry.server.fallbackGround,
          ground: w038Entry.server.ground,
          reason: w038Entry.server.reason,
          blocker: w038Entry.server.blocker,
        },
        client: {
          terrainAvailable: w038Entry.client.terrainAvailable,
          returnCode: w038Entry.client.returnCode,
          usedCode2: w038Entry.client.usedCode2,
          appliedToMovement:
            w038Entry.client.appliedToMovement,
          appliedAuxiliaryOrCollision:
            w038Entry.client.appliedAuxiliaryOrCollision,
          appliedBaseHeightWorld:
            w038Entry.client.appliedBaseHeightWorld,
          fallbackGround: w038Entry.client.fallbackGround,
          ground: w038Entry.client.ground,
          reason: w038Entry.client.reason,
          blocker: w038Entry.client.blocker,
        },
        jump: {
          returnCode: w038Entry.jump.returnCode,
          usedCode2: w038Entry.jump.usedCode2,
          appliedToMovement:
            w038Entry.jump.appliedToMovement,
          appliedAuxiliaryOrCollision:
            w038Entry.jump.appliedAuxiliaryOrCollision,
          ground: w038Entry.jump.ground,
          reason: w038Entry.jump.reason,
          blocker: w038Entry.jump.blocker,
        },
      },
      alignment: {
        w036HistoricalNullPreserved:
          isInterior
            ? w036Historical.counts === null
              && w036Historical.grounding === null
              && w036Historical.mappedBaselineZone === false
            : true,
        e144E147TerrainMetadataMatched:
          isInterior
            ? e147RecoveryRow.webTerrainMetadataPresent
              === e144TerrainPresent
            : true,
        e147RecoverableHeightNotPromoted:
          isInterior
            ? e147RecoveryRow.heightRecoverable
              && !e147RecoveryRow.tinfoRecoverable
              && !e147RecoveryRow.webTerrainMetadataPresent
              && !w038Entry.terrainAvailable
            : true,
        w038AvailabilityMatched:
          w038Entry.terrainAvailable
            === expectedW038TerrainPresent,
        sourceArtifacts,
      },
    };
  });
  requireEqual(
    presentTerrainIds,
    [...RF_W041_SERVER_TERRAIN_PRESENT_IDS],
    'cross-evidence-present-terrain-set-mismatch',
    'present terrain set',
  );
  requireEqual(
    missingTerrainIds,
    [...RF_W041_TERRAIN_MISSING_IDS],
    'cross-evidence-missing-terrain-set-mismatch',
    'missing terrain set',
  );
  return {
    rows,
    presentTerrainIds,
    missingTerrainIds,
  };
}

function alignW036AndE148({ w036, e148 }) {
  const mapping = e148.evidence.mappingSummary.zoneLayerCounts;
  const candidates = e148.evidence.candidateSummary.zoneCounts;
  const expectedRawTotals = {
    199: 4_623,
    299: 3_875,
    399: 1_701,
    410: 30,
    499: 2_519,
    599: 524,
  };
  for (const zoneId of RF_W041_OUTDOOR_ZONE_IDS) {
    const row = w036.zoneRows.get(zoneId);
    requireEqual(
      {
        rawTotal: row.counts.rawTotal,
        mappedTotal: row.counts.mappedTotal,
        groundingMismatch: row.grounding.groundingMismatch,
        checked: row.grounding.checked,
        layerMapped: {
          environment: row.counts.layerTotals.environment.mapped,
          vegetation: row.counts.layerTotals.vegetation.mapped,
          scatter: row.counts.layerTotals.scatter.mapped,
        },
      },
      {
        rawTotal: expectedRawTotals[zoneId],
        mappedTotal: mapping[zoneId].total,
        groundingMismatch: candidates[zoneId],
        checked: mapping[zoneId].total,
        layerMapped: {
          environment: mapping[zoneId].environment,
          vegetation: mapping[zoneId].vegetation,
          scatter: mapping[zoneId].scatter,
        },
      },
      'w036-e148-outdoor-mapping-mismatch',
      zoneId,
    );
  }
  requireEqual(
    RF_W041_OUTDOOR_ZONE_IDS.reduce(
      (total, zoneId) => total + mapping[zoneId].total,
      0,
    ),
    12_873,
    'w036-e148-mapped-total-mismatch',
    'mapped total',
  );
  requireEqual(
    RF_W041_OUTDOOR_ZONE_IDS.reduce(
      (total, zoneId) => total + candidates[zoneId],
      0,
    ),
    4_558,
    'w036-e148-candidate-total-mismatch',
    'candidate total',
  );
  const w036InteriorNullIds = RF_W041_INTERIOR_ZONE_IDS.filter(
    (zoneId) => w036.zoneRows.get(zoneId).counts === null,
  );
  requireEqual(
    w036InteriorNullIds,
    [...RF_W041_INTERIOR_ZONE_IDS],
    'w036-historical-null-set-mismatch',
    'historical null ids',
  );
  return {
    mappedRowCount: 12_873,
    mismatchCandidateCount: 4_558,
    w036HistoricalNullOriginalIds: w036InteriorNullIds,
    historicalNullsPreservedWithoutMutation: true,
    e144E147OverlayDoesNotOverwriteW036: true,
    perOutdoorZone: RF_W041_OUTDOOR_ZONE_IDS.map((zoneId) => ({
      zoneId,
      w036MappedTotal: w036.zoneRows.get(zoneId).counts.mappedTotal,
      e148MappedTotal: mapping[zoneId].total,
      w036GroundingMismatch:
        w036.zoneRows.get(zoneId).grounding.groundingMismatch,
      e148MismatchCandidates: candidates[zoneId],
      matched: true,
    })),
  };
}

function alignBridgeEvidence({ e144, e147, e148, w036 }) {
  const bridgeCategories = w036.classification.categories.filter(
    (entry) => entry.id === 'bridge',
  );
  requireEqual(
    bridgeCategories.map((entry) => entry.id),
    ['bridge'],
    'w036-bridge-category-set-mismatch',
    'bridge categories',
  );
  const [bridgeCategory] = bridgeCategories;
  requireEqual(
    {
      rawRecords: bridgeCategory.rawRecords,
      mappedRecords: bridgeCategory.mappedRecords,
      groundingMismatchRecords:
        bridgeCategory.groundingMismatchRecords,
      runtimeCorrectionApproved:
        bridgeCategory.runtimeCorrectionApproved,
      runtimeCorrectionApplied:
        bridgeCategory.runtimeCorrectionApplied,
      assetRelocationApplied:
        bridgeCategory.assetRelocationApplied,
      defaultPlacementPolicyChanged:
        bridgeCategory.defaultPlacementPolicyChanged,
    },
    {
      rawRecords: 52,
      mappedRecords: 52,
      groundingMismatchRecords: 52,
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
    },
    'w036-bridge-category-mismatch',
    'bridge category',
  );
  const e148Bridge = e148.evidence.bridgeSummary;
  const e147Bridge = e147.bridge.semanticBridgeProjection;
  const interiorSemanticValues = e144.contract.transform.perZone.map(
    (row) => e144.interiorZones.get(String(row.zoneId))
      .counts.semanticBridgeProjection.value,
  );
  guard(
    interiorSemanticValues.every((value) => value === null),
    'e144-semantic-bridge-projection-not-null',
    interiorSemanticValues,
  );
  guard(
    e144.contract.resources.bridgeTokenInventory.tokenMatchCount === 0,
    'e144-bridge-token-inventory-nonzero',
    e144.contract.resources.bridgeTokenInventory,
  );
  return {
    candidateCount: e148Bridge.candidateCount,
    uniqueAssetCount: e148Bridge.uniqueAssetCount,
    candidateZoneCounts: e148Bridge.zoneCounts,
    classificationRule:
      e148.bridge.bridgeContract.classificationRule,
    classificationEvidenceGrade:
      e148.bridge.bridgeContract.classificationEvidenceGrade,
    semanticLabels: e148Bridge.semanticLabels,
    semanticBridgeCount: null,
    candidateCountPromotedToSemanticCount: false,
    e147Projection: {
      value: e147Bridge.value,
      confirmedInstanceCount:
        e147Bridge.confirmedInstanceCount,
      status: e147Bridge.status,
      shortTokenMatchCount:
        e147Bridge.shortTokenMatchCount,
      shortTokenZoneIds: e147Bridge.shortTokenZoneIds,
      classification: e147Bridge.classification,
      promotionBlocked: true,
    },
    e144Projection: {
      interiorRouteSemanticValues:
        interiorSemanticValues,
      canonicalModelBridgeTokenMatchCount:
        e144.contract.resources.bridgeTokenInventory
          .tokenMatchCount,
      bridgeAssetCandidateCount: e148Bridge.candidateCount,
    },
    collisionCandidateScope: {
      instances: e148.evidence.collisionSummary.instanceCount,
      templates: e148.evidence.collisionSummary.templateCount,
      classifiedShapes:
        e148Bridge.aggregate.collision.classifiedShapeCount,
      usableShapes:
        e148Bridge.aggregate.collision.usableShapeCount,
      skippedShapes:
        e148Bridge.aggregate.collision.skippedShapeCount,
      usablePropagateValues:
        e148Bridge.collisionUsablePropagateValues,
      skippedPropagateValues:
        e148Bridge.collisionSkippedPropagateValues,
      allRawPropagateValues:
        e148Bridge.collisionAllRawPropagateValues,
      authoritativeBlockingApplied: false,
    },
    w036BridgeCategory: {
      id: bridgeCategory.id,
      rawRecords: bridgeCategory.rawRecords,
      mappedRecords: bridgeCategory.mappedRecords,
      groundingMismatchRecords:
        bridgeCategory.groundingMismatchRecords,
      runtimeCorrectionApproved:
        bridgeCategory.runtimeCorrectionApproved,
      runtimeCorrectionApplied:
        bridgeCategory.runtimeCorrectionApplied,
      assetRelocationApplied:
        bridgeCategory.assetRelocationApplied,
      defaultPlacementPolicyChanged:
        bridgeCategory.defaultPlacementPolicyChanged,
      recordCountsAreCandidateScope: true,
    },
    promotionBlocked: true,
  };
}

function alignWorkspaceSources(workspaceSources) {
  const worldRenderer = workspaceSources.find(
    (entry) => entry.key === 'worldRenderer',
  );
  guard(
    Boolean(worldRenderer),
    'workspace-world-renderer-source-missing',
    'worldRenderer',
  );
  const anchors = new Map(
    worldRenderer.anchors.map(
      (entry) => [entry.anchor, entry.occurrences],
    ),
  );
  requireEqual(
    anchors.get('const quarterTurn = (flags & 0xff) % 4;') >= 1,
    true,
    'world-renderer-quarter-turn-anchor-mismatch',
    'quarter-turn anchor',
  );
  requireEqual(
    anchors.get('if (!layout.available) {') >= 1,
    true,
    'world-renderer-missing-terrain-anchor-mismatch',
    'missing terrain anchor',
  );
  return {
    sources: workspaceSources,
    sourceCount: workspaceSources.length,
    evidenceTimeObservations: [
      RF_W041_GAME_APP_EVIDENCE_TIME_SNAPSHOT,
    ],
    evidenceTimeObservationCount: 1,
    allPinnedAndAnchored: true,
    shippedFormulaBoundary: {
      rotation:
        'environmentWebglRotation() uses (flags & 0xff) % 4, matching E148 fixture equivalence',
      missingTerrainFallback:
        'sampleTerrainHeight() returns 0 when layout is present and unavailable; callers must preserve terrainAvailable and blocker provenance',
      groundingPolicy:
        'environment-layout and scene-grounding-attribution-qa hashes remain pinned to the static E144/E147/E148 baseline',
    },
  };
}

export function validateRfW041SourceDocuments(documents) {
  const e144 = validateE144(documents.e144);
  const e147 = validateE147(documents.e147);
  const e148 = validateE148(documents.e148);
  const w036 = validateW036(documents.w036);
  const w038 = validateW038(
    documents.w038,
    e148.transform.terrainContract.zones,
  );

  requireEqual(
    sortedZoneIds(w036.active.zones),
    [...RF_W041_ACTIVE_ZONE_IDS].sort(),
    'active17-cross-source-mismatch',
    'W036 active rows',
  );
  requireEqual(
    Object.keys(e148.evidence.mappingSummary.zoneLayerCounts).sort(),
    [...RF_W041_OUTDOOR_ZONE_IDS].sort(),
    'mapped-outdoor-zone-set-mismatch',
    'E148 mapped zones',
  );
  requireEqual(
    e147.scenes.scenes.map((row) => String(row.zoneId)),
    [...RF_W041_CANONICAL_INTERIOR_SCENE_IDS],
    'canonical-scene-cross-source-mismatch',
    'E147 canonical scenes',
  );
  requireEqual(
    e144.contract.identityAuthorityContract.activeInteriorIds.includes(
      '420',
    ),
    false,
    'shadow-420-entered-active-interiors',
    '420 shadow exclusion',
  );
  return {
    e144,
    e147,
    e148,
    w036,
    w038,
  };
}

function buildResidualRegister({
  e144,
  e147,
  e148,
  w036,
  w038,
}) {
  return {
    schema: RF_W041_RESIDUAL_REGISTER_SCHEMA,
    schemaVersion: 1,
    generatedAt: RF_W041_GENERATED_AT,
    date: RF_W041_DATE,
    workItem: RF_W041_WORK_ITEM,
    issue: RF_W041_ISSUE,
    round: RF_W041_ROUND,
    status: 'all-alignment-residuals-open',
    residuals: RF_W041_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      status: 'open',
    })),
    summary: {
      residualCount: RF_W041_RESIDUAL_SPECS.length,
      openCount: RF_W041_RESIDUAL_SPECS.length,
      closedCount: 0,
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      authoritativeCollisionApplied: false,
      bridgeSemanticLabelsInferred: false,
    },
    priorResidualFamilies: [
      {
        family: 'E144',
        artifact:
          'gayax-web/output/reverse-e144-active-interior-grounding-baseline/evidence.json',
        residuals: e144.evidence.residuals.map((entry) => ({
          id: entry.id,
          status: entry.status,
          area: entry.area,
        })),
      },
      {
        family: 'E147',
        artifact:
          'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/evidence.json',
        residuals: e147.evidence.residuals.map((entry) => ({
          id: entry.id,
          status: entry.status,
          area: entry.area,
        })),
      },
      {
        family: 'E148',
        artifact:
          'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/evidence.json',
        residuals: [...e148.evidence.residuals].map((entry) => ({
          id: entry.id,
          status: entry.status,
          area: entry.area,
        })),
      },
      {
        family: 'RF-W036',
        artifact:
          'gayax-web/output/rf-w036-scene-grounding-alignment/report.json',
        residuals: w036.report.residualLedger.map((entry) => ({
          id: entry.id,
          status: entry.status,
          area: entry.area,
        })),
      },
      {
        family: 'RF-W038',
        artifact:
          'gayax-web/output/rf-w038-base-only-code2-authority/matrix.json',
        residuals: w038.matrix.authority.residualLedger.map(
          (entry) => ({
            id: entry.id,
            status: entry.status,
            area: entry.area,
          }),
        ),
      },
    ],
    forbiddenPromotions: [
      {
        claim:
          'E147 heightRecoverable=true for 220/320 implies W038 terrainAvailable=true',
        allowed: false,
        reason:
          'tinfo is missing, synthetic tinfo is not written, and Web terrain metadata remains absent.',
      },
      {
        claim:
          'W038 ground=0 for 120/220/320/520 equals authoritative Zone 410 ground=0',
        allowed: false,
        reason:
          'missing zones fail closed with terrainAvailable=false, returnCode=null, usedCode2=false, appliedBaseHeightWorld=null; Zone 410 returns code 2 with authoritative applied height 0.',
      },
      {
        claim:
          'E148 52 name-rule bridge candidates are 52 semantic bridges',
        allowed: false,
        reason:
          'deck/pier/approachSlab remain null and E148 classifies them as B-name-rule-only candidates.',
      },
      {
        claim:
          'E144/E147 presentation-fit matrices authorize product relocation or grounding correction',
        allowed: false,
        reason:
          'presentationOnly=true, authoritativeCollision=false, runtimeCorrectionApproved=false, runtimeCorrectionApplied=false, assetRelocationApplied=0.',
      },
      {
        claim:
          'Zone 420 is an additional active playable zone',
        allowed: false,
        reason:
          'E144 keeps 420 as server-only shadow; W036 and W038 Active17 exclude it.',
      },
    ],
    provenance: {
      e144ResidualCount: e144.evidence.residuals.length,
      e147ResidualCount: e147.evidence.residuals.length,
      e148ResidualCount: e148.evidence.residuals.length,
      w036HistoricalNullRows: w036.active.zones.filter(
        (row) => row.counts === null,
      ).length,
      w038OpenResidualCount:
        w038.matrix.authority.residualLedger.length,
      priorArtifactsUnmodified: true,
    },
  };
}

export function assertRfW041ResidualRegisterInvariants(
  register,
) {
  guard(
    Boolean(register) && typeof register === 'object',
    'residual-register-invalid',
    'residual register must be an object',
  );
  requireEqual(
    {
      schema: register.schema,
      schemaVersion: register.schemaVersion,
      generatedAt: register.generatedAt,
      date: register.date,
      workItem: register.workItem,
      issue: register.issue,
      round: register.round,
      status: register.status,
    },
    {
      schema: RF_W041_RESIDUAL_REGISTER_SCHEMA,
      schemaVersion: 1,
      generatedAt: RF_W041_GENERATED_AT,
      date: RF_W041_DATE,
      workItem: RF_W041_WORK_ITEM,
      issue: RF_W041_ISSUE,
      round: RF_W041_ROUND,
      status: 'all-alignment-residuals-open',
    },
    'residual-register-header-mismatch',
    'header',
  );
  requireEqual(
    register.residuals,
    RF_W041_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      status: 'open',
    })),
    'residual-register-ledger-mismatch',
    'residuals',
  );
  requireEqual(
    register.summary,
    {
      residualCount: RF_W041_RESIDUAL_SPECS.length,
      openCount: RF_W041_RESIDUAL_SPECS.length,
      closedCount: 0,
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApplied: 0,
      authoritativeCollisionApplied: false,
      bridgeSemanticLabelsInferred: false,
    },
    'residual-register-summary-mismatch',
    'summary',
  );
  requireEqual(
    register.priorResidualFamilies,
    RF_W041_PRIOR_RESIDUAL_FAMILIES,
    'residual-register-prior-family-mismatch',
    'prior residual families',
  );
  requireEqual(
    register.priorResidualFamilies.every((family) => (
      family.residuals.every((entry) => (
        entry.status === 'open'
        || (
          entry.id === 'RF-W036-R07'
          && entry.status
            === 'closed-web-diagnostics-original-proof-open'
        )
      ))
    )),
    true,
    'residual-register-prior-status-mismatch',
    'prior residual statuses',
  );
  requireEqual(
    {
      forbiddenPromotionCount:
        register.forbiddenPromotions.length,
      allForbidden:
        register.forbiddenPromotions.every(
          (entry) => entry.allowed === false,
        ),
      provenance: register.provenance,
    },
    {
      forbiddenPromotionCount: 5,
      allForbidden: true,
      provenance: {
        e144ResidualCount: 8,
        e147ResidualCount: 4,
        e148ResidualCount: 5,
        w036HistoricalNullRows: 11,
        w038OpenResidualCount: 5,
        priorArtifactsUnmodified: true,
      },
    },
    'residual-register-boundary-mismatch',
    'boundary',
  );
  requireCanonicalDigest(
    register.forbiddenPromotions,
    RF_W041_FORBIDDEN_PROMOTIONS_SHA256,
    'residual-register-forbidden-promotions-mismatch',
    'forbidden promotions',
  );
  return true;
}

export function buildRfW041ResidualRegister({
  frozenInputs = loadRfW041FrozenInputs(),
  contract = null,
} = {}) {
  assertRfW041FrozenInputIdentity(frozenInputs);
  if (frozenInputs.workspaceSources.length > 0) {
    requireEqual(
      frozenInputs.sourceObservation,
      RF_W041_SOURCE_OBSERVATION_BINDING,
      'frozen-input-source-observation-mismatch',
      'source observation',
    );
  }
  if (contract) {
    assertRfW041ContractInvariants(contract);
  }
  const sources = validateRfW041SourceDocuments(
    frozenInputs.documents,
  );
  const register = buildResidualRegister(sources);
  assertRfW041ResidualRegisterInvariants(register);
  return register;
}

export function buildRfW041Contract({
  frozenInputs = loadRfW041FrozenInputs(),
} = {}) {
  assertRfW041FrozenInputIdentity(frozenInputs);
  if (frozenInputs.workspaceSources.length > 0) {
    requireEqual(
      frozenInputs.sourceObservation,
      RF_W041_SOURCE_OBSERVATION_BINDING,
      'frozen-input-source-observation-mismatch',
      'source observation',
    );
  }
  const sources = validateRfW041SourceDocuments(
    frozenInputs.documents,
  );
  const {
    e144,
    e147,
    e148,
    w036,
    w038,
  } = sources;
  const zoneMatrix = buildZoneMatrix({
    e144,
    e147,
    e148,
    w036,
    w038,
  });
  const w036E148Alignment = alignW036AndE148({
    w036,
    e148,
  });
  const presentation = alignPresentationTransforms(e144, e147);
  const canonicalResources = alignCanonicalResources(e144, e147);
  const bridge = alignBridgeEvidence({
    e144,
    e147,
    e148,
    w036,
  });
  const workspaceSourceAlignment = alignWorkspaceSources(
    frozenInputs.workspaceSources,
  );
  const aggregateRows = frozenInputs.groups.flatMap(
    (group) => group.files,
  );
  const sourceAggregateSha256 = sha256(
    Buffer.from(
      aggregateRows.map((entry) => (
        `${entry.logicalPath}\t${entry.bytes}\t${entry.sha256}\n`
      )).join(''),
      'utf8',
    ),
  );
  const inputs = {
    schema: 'gayax-rf-w041-frozen-input-identity-v1',
    groups: frozenInputs.groups,
    exactFileCount: aggregateRows.length,
    aggregateBytes: aggregateRows.reduce(
      (total, entry) => total + entry.bytes,
      0,
    ),
    aggregateManifestSha256: sourceAggregateSha256,
    workspaceSources: frozenInputs.workspaceSources,
    workspaceSourceCount: frozenInputs.workspaceSources.length,
    sourceObservation: RF_W041_SOURCE_OBSERVATION_BINDING,
  };
  const bridgeW036Boundary = {
    bridgeCandidateCountFromE148:
      e148.evidence.bridgeSummary.candidateCount,
    bridgeCategoryMappedRecordCountFromW036:
      bridge.w036BridgeCategory.mappedRecords,
    candidateRecordsAreNotSemanticBridgeCount: true,
    semanticBridgeCount: null,
  };
  const contract = {
    schema: RF_W041_CONTRACT_SCHEMA,
    schemaVersion: 1,
    generatedAt: RF_W041_GENERATED_AT,
    date: RF_W041_DATE,
    workItem: RF_W041_WORK_ITEM,
    issue: RF_W041_ISSUE,
    issueNumber: RF_W041_ISSUE_NUMBER,
    round: RF_W041_ROUND,
    status: RF_W041_STATUS,
    title:
      'RF-W041 地图证据对齐与失败闭合 shadow 合同',
    shadowOnly: true,
    productIntegrationApplied: false,
    runtimeExecutionClaim: false,
    originalParityClaim: false,
    workRecord: {
      logicalPath: RF_W041_WORK_RECORD_PATH,
      ...RF_W041_WORK_RECORD,
    },
    inputs,
    activeSet: {
      activeZoneIds: [...RF_W041_ACTIVE_ZONE_IDS],
      activeZoneCount: 17,
      outdoorZoneIds: [...RF_W041_OUTDOOR_ZONE_IDS],
      outdoorZoneCount: 6,
      interiorZoneIds: [...RF_W041_INTERIOR_ZONE_IDS],
      interiorZoneCount: 11,
      excludedShadowZoneIds: [...RF_W041_SHADOW_ZONE_IDS],
      activeSetContainsShadow420: false,
      canonicalInteriorSceneIds: [
        ...RF_W041_CANONICAL_INTERIOR_SCENE_IDS,
      ],
      canonicalInteriorSceneCount: 9,
      aliasMap: RF_W041_ALIAS_MAP,
      aliasRouteCount: 2,
    },
    summary: {
      activeZoneCount: 17,
      outdoorZoneCount: 6,
      interiorZoneCount: 11,
      canonicalInteriorSceneCount: 9,
      aliasRouteCount: 2,
      shadowExcludedCount: 1,
      presentTerrainZoneCount: 13,
      missingTerrainZoneCount: 4,
      e144PresentInteriorTerrainCount: 7,
      e148PresentOutdoorTerrainCount: 6,
      e147HeightRecoverableInteriorCount: 9,
      e147HeightOnlyRecoveryNotPromotedCount: 2,
      e147ActiveInteriorClientTerrainPackageCount: 0,
      w038ServerCode2WitnessCount: 13,
      w038ClientCode2WitnessCount: 13,
      w038JumpCode2WitnessCount: 13,
      w038MissingFailClosedCount: 4,
      fallbackZeroZoneCount: 4,
      authoritativeZeroZoneCount: 1,
      e148MappingRowCount: 12_873,
      e148MismatchCandidateCount: 4_558,
      e148TerrainAnchoredCount: 3_675,
      e148SourceElevationCount: 883,
      e148TerrainDeltaCount: 11_775,
      e148BridgeCandidateCount: 52,
      e148BridgeAssetCount: 25,
      e148CollisionInstanceCount: 12_339,
      e148CollisionTemplateCount: 510,
      e148BridgeClassifiedShapeCount: 5_426,
      e148BridgeUsableShapeCount: 5_115,
      e148BridgeSkippedShapeCount: 311,
      rotationFixtureCount: 8,
      groundOffsetFixtureCount: 4,
      canonicalPrimitiveCount: 12_000,
      canonicalVertexCount: 1_048_758,
      canonicalTriangleCount: 727_206,
      canonicalUsedTextureCount: 172,
      activeRoutePrimitiveCount: 12_226,
      activeRouteVertexCount: 1_075_832,
      activeRouteTriangleCount: 751_446,
      activeRouteUsedTextureCount: 184,
      residualCount: RF_W041_RESIDUAL_SPECS.length,
      workRecordItemCount: 4,
    },
    crossEvidence: {
      activeZoneMatrix: zoneMatrix.rows,
      w036AndE148Alignment: w036E148Alignment,
      w036HistoricalNullProvenance: {
        historicalArtifact:
          'gayax-web/output/rf-w036-scene-grounding-alignment/active-zone-matrix.json',
        historicalNullZoneIds: [
          ...RF_W041_INTERIOR_ZONE_IDS,
        ],
        historicalNullsRepresentZero: false,
        historicalFileMutated: false,
        e144E147OverlayOnly: true,
        overlaySourceFiles: [
          'gayax-web/output/reverse-e144-active-interior-grounding-baseline/source-transform-contract.json',
          'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/terrain-recovery-matrix.json',
        ],
      },
    },
    terrainAlignment: {
      presentTerrainZoneIds: [
        ...RF_W041_SERVER_TERRAIN_PRESENT_IDS,
      ],
      presentTerrainZoneCount: 13,
      missingTerrainZoneIds: [
        ...RF_W041_TERRAIN_MISSING_IDS,
      ],
      missingTerrainZoneCount: 4,
      e144InteriorPresentTerrainIds: [
        '121',
        '122',
        '131',
        '221',
        '222',
        '321',
        '322',
      ],
      e148OutdoorTerrainIds: [
        ...RF_W041_OUTDOOR_ZONE_IDS,
      ],
      e147HeightOnlyRecoveryIds: [
        ...RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS,
      ],
      e147HeightOnlyRecoveryPromoted: false,
      e147SyntheticTinfoPredictionsWritten: false,
      e147TinfoMutationAllowed: false,
      clientTerrainRegistryIds: ['100', '410'],
      activeInteriorClientTerrainPackageIds: [],
      clientCode2WitnessCount: 13,
      clientTerrainPackageCountForActiveInteriors: 0,
      missingFallbackZeroZoneIds: [
        ...RF_W041_FALLBACK_ZERO_ZONE_IDS,
      ],
      authoritativeZeroZoneIds: [
        ...RF_W041_AUTHORITATIVE_ZERO_ZONE_IDS,
      ],
      zeroProvenanceRule:
        'ground=0 is authoritative only when terrainAvailable=true, returnCode=2, usedCode2=true and appliedBaseHeightWorld=0; missing terrain keeps blocker=terrain-unavailable and appliedBaseHeightWorld=null',
      missingTerrainFailClosed: {
        zoneIds: [...RF_W041_TERRAIN_MISSING_IDS],
        terrainAvailable: false,
        returnCode: null,
        usedCode2: false,
        appliedToMovement: false,
        appliedBaseHeightWorld: null,
        fallbackGround: 0,
        ground: 0,
        blockerCode: 'terrain-unavailable',
      },
    },
    transformAlignment: {
      presentation,
      canonicalResources,
      rotation: e148.rotation,
      groundOffset: e148.groundOffset,
      originalLoaderBoundary: {
        ordinaryLoader: {
          ...e148.directCallScan.ordinaryLoader,
          rawXyzAndElevationWritten: true,
          directTerrainSamplerCallsInPinnedSpan:
            e148.directCallScan.ordinaryLoader
              .terrainSamplerDirectCallCount,
        },
        type7Loader: {
          ...e148.directCallScan.type7Loader,
          rawXyzAndElevationWritten: true,
          directTerrainSamplerCallsInPinnedSpan:
            e148.directCallScan.type7Loader
              .terrainSamplerDirectCallCount,
        },
        directCallScan: e148.directCallScan,
        webTerrainAnchoringIsOriginalBehavior:
          e148.transform.conclusions
            .webTerrainAnchoringIsOriginalBehavior,
        productChangesAuthorized:
          e148.transform.conclusions.productChangesAuthorized,
        clientRuntimeParityProven:
          e148.transform.terrainContract.policy
            .clientRuntimeParityProven,
        terrainRelocationApproved:
          e148.transform.terrainContract.policy
            .terrainRelocationApproved,
      },
      shippedPolicy: {
        environment:
          'building/group preserve source elevationWorld; vegetation/scatter anchor to terrain in the shipped Web policy',
        rotation:
          'E148 eight fixtures and RF-W041 low-byte periodicity align with current world-renderer quarter-turn formula',
        groundOffset:
          'E148 four fixtures recompute to shipped scaled minimum rotated Y offset',
        missingTerrainFallback:
          'world-renderer sampleTerrainHeight returns 0 only when layout exists but available=false; W038 carries authoritative availability separately',
        workspaceSources: workspaceSourceAlignment,
      },
    },
    bridgeAlignment: {
      ...bridge,
      bridgeW036Boundary,
    },
    runtimeBoundary: {
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApproved: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      authoritativeCollisionApplied: false,
      bridgeSemanticLabelsInferred: false,
      terrainTinfoMutationApplied: false,
      terrainRelocationApproved: false,
      productFilesModified: [],
      priorEvidenceFilesModified: [],
      sharedIndexOrVersionModified: false,
      databaseWritePerformed: false,
      gitWritePerformed: false,
      githubWritePerformed: false,
      runtimeStatus: {
        runtimeCorrection: { status: 'open', observed: null },
        authoritativeCollision: { status: 'open', observed: null },
        bridgeSemantics: { status: 'open', observed: null },
        relocation: { status: 'open', observed: null },
        serverClientTerrainParity: {
          status: 'open',
          observed: null,
        },
      },
    },
    residuals: RF_W041_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      status: 'open',
    })),
  };
  assertRfW041ContractInvariants(contract);
  return contract;
}

export function assertRfW041ContractInvariants(contract) {
  guard(
    Boolean(contract) && typeof contract === 'object',
    'contract-invalid',
    'contract must be an object',
  );
  requireEqual(
    {
      schema: contract.schema,
      schemaVersion: contract.schemaVersion,
      generatedAt: contract.generatedAt,
      date: contract.date,
      workItem: contract.workItem,
      issue: contract.issue,
      issueNumber: contract.issueNumber,
      round: contract.round,
      status: contract.status,
      title: contract.title,
      shadowOnly: contract.shadowOnly,
      productIntegrationApplied:
        contract.productIntegrationApplied,
      runtimeExecutionClaim: contract.runtimeExecutionClaim,
      originalParityClaim: contract.originalParityClaim,
    },
    {
      schema: RF_W041_CONTRACT_SCHEMA,
      schemaVersion: 1,
      generatedAt: RF_W041_GENERATED_AT,
      date: RF_W041_DATE,
      workItem: RF_W041_WORK_ITEM,
      issue: RF_W041_ISSUE,
      issueNumber: RF_W041_ISSUE_NUMBER,
      round: RF_W041_ROUND,
      status: RF_W041_STATUS,
      title: 'RF-W041 地图证据对齐与失败闭合 shadow 合同',
      shadowOnly: true,
      productIntegrationApplied: false,
      runtimeExecutionClaim: false,
      originalParityClaim: false,
    },
    'contract-shadow-boundary-mismatch',
    'header',
  );
  assertRfW041FrozenInputIdentity(
    {
      schema: contract.inputs?.schema,
      groups: contract.inputs?.groups,
      workspaceSources: contract.inputs?.workspaceSources,
    },
    {
      expectedSchema:
        'gayax-rf-w041-frozen-input-identity-v1',
      requireDocuments: false,
    },
  );
  requireEqual(
    contract.inputs?.sourceObservation,
    RF_W041_SOURCE_OBSERVATION_BINDING,
    'contract-source-observation-binding-mismatch',
    'source observation',
  );
  const aggregateRows = contract.inputs.groups.flatMap(
    (group) => group.files,
  );
  requireEqual(
    {
      exactFileCount: contract.inputs.exactFileCount,
      aggregateBytes: contract.inputs.aggregateBytes,
      aggregateManifestSha256:
        contract.inputs.aggregateManifestSha256,
      workspaceSourceCount:
        contract.inputs.workspaceSourceCount,
      computedFileCount: aggregateRows.length,
      computedAggregateBytes: aggregateRows.reduce(
        (total, entry) => total + entry.bytes,
        0,
      ),
      computedAggregateManifestSha256: sha256(
        Buffer.from(
          aggregateRows.map((entry) => (
            `${entry.logicalPath}\t${entry.bytes}\t${entry.sha256}\n`
          )).join(''),
          'utf8',
        ),
      ),
    },
    {
      exactFileCount: 37,
      aggregateBytes: 60_240_200,
      aggregateManifestSha256:
        'da18463be200598bb939f45f3ba02fe6b1b01532766720d03bbb656da7738917',
      workspaceSourceCount: 7,
      computedFileCount: 37,
      computedAggregateBytes: 60_240_200,
      computedAggregateManifestSha256:
        'da18463be200598bb939f45f3ba02fe6b1b01532766720d03bbb656da7738917',
    },
    'contract-frozen-input-summary-mismatch',
    'frozen input summary',
  );
  requireCanonicalDigest(
    contract.summary,
    RF_W041_SUMMARY_SHA256,
    'contract-summary-digest-mismatch',
    'summary',
  );
  requireEqual(
    {
      sources:
        contract.transformAlignment.shippedPolicy.workspaceSources
          .sources,
      sourceCount:
        contract.transformAlignment.shippedPolicy.workspaceSources
          .sourceCount,
      evidenceTimeObservations:
        contract.transformAlignment.shippedPolicy.workspaceSources
          .evidenceTimeObservations,
      evidenceTimeObservationCount:
        contract.transformAlignment.shippedPolicy.workspaceSources
          .evidenceTimeObservationCount,
      allPinnedAndAnchored:
        contract.transformAlignment.shippedPolicy.workspaceSources
          .allPinnedAndAnchored,
    },
    {
      sources: contract.inputs.workspaceSources,
      sourceCount: 7,
      evidenceTimeObservations: [
        RF_W041_GAME_APP_EVIDENCE_TIME_SNAPSHOT,
      ],
      evidenceTimeObservationCount: 1,
      allPinnedAndAnchored: true,
    },
    'contract-workspace-source-output-mismatch',
    'workspace sources',
  );
  requireEqual(
    contract.activeSet.activeZoneIds,
    [...RF_W041_ACTIVE_ZONE_IDS],
    'contract-active17-mismatch',
    'active zone ids',
  );
  requireEqual(
    contract.activeSet.activeZoneCount,
    17,
    'contract-active17-count-mismatch',
    'active zone count',
  );
  requireEqual(
    contract.activeSet.activeSetContainsShadow420,
    false,
    'contract-shadow420-mismatch',
    'shadow exclusion',
  );
  requireEqual(
    contract.activeSet.aliasMap,
    RF_W041_ALIAS_MAP,
    'contract-alias-map-mismatch',
    'alias map',
  );
  requireEqual(
    contract.workRecord,
    {
      logicalPath: RF_W041_WORK_RECORD_PATH,
      ...RF_W041_WORK_RECORD,
    },
    'contract-work-record-mismatch',
    'work record',
  );
  requireEqual(
    contract.activeSet,
    {
      activeZoneIds: [...RF_W041_ACTIVE_ZONE_IDS],
      activeZoneCount: 17,
      outdoorZoneIds: [...RF_W041_OUTDOOR_ZONE_IDS],
      outdoorZoneCount: 6,
      interiorZoneIds: [...RF_W041_INTERIOR_ZONE_IDS],
      interiorZoneCount: 11,
      excludedShadowZoneIds: [...RF_W041_SHADOW_ZONE_IDS],
      activeSetContainsShadow420: false,
      canonicalInteriorSceneIds: [
        ...RF_W041_CANONICAL_INTERIOR_SCENE_IDS,
      ],
      canonicalInteriorSceneCount: 9,
      aliasMap: RF_W041_ALIAS_MAP,
      aliasRouteCount: 2,
    },
    'contract-active-set-mismatch',
    'active set',
  );
  requireEqual(
    contract.crossEvidence.activeZoneMatrix.map(
      (row) => row.zoneId,
    ),
    [...RF_W041_ACTIVE_ZONE_IDS],
    'contract-zone-matrix-order-mismatch',
    'zone matrix',
  );
  const zoneById = new Map(
    contract.crossEvidence.activeZoneMatrix.map(
      (row) => [String(row.zoneId), row],
    ),
  );
  requireEqual(
    zoneById.get('420'),
    undefined,
    'contract-shadow420-row-forbidden',
    'shadow row',
  );
  requireEqual(
    contract.crossEvidence.w036HistoricalNullProvenance,
    {
      historicalArtifact:
        'gayax-web/output/rf-w036-scene-grounding-alignment/active-zone-matrix.json',
      historicalNullZoneIds: [
        ...RF_W041_INTERIOR_ZONE_IDS,
      ],
      historicalNullsRepresentZero: false,
      historicalFileMutated: false,
      e144E147OverlayOnly: true,
      overlaySourceFiles: [
        'gayax-web/output/reverse-e144-active-interior-grounding-baseline/source-transform-contract.json',
        'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure/terrain-recovery-matrix.json',
      ],
    },
    'contract-w036-null-provenance-mismatch',
    'W036 null provenance',
  );
  requireCanonicalDigest(
    contract.crossEvidence.w036AndE148Alignment,
    RF_W041_W036_E148_ALIGNMENT_SHA256,
    'contract-w036-e148-alignment-digest-mismatch',
    'W036/E148 alignment',
  );
  requireEqual(
    zoneById.get('122').canonicalSceneId,
    '222',
    'contract-alias-122-mismatch',
    '122 alias',
  );
  requireEqual(
    zoneById.get('322').canonicalSceneId,
    '222',
    'contract-alias-322-mismatch',
    '322 alias',
  );
  const canonicalResourceByZone = new Map(
    contract.transformAlignment.canonicalResources.canonicalScenes
      .map((entry) => [String(entry.zoneId), entry]),
  );
  const expectedW036OutdoorDisposition =
    '保留原版候选与当前 Web 策略；运行态修正未批准、未施加。';
  for (const zoneId of RF_W041_ACTIVE_ZONE_IDS) {
    const row = zoneById.get(zoneId);
    guard(
      Boolean(row?.w036Historical) && Boolean(row?.w038),
      'contract-zone-row-overlay-missing',
      zoneId,
    );
    const isInterior =
      RF_W041_INTERIOR_ZONE_IDS.includes(zoneId);
    const present = RF_W041_SERVER_TERRAIN_PRESENT_IDS.includes(
      zoneId,
    );
    const expectedCanonicalSceneId = isInterior
      ? (RF_W041_ALIAS_MAP[zoneId] ?? zoneId)
      : null;
    requireEqual(
      {
        name: row.name,
        category: row.category,
        canonicalSceneId: row.canonicalSceneId,
        isAlias: row.isAlias,
        aliasTargetZoneId: row.aliasTargetZoneId,
      },
      {
        name: RF_W041_ZONE_NAMES[zoneId],
        category: isInterior ? 'interior' : 'outdoor',
        canonicalSceneId: expectedCanonicalSceneId,
        isAlias: RF_W041_ALIAS_MAP[zoneId] !== undefined,
        aliasTargetZoneId: RF_W041_ALIAS_MAP[zoneId] ?? null,
      },
      'contract-zone-row-identity-mismatch',
      zoneId,
    );
    if (isInterior) {
      guard(
        Boolean(row.e144) && Boolean(row.e147),
        'contract-e144-e147-overlay-missing',
        zoneId,
      );
      const canonical = canonicalResourceByZone.get(
        row.canonicalSceneId,
      );
      guard(
        Boolean(canonical),
        'contract-e144-canonical-resource-missing',
        zoneId,
      );
      requireEqual(
        {
          assetZoneId: row.e144.assetZoneId,
          isAlias: row.e144.isAlias,
          primitives: row.e144.primitives,
          vertices: row.e144.vertices,
          triangles: row.e144.triangles,
          usedTextures: row.e144.usedTextures,
          serverTerrainPresent:
            row.e144.serverTerrainPresent,
          clientTerrainPresent:
            row.e144.clientTerrainPresent,
          semanticBridgeProjection:
            row.e144.semanticBridgeProjection,
          placementSource:
            row.e144.presentationTransform.placementSource,
          precision:
            row.e144.presentationTransform.precision,
          scale: row.e144.presentationTransform.scale,
          axisSigns:
            row.e144.presentationTransform.axisSigns,
          e147Scale: row.e147.presentationScale,
          e147AxisSigns:
            row.e147.presentationAxisSigns,
          canonicalAssetZoneId:
            row.e147.canonicalAssetZoneId,
        },
        {
          assetZoneId:
            RF_W041_ALIAS_MAP[zoneId] ?? zoneId,
          isAlias: RF_W041_ALIAS_MAP[zoneId] !== undefined,
          primitives: canonical.primitiveCount,
          vertices: canonical.vertexCount,
          triangles: canonical.triangleCount,
          usedTextures: canonical.usedTextureCount,
          serverTerrainPresent: present,
          clientTerrainPresent: false,
          semanticBridgeProjection: null,
          placementSource: 'web-replica-presentation-fit',
          precision: 'B-inferred/presentation-only',
          scale: 0.05,
          axisSigns: [1, 1, -1],
          e147Scale: 0.05,
          e147AxisSigns: [1, 1, -1],
          canonicalAssetZoneId:
            RF_W041_ALIAS_MAP[zoneId] ?? zoneId,
        },
        'contract-e144-zone-resource-or-presentation-mismatch',
        zoneId,
      );
    } else {
      requireEqual(
        {
          e144: row.e144,
          e148: row.e147,
          disposition: row.w036Historical.disposition,
          auditStatus: row.w036Historical.auditStatus,
          mappedBaselineZone:
            row.w036Historical.mappedBaselineZone,
        },
        {
          e144: null,
          e148: null,
          disposition: expectedW036OutdoorDisposition,
          auditStatus: 'audited-mapped-outdoor',
          mappedBaselineZone: true,
        },
        'contract-w036-outdoor-row-metadata-mismatch',
        zoneId,
      );
      requireCanonicalDigest(
        row.w036Historical,
        RF_W041_W036_OUTDOOR_HISTORY_DIGESTS[zoneId],
        'contract-w036-outdoor-row-digest-mismatch',
        zoneId,
      );
    }
    requireEqual(
      {
        terrainAvailable: row.w038.terrainAvailable,
        witness: row.w038.witness,
        terrainMatches: row.alignment.w038AvailabilityMatched,
      },
      {
        terrainAvailable: present,
        witness: RF_W041_W038_WITNESSES[zoneId],
        terrainMatches: true,
      },
      'contract-w038-output-row-mismatch',
      zoneId,
    );
    guard(
      Boolean(row.w038.server)
        && Boolean(row.w038.client)
        && Boolean(row.w038.jump),
      'contract-w038-output-channel-missing',
      zoneId,
    );
    if (present) {
      for (const channel of ['server', 'client', 'jump']) {
        const witness = row.w038[channel];
        const expectedChannel = {
          returnCode: 2,
          usedCode2: true,
          appliedToMovement: true,
          appliedAuxiliaryOrCollision: false,
          reason: null,
          blocker: null,
        };
        if (channel !== 'jump') {
          expectedChannel.fallbackGround = 0;
        }
        requireEqual(
          {
            returnCode: witness.returnCode,
            usedCode2: witness.usedCode2,
            appliedToMovement: witness.appliedToMovement,
            appliedAuxiliaryOrCollision:
              witness.appliedAuxiliaryOrCollision,
            ...(channel === 'jump'
              ? {}
              : { fallbackGround: witness.fallbackGround }),
            reason: witness.reason,
            blocker: witness.blocker,
          },
          expectedChannel,
          'contract-w038-present-output-channel-mismatch',
          `${zoneId}:${channel}`,
        );
        const expectedGround = Number(
          RF_W041_W038_WITNESSES[zoneId].expectedGround,
        );
        requireClose(
          witness.ground,
          expectedGround,
          1e-9 * Math.max(1, Math.abs(expectedGround)),
          'contract-w038-present-output-ground-mismatch',
          `${zoneId}:${channel}`,
        );
        if (channel !== 'jump') {
          requireClose(
            witness.appliedBaseHeightWorld,
            expectedGround,
            1e-9 * Math.max(1, Math.abs(expectedGround)),
            'contract-w038-present-output-height-mismatch',
            `${zoneId}:${channel}`,
          );
        }
      }
    } else {
      const missingBlocker = {
        code: 'terrain-unavailable',
        returnCode: null,
        reason: 'terrain-unavailable',
      };
      requireEqual(
        {
          server: row.w038.server,
          client: row.w038.client,
          jump: row.w038.jump,
          terrainAvailable: row.terrain.available,
          terrainSource: row.terrain.source,
          zeroClassification: row.terrain.zeroClassification,
        },
        {
          server: {
            terrainAvailable: false,
            returnCode: null,
            usedCode2: false,
            appliedToMovement: false,
            appliedAuxiliaryOrCollision: false,
            appliedBaseHeightWorld: null,
            fallbackGround: 0,
            ground: 0,
            reason: 'terrain-unavailable',
            blocker: missingBlocker,
          },
          client: {
            terrainAvailable: false,
            returnCode: null,
            usedCode2: false,
            appliedToMovement: false,
            appliedAuxiliaryOrCollision: false,
            appliedBaseHeightWorld: null,
            fallbackGround: 0,
            ground: 0,
            reason: 'terrain-unavailable',
            blocker: missingBlocker,
          },
          jump: {
            returnCode: null,
            usedCode2: false,
            appliedToMovement: false,
            appliedAuxiliaryOrCollision: false,
            ground: 0,
            reason: 'terrain-unavailable',
            blocker: missingBlocker,
          },
          terrainAvailable: false,
          terrainSource: null,
          zeroClassification:
            'missing-terrain-failure-fallback-zero',
        },
        'contract-w038-missing-output-row-mismatch',
        zoneId,
      );
    }
    requireCanonicalDigest(
      row,
      RF_W041_ACTIVE_ZONE_ROW_DIGESTS[zoneId],
      'contract-zone-row-digest-mismatch',
      zoneId,
    );
  }
  const interiorRows = contract.crossEvidence.activeZoneMatrix
    .filter((row) => row.category === 'interior');
  requireEqual(
    {
      primitiveCount: interiorRows.reduce(
        (total, row) => total + row.e144.primitives,
        0,
      ),
      vertexCount: interiorRows.reduce(
        (total, row) => total + row.e144.vertices,
        0,
      ),
      triangleCount: interiorRows.reduce(
        (total, row) => total + row.e144.triangles,
        0,
      ),
      usedTextureCount: interiorRows.reduce(
        (total, row) => total + row.e144.usedTextures,
        0,
      ),
    },
    {
      primitiveCount: 12_226,
      vertexCount: 1_075_832,
      triangleCount: 751_446,
      usedTextureCount: 184,
    },
    'contract-e144-active-route-resource-totals-mismatch',
    'E144 active route resources',
  );
  for (const zoneId of RF_W041_INTERIOR_ZONE_IDS) {
    const row = zoneById.get(zoneId);
    requireEqual(
      {
        mappedBaselineZone:
          row.w036Historical.mappedBaselineZone,
        counts: row.w036Historical.counts,
        grounding: row.w036Historical.grounding,
        historicalNullPreserved:
          row.alignment.w036HistoricalNullPreserved,
      },
      {
        mappedBaselineZone: false,
        counts: null,
        grounding: null,
        historicalNullPreserved: true,
      },
      'contract-w036-historical-null-mismatch',
      zoneId,
    );
    requireEqual(
      row.alignment.e147RecoverableHeightNotPromoted,
      RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS.includes(zoneId),
      'contract-interior-recovery-flag',
      zoneId,
    );
  }
  for (const zoneId of RF_W041_E147_HEIGHT_ONLY_RECOVERY_IDS) {
    const row = zoneById.get(zoneId);
    requireEqual(
      {
        heightRecoverable: row.e147.vmdkHeightRecoverable,
        tinfoRecoverable: row.e147.vmdkTinfoPresent,
        existingTinfoFile: row.e147.existingTinfoFile,
        mutationAllowed: row.e147.mutationAllowed,
        webMetadataPresent:
          row.e147.webTerrainMetadataPresent,
        w038TerrainAvailable: row.terrain.available,
      },
      {
        heightRecoverable: true,
        tinfoRecoverable: false,
        existingTinfoFile: false,
        mutationAllowed: false,
        webMetadataPresent: false,
        w038TerrainAvailable: false,
      },
      'contract-220-320-promotion-mismatch',
      zoneId,
    );
  }
  for (const zoneId of RF_W041_TERRAIN_MISSING_IDS) {
    const row = zoneById.get(zoneId);
    requireEqual(
      {
        terrainAvailable: row.w038.terrainAvailable,
        returnCode: row.w038.server.returnCode,
        usedCode2: row.w038.server.usedCode2,
        appliedToMovement:
          row.w038.server.appliedToMovement,
        appliedBaseHeightWorld:
          row.w038.server.appliedBaseHeightWorld,
        fallbackGround: row.w038.server.fallbackGround,
        ground: row.w038.server.ground,
        blockerCode: row.w038.server.blocker?.code ?? null,
        zeroClassification:
          row.terrain.zeroClassification,
      },
      {
        terrainAvailable: false,
        returnCode: null,
        usedCode2: false,
        appliedToMovement: false,
        appliedBaseHeightWorld: null,
        fallbackGround: 0,
        ground: 0,
        blockerCode: 'terrain-unavailable',
        zeroClassification:
          'missing-terrain-failure-fallback-zero',
      },
      'contract-missing-fallback-zero-mismatch',
      zoneId,
    );
  }
  const zone410 = zoneById.get('410');
  requireEqual(
    {
      terrainAvailable: zone410.w038.terrainAvailable,
      returnCode: zone410.w038.server.returnCode,
      usedCode2: zone410.w038.server.usedCode2,
      appliedToMovement:
        zone410.w038.server.appliedToMovement,
      appliedBaseHeightWorld:
        zone410.w038.server.appliedBaseHeightWorld,
      ground: zone410.w038.server.ground,
      blocker: zone410.w038.server.blocker,
      zeroClassification:
        zone410.terrain.zeroClassification,
    },
    {
      terrainAvailable: true,
      returnCode: 2,
      usedCode2: true,
      appliedToMovement: true,
      appliedBaseHeightWorld: 0,
      ground: 0,
      blocker: null,
      zeroClassification: 'authoritative-terrain-zero',
    },
    'contract-410-authoritative-zero-mismatch',
    'Zone 410',
  );
  requireEqual(
    contract.terrainAlignment.presentTerrainZoneIds,
    [...RF_W041_SERVER_TERRAIN_PRESENT_IDS],
    'contract-present-terrain-set-mismatch',
    'present terrain',
  );
  requireEqual(
    contract.terrainAlignment.missingTerrainZoneIds,
    [...RF_W041_TERRAIN_MISSING_IDS],
    'contract-missing-terrain-set-mismatch',
    'missing terrain',
  );
  requireEqual(
    {
      e147HeightOnlyRecoveryPromoted:
        contract.terrainAlignment
          .e147HeightOnlyRecoveryPromoted,
      e147SyntheticTinfoPredictionsWritten:
        contract.terrainAlignment
          .e147SyntheticTinfoPredictionsWritten,
      e147TinfoMutationAllowed:
        contract.terrainAlignment.e147TinfoMutationAllowed,
      activeInteriorClientTerrainPackageIds:
        contract.terrainAlignment
          .activeInteriorClientTerrainPackageIds,
    },
    {
      e147HeightOnlyRecoveryPromoted: false,
      e147SyntheticTinfoPredictionsWritten: false,
      e147TinfoMutationAllowed: false,
      activeInteriorClientTerrainPackageIds: [],
    },
    'contract-tinfo-or-client-terrain-promotion-mismatch',
    'terrain promotion gates',
  );
  requireCanonicalDigest(
    contract.terrainAlignment,
    RF_W041_TERRAIN_ALIGNMENT_SHA256,
    'contract-terrain-alignment-digest-mismatch',
    'terrain alignment',
  );
  requireEqual(
    {
      fixtureCount:
        contract.transformAlignment.rotation.fixtureCount,
      fixtureIds:
        contract.transformAlignment.rotation.fixtures.map(
          (entry) => entry.id,
        ),
      allMatched:
        contract.transformAlignment.rotation.fixtures.every(
          (entry) => entry.matched,
        ),
      periodicEquivalent:
        contract.transformAlignment.rotation
          .lowBytePeriodicity.equivalentWithinTolerance,
      periodicChecked:
        contract.transformAlignment.rotation
          .lowBytePeriodicity.checkedFlagCount,
    },
    {
      fixtureCount: 8,
      fixtureIds: [...RF_W041_ROTATION_FIXTURE_IDS],
      allMatched: true,
      periodicEquivalent: true,
      periodicChecked: 512,
    },
    'contract-rotation-alignment-mismatch',
    'rotation',
  );
  requireCanonicalDigest(
    contract.transformAlignment.rotation.fixtures,
    RF_W041_ROTATION_FIXTURES_SHA256,
    'contract-rotation-fixtures-digest-mismatch',
    'rotation fixtures',
  );
  requireEqual(
    {
      fixtureCount:
        contract.transformAlignment.groundOffset.fixtureCount,
      fixtureIds:
        contract.transformAlignment.groundOffset.fixtures.map(
          (entry) => entry.id,
        ),
      allMatched:
        contract.transformAlignment.groundOffset.fixtures.every(
          (entry) => entry.matched,
        ),
    },
    {
      fixtureCount: 4,
      fixtureIds: [...RF_W041_GROUND_OFFSET_FIXTURE_IDS],
      allMatched: true,
    },
    'contract-ground-offset-alignment-mismatch',
    'ground offset',
  );
  requireCanonicalDigest(
    contract.transformAlignment.groundOffset.fixtures,
    RF_W041_GROUND_OFFSET_FIXTURES_SHA256,
    'contract-ground-offset-fixtures-digest-mismatch',
    'ground-offset fixtures',
  );
  requireCanonicalDigest(
    contract.transformAlignment.originalLoaderBoundary
      .directCallScan.verifiedSpans,
    RF_W041_VERIFIED_SPANS_SHA256,
    'contract-verified-spans-digest-mismatch',
    'verified loader spans',
  );
  requireEqual(
    {
      allMatched:
        contract.transformAlignment.presentation.allMatched,
      canonicalSceneComparisonCount:
        contract.transformAlignment.presentation
          .canonicalSceneComparisonCount,
      presentationOnly:
        contract.transformAlignment.presentation
          .commonPolicy.presentationOnly,
      placementSource:
        contract.transformAlignment.presentation
          .commonPolicy.placementSource,
      precision:
        contract.transformAlignment.presentation
          .commonPolicy.precision,
      authoritativeCollision:
        contract.transformAlignment.presentation
          .commonPolicy.authoritativeCollision,
      scale:
        contract.transformAlignment.presentation
          .commonPolicy.scale,
      sourceToWorldRatio:
        contract.transformAlignment.presentation
          .commonPolicy.sourceToWorldRatio,
      axisSigns:
        contract.transformAlignment.presentation
          .commonPolicy.axisSigns,
      reflectionAxis:
        contract.transformAlignment.presentation
          .commonPolicy.reflectionAxis,
      determinantSign:
        contract.transformAlignment.presentation
          .commonPolicy.determinantSign,
      yawRadians:
        contract.transformAlignment.presentation
          .commonPolicy.yawRadians,
      translationFormula:
        contract.transformAlignment.presentation
          .commonPolicy.translationFormula,
      boundsOverflowOnlyZoneId:
        contract.transformAlignment.presentation
          .commonPolicy.boundsOverflowOnlyZoneId,
      webAnchoringIsOriginal:
        contract.transformAlignment.originalLoaderBoundary
          .webTerrainAnchoringIsOriginalBehavior,
      productChangesAuthorized:
        contract.transformAlignment.originalLoaderBoundary
          .productChangesAuthorized,
      clientRuntimeParityProven:
        contract.transformAlignment.originalLoaderBoundary
          .clientRuntimeParityProven,
      terrainRelocationApproved:
        contract.transformAlignment.originalLoaderBoundary
          .terrainRelocationApproved,
      ordinaryRawXyz:
        contract.transformAlignment.originalLoaderBoundary
          .ordinaryLoader.rawXyzAndElevationWritten,
      ordinaryDirectTerrainCalls:
        contract.transformAlignment.originalLoaderBoundary
          .ordinaryLoader.directTerrainSamplerCallsInPinnedSpan,
      type7RawXyz:
        contract.transformAlignment.originalLoaderBoundary
          .type7Loader.rawXyzAndElevationWritten,
      type7DirectTerrainCalls:
        contract.transformAlignment.originalLoaderBoundary
          .type7Loader.directTerrainSamplerCallsInPinnedSpan,
      directCallSpanCount:
        contract.transformAlignment.originalLoaderBoundary
          .directCallScan.spanCount,
      totalDirectCallCount:
        contract.transformAlignment.originalLoaderBoundary
          .directCallScan.totalDirectCallCount,
      terrainSamplerDirectCallCount:
        contract.transformAlignment.originalLoaderBoundary
          .directCallScan.terrainSamplerDirectCallCount,
      comparisonCount:
        contract.transformAlignment.presentation.comparisons.length,
      allComparisonsMatched:
        contract.transformAlignment.presentation.comparisons.every(
          (entry) => entry.matched,
        ),
    },
    {
      allMatched: true,
      canonicalSceneComparisonCount: 9,
      presentationOnly: true,
      placementSource: 'web-replica-presentation-fit',
      precision: 'B-inferred/presentation-only',
      authoritativeCollision: false,
      scale: 0.05,
      sourceToWorldRatio: 20,
      axisSigns: [1, 1, -1],
      reflectionAxis: 'z',
      determinantSign: -1,
      yawRadians: 0,
      translationFormula: {
        x: '-serverBounds.minX',
        y: '-serverOrigin.z',
        z: '-serverBounds.minY',
      },
      boundsOverflowOnlyZoneId: '120',
      webAnchoringIsOriginal: false,
      productChangesAuthorized: false,
      clientRuntimeParityProven: false,
      terrainRelocationApproved: false,
      ordinaryRawXyz: true,
      ordinaryDirectTerrainCalls: 0,
      type7RawXyz: true,
      type7DirectTerrainCalls: 0,
      directCallSpanCount: 16,
      totalDirectCallCount: 176,
      terrainSamplerDirectCallCount: 0,
      comparisonCount: 11,
      allComparisonsMatched: true,
    },
    'contract-presentation-policy-mismatch',
    'presentation policy',
  );
  requireCanonicalDigest(
    contract.transformAlignment.presentation,
    RF_W041_PRESENTATION_SHA256,
    'contract-presentation-digest-mismatch',
    'presentation alignment',
  );
  requireCanonicalDigest(
    contract.transformAlignment.canonicalResources,
    RF_W041_CANONICAL_RESOURCES_SHA256,
    'contract-canonical-resources-digest-mismatch',
    'canonical resources',
  );
  requireEqual(
    {
      semanticLabels:
        contract.bridgeAlignment.semanticLabels,
      classificationRule:
        contract.bridgeAlignment.classificationRule,
      classificationEvidenceGrade:
        contract.bridgeAlignment.classificationEvidenceGrade,
      semanticBridgeCount:
        contract.bridgeAlignment.semanticBridgeCount,
      candidateCountPromoted:
        contract.bridgeAlignment
          .candidateCountPromotedToSemanticCount,
      authoritativeBlockingApplied:
        contract.bridgeAlignment.collisionCandidateScope
          .authoritativeBlockingApplied,
      e147ConfirmedBridgeCount:
        contract.bridgeAlignment.e147Projection
          .confirmedInstanceCount,
      e147PromotionBlocked:
        contract.bridgeAlignment.e147Projection
          .promotionBlocked,
      e148Candidates:
        contract.bridgeAlignment.candidateCount,
      e148Assets:
        contract.bridgeAlignment.uniqueAssetCount,
      w036MappedRecords:
        contract.bridgeAlignment.w036BridgeCategory
          .mappedRecords,
      w036CandidateScope:
        contract.bridgeAlignment.w036BridgeCategory
          .recordCountsAreCandidateScope,
      boundaryCandidates:
        contract.bridgeAlignment.bridgeW036Boundary
          .bridgeCandidateCountFromE148,
      boundaryW036Records:
        contract.bridgeAlignment.bridgeW036Boundary
          .bridgeCategoryMappedRecordCountFromW036,
      boundaryCandidateOnly:
        contract.bridgeAlignment.bridgeW036Boundary
          .candidateRecordsAreNotSemanticBridgeCount,
      boundarySemanticCount:
        contract.bridgeAlignment.bridgeW036Boundary
          .semanticBridgeCount,
    },
    {
      semanticLabels: {
        deck: null,
        pier: null,
        approachSlab: null,
        status: 'open-not-inferred-from-name-or-ancestor-tokens',
      },
      classificationRule:
        'classifySceneAsset asset-id regex: bridge|titanbridge|viaduct|aqueduct|trestle token or titanbridge|titan-bottom substring',
      classificationEvidenceGrade: 'B-name-rule-only',
      semanticBridgeCount: null,
      candidateCountPromoted: false,
      authoritativeBlockingApplied: false,
      e147ConfirmedBridgeCount: null,
      e147PromotionBlocked: true,
      e148Candidates: 52,
      e148Assets: 25,
      w036MappedRecords: 52,
      w036CandidateScope: true,
      boundaryCandidates: 52,
      boundaryW036Records: 52,
      boundaryCandidateOnly: true,
      boundarySemanticCount: null,
    },
    'contract-bridge-semantic-promotion-mismatch',
    'bridge',
  );
  requireCanonicalDigest(
    contract.bridgeAlignment,
    RF_W041_BRIDGE_ALIGNMENT_SHA256,
    'contract-bridge-alignment-digest-mismatch',
    'bridge alignment',
  );
  requireEqual(
    {
      runtimeCorrectionApproved:
        contract.runtimeBoundary.runtimeCorrectionApproved,
      runtimeCorrectionApplied:
        contract.runtimeBoundary.runtimeCorrectionApplied,
      assetRelocationApproved:
        contract.runtimeBoundary.assetRelocationApproved,
      assetRelocationApplied:
        contract.runtimeBoundary.assetRelocationApplied,
      defaultPlacementPolicyChanged:
        contract.runtimeBoundary.defaultPlacementPolicyChanged,
      authoritativeCollisionApplied:
        contract.runtimeBoundary.authoritativeCollisionApplied,
      bridgeSemanticLabelsInferred:
        contract.runtimeBoundary.bridgeSemanticLabelsInferred,
      productFilesModified:
        contract.runtimeBoundary.productFilesModified,
      priorEvidenceFilesModified:
        contract.runtimeBoundary.priorEvidenceFilesModified,
      terrainTinfoMutationApplied:
        contract.runtimeBoundary.terrainTinfoMutationApplied,
      terrainRelocationApproved:
        contract.runtimeBoundary.terrainRelocationApproved,
      sharedIndexOrVersionModified:
        contract.runtimeBoundary.sharedIndexOrVersionModified,
      databaseWritePerformed:
        contract.runtimeBoundary.databaseWritePerformed,
      gitWritePerformed:
        contract.runtimeBoundary.gitWritePerformed,
      githubWritePerformed:
        contract.runtimeBoundary.githubWritePerformed,
    },
    {
      runtimeCorrectionApproved: false,
      runtimeCorrectionApplied: false,
      assetRelocationApproved: false,
      assetRelocationApplied: 0,
      defaultPlacementPolicyChanged: false,
      authoritativeCollisionApplied: false,
      bridgeSemanticLabelsInferred: false,
      productFilesModified: [],
      priorEvidenceFilesModified: [],
      terrainTinfoMutationApplied: false,
      terrainRelocationApproved: false,
      sharedIndexOrVersionModified: false,
      databaseWritePerformed: false,
      gitWritePerformed: false,
      githubWritePerformed: false,
    },
    'contract-runtime-boundary-violation',
    'runtime boundary',
  );
  requireEqual(
    contract.residuals,
    RF_W041_RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      status: 'open',
    })),
    'contract-residual-ledger-mismatch',
    'residuals',
  );
  requireEqual(
    contract.runtimeBoundary.runtimeStatus,
    {
      runtimeCorrection: { status: 'open', observed: null },
      authoritativeCollision: { status: 'open', observed: null },
      bridgeSemantics: { status: 'open', observed: null },
      relocation: { status: 'open', observed: null },
      serverClientTerrainParity: {
        status: 'open',
        observed: null,
      },
    },
    'contract-runtime-status-mismatch',
    'runtime status',
  );
  return true;
}

export function rebuildRfW041ContractFromDocuments({
  frozenInputs,
  documents,
}) {
  return buildRfW041Contract({
    frozenInputs: {
      ...frozenInputs,
      documents,
    },
  });
}
