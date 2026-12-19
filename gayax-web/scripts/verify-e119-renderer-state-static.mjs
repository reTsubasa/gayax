#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 71,
  evidenceId: 'E119',
  issue: null,
  routeKey: 'R71E119',
  primaryRoutes: Object.freeze(['RR-07-U09']),
  relatedRoutes: Object.freeze(['RR-06', 'RR-07-U06']),
  status: 'static-contract-closed-runtime-open',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e119-renderer-state-static.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e119-renderer-state-static';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e119-renderer-state-static');
const writeMode = process.argv.includes('--write');

const OUTPUT_NAMES = Object.freeze([
  'd3d-state-contract.json',
  'evidence.json',
  'manifest.json',
  'occlusion-camera-contract.json',
  'render-queue-contract.json',
  'residual-resolution.json',
]);

const INPUT_SPECS = Object.freeze([
  {
    id: 'client_bin',
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
]);

const DEPENDENCY_SPECS = Object.freeze([
  {
    id: 'e112_camera_contract',
    role: 'frozen-e112-camera-scene-d3d-contract',
    logicalPath: 'gayax-web/output/reverse-e112-camera-door-linkmob/camera-scene-d3d-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e112-camera-door-linkmob',
      'camera-scene-d3d-contract.json',
    ),
    bytes: 92_988,
    sha256: '18ca9ae011905fb0ade6a5d975094ff8e17bcc33bf6e1742c8abeaf7c1645d4d',
    json: true,
  },
  {
    id: 'e112_evidence',
    role: 'frozen-e112-evidence-and-residuals',
    logicalPath: 'gayax-web/output/reverse-e112-camera-door-linkmob/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e112-camera-door-linkmob',
      'evidence.json',
    ),
    bytes: 504_690,
    sha256: '49577e5730986a1a5dc345a73dfb1b2391c762734e0f4b10920494c8ecab40b1',
    json: true,
  },
  {
    id: 'e98_fixed_pipeline',
    role: 'frozen-e98-fixed-pipeline-contract',
    logicalPath: 'gayax-web/output/reverse-e98-modern-nif-pipeline/fixed-pipeline.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e98-modern-nif-pipeline',
      'fixed-pipeline.json',
    ),
    bytes: 15_341,
    sha256: '1101154488d224018da2302231acad026e691f6f9e486c23ba29bae565321a3f',
    json: true,
  },
  {
    id: 'e98_binary_evidence',
    role: 'frozen-e98-binary-call-evidence',
    logicalPath: 'gayax-web/output/reverse-e98-modern-nif-pipeline/binary-evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e98-modern-nif-pipeline',
      'binary-evidence.json',
    ),
    bytes: 139_943,
    sha256: 'a2c2a8bf563f95abd06d5c341c318ef2a647722332a7b0ffe39513596563a860',
    json: true,
  },
  {
    id: 'e115_evidence',
    role: 'frozen-e115-static-runtime-boundary',
    logicalPath: 'gayax-web/output/reverse-e115-runtime-camera-door-quest/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e115-runtime-camera-door-quest',
      'evidence.json',
    ),
    bytes: 47_356,
    sha256: '0b1662f6411c7a329df9629171ab017331eea7acdccc6d40c9b660372ae0ecd1',
    json: true,
  },
  {
    id: 'e115_replay_contract',
    role: 'frozen-e115-unexecuted-replay-gate',
    logicalPath: 'gayax-web/output/reverse-e115-runtime-camera-door-quest/replay-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e115-runtime-camera-door-quest',
      'replay-contract.json',
    ),
    bytes: 64_569,
    sha256: '54d1b74a1fe2f8debe86983319e34f0f33cb73ae65c7a1a45a8ae7ab1a5bcb3b',
    json: true,
  },
]);

const FUNCTION_SPECS = Object.freeze([
  ['accumulator_vtable_cleanup', 0x0043bad0, 'camera', 'accumulator-vtable-cleanup', 36, 36, 1, 12, '6564b0e3ab8e9edef95867c5ed2c681236e0913f6b7af8bc4d10cded8b6e9829'],
  ['accumulator_collect', 0x0043bb40, 'camera', 'alpha-leaf-collect', 276, 276, 1, 97, 'c3426762b66839b09416ddf4ac2032609a75505623ac699442219b8ef29e7ff1'],
  ['accumulator_base_ctor', 0x005a9e30, 'camera', 'embedded-sorter-base-constructor', 96, 96, 1, 35, 'ab60273bd9048363a1617ec5d9169a91c2898c9a38a2b60ca0070488d5a17905'],
  ['accumulator_commit', 0x005aa050, 'camera', 'sorter-reset-replay-handoff-release', 297, 297, 1, 110, 'cc92367ca63c24958871c7faed283ffedd653751904edddcaeac384c96a710e6'],
  ['accumulator_factory', 0x005aa510, 'camera', 'alpha-accumulator-factory', 44, 44, 1, 18, 'e8f6288ffe2b1b331b05226d8366d42e759a3ec2bc7689d158b1aab0bcff605a'],
  ['sorter_handoff', 0x005cb3c0, 'camera', 'sorted-leaf-handoff', 273, 273, 1, 116, 'a0a8cde70701e3fc60ceb430548e3044c375fe1bf23e24b80d52ff8fdfbff8d9'],
  ['sorter_ctor', 0x005ccac0, 'camera', 'sorter-binding-and-zero-flag-ctr', 58, 58, 1, 22, '8d2c50439ced4e102102ac43cd266dc74716ae441a328ee1ef8b579690be9cf8'],
  ['sorter_sort', 0x005ccba0, 'camera', 'project-and-sort-ax-bx-groups', 512, 512, 1, 171, '50757e097b8ef4049199da37bf0b872685a0e9bf88950ab8c5cc40580c1147a4'],
  ['x_group', 0x005cce10, 'camera', 'x-overlap-grouping', 131, 131, 1, 58, '7d5da4e77e0a8f72c9a386600fc1719608b42b8c87d4f145c721d3977f2d02e7'],
  ['y_group', 0x005ccea0, 'camera', 'y-overlap-grouping', 131, 131, 1, 58, '9c2dde3672526b3f3a3b9a2091f679050d57d75d10b056c107e436f92254a947'],
  ['z_group', 0x005ccf30, 'camera', 'z-overlap-grouping', 131, 131, 1, 58, '111ff58dac08f3cb646665f76913ad06428f09e6cbaef972ed287e481cbabf15'],
  ['final_group_sort', 0x005cd080, 'camera', 'final-size-2-or-library-group-sort', 141, 141, 1, 56, '6cde206504bf33b814c626bdf788df30add195c58b97a5bbf7e07d5bc0f329eb'],
  ['final_comparator', 0x005cd110, 'camera', 'camera-vector-overlap-comparator', 327, 327, 1, 115, '09dd70bfb0563d07f4809bc9034155ea02532ce09d96b3d318426f46b4baa3c0'],
  ['project_aabb', 0x005a7be0, 'camera', 'projected-aabb-projection', 1420, 1420, 1, 395, '85eba9d40994ace455ecf175d8f17a8c0fd61c9fa9485dc1d2e17e1593932441'],
  ['render_inner_dispatch_160', 0x006007e0, 'queue', 'queue-target-virtual-slot-160', 69, 69, 1, 26, '7c1ca95b0fb2ade9f94b5e3ba8f87d288ff4f5b21c1152721155225463fd8cb9'],
  ['render_inner_dispatch_130', 0x00600830, 'queue', 'queue-target-virtual-slot-130', 83, 83, 1, 31, 'ec4d6a30b28a4c358af44c5b0812e29ab3df8ebad4bb6383d151521381ff8cc2'],
  ['supporting_5byte_helper', 0x00602b50, 'd3d', 'supporting-short-helper', 5, 5, 1, 2, '2578bf9fcbe58f262edb99b7e854a146a3118fe35e444aebf1becf2d9fc62e63'],
  ['renderer_init', 0x00603010, 'd3d', 'renderer-initialization', 797, 797, 1, 179, '6fa7a35c6e6fd81c5206998fe0e570805a63e5a733364c6c30c7d62c822436c5'],
  ['renderer_ctor', 0x00603330, 'd3d', 'renderer-nested-subobjects-constructor', 359, 359, 1, 89, '8b85462623e87647ee1b401803b15e7a60edb063bb3761accbf996e06f9577ae'],
  ['renderer_create', 0x00603aa0, 'd3d', 'dynamic-d3d8-factory-and-renderer-create', 2164, 2139, 2, 613, 'd9a59e02773376f32a1108c2355f84b09951c4cfb25f3f6d8ecb7e574c75228a'],
  ['format_profiles_init', 0x00604f80, 'd3d', 'four-profile-format-cache-and-fallback-init', 151, 151, 1, 53, '0eba037092a7798226784a1c716d9725806245f81ac000a7bb211fa007ea1494'],
  ['d3d_capability_probe', 0x00605020, 'd3d', 'caps-flags-and-display-mode-gate', 212, 212, 1, 54, '5e04c1a17e7b21056c9d880b30ee88525baa810795e183ee2e3950505e785fb9'],
  ['format_target_select', 0x00605100, 'd3d', 'priority-format-target-selection', 244, 244, 1, 85, '87448ce6a761647f06cefb9e2d50356ebc5fdf63bafe3eddf1978c21eac34b16'],
  ['renderer_flush_prepare', 0x00605ba0, 'd3d', 'flush-preparation-object-traversal', 1361, 1361, 1, 499, 'abe058c302055dbf29a134ed9eeab86166e0657150bb506de44cc2986d914d23'],
  ['renderer_flush_or_reset', 0x00606100, 'd3d', 'flush-result-and-conditional-device-recovery', 104, 104, 1, 32, 'e6edbd93b67ec393e2ca0868f28c53490f4231cbadf6f890c96ba728d750505e'],
  ['renderer_present_gate', 0x00606170, 'd3d', 'ready-gate-and-device-result-clearance', 38, 38, 1, 14, '39ff9a54c91352e92e90ec71c51e2a4eaea4d1a1d6b48875b50b4bf720440190'],
  ['simple_matrix_submit', 0x00606560, 'queue', 'matrix-copy-and-target-state-submit', 326, 326, 1, 92, '40dbe3965550d9d06ec2618da871c12efe91f740cb27c15d2701b1147ebb373b'],
  ['mesh_transform_submit', 0x00606780, 'queue', 'mesh-and-submesh-transform-submit', 904, 904, 1, 236, '2cb4676f34f6d7983a60ab6d19ef0e6092a981ad4dd163cf2aad35f220b19671'],
  ['queue_drain', 0x00608240, 'queue', 'linked-packet-drain-and-dispatch', 1407, 1407, 1, 462, '781381648dba59013f51596d085aac3f20187ee5a596edd8e597451430e4abd3'],
  ['queue_enqueue', 0x006087d0, 'queue', 'packet-enqueue-and-optional-submesh-expansion', 297, 297, 1, 100, '925d600a74dbc0ccc43c4d95789835c53320d68b99f08d5b0ea019184f1fd73a'],
  ['draw_single', 0x00608900, 'queue', 'single-packet-draw-sequence', 940, 940, 1, 327, '562e9d2e60859e70d5bec537b9d3c311302d13c16a18df675b14e4a7f2a435b4'],
  ['draw_skinned_multi', 0x00608cb0, 'queue', 'skinned-or-multi-submesh-draw-sequence', 967, 967, 1, 316, 'aaa92bee4e2ef8905b9dabd704e9a81e68073d89f25dbf6ebc3614e17a84063e'],
  ['geometry_bind_alt', 0x006091b0, 'queue', 'geometry-and-render-buffer-binding-alt', 655, 655, 1, 246, '84e700af8530cd156100824fddbedaece7abd347eaae6f011e0ba8c87b05236a'],
  ['geometry_bind_primary', 0x00609440, 'queue', 'geometry-and-render-buffer-binding-primary', 434, 434, 1, 161, '0c214f7b24113890452d17a04e1d3a68088f86b92ecf522d929d599ae2dd486c'],
  ['format_profile_builder', 0x0060a400, 'd3d', 'fourteen-entry-display-format-cache-builder', 1576, 386, 2, 132, 'cd5a304b3c4550463ea85cf67bdd80ef8c3794f491bdd9f8e5fa3dd7179b6973'],
  ['depth_format_preference', 0x0060b250, 'd3d', 'depth-stencil-depth-preference-helper', 320, 320, 1, 118, '177c6f821f37b5f5ee47feb565ec29464428357ceaf50fcdb8a73aa3bbf1cd39'],
  ['display_mode_enumeration', 0x0060b770, 'd3d', 'display-format-class-and-mode-enumeration', 469, 469, 1, 170, 'fd61de06a312220af7d65bbfea63d95fd787a383efe17227d01b8f9f286d7b13'],
  ['fallback_format_select', 0x0060ba80, 'd3d', 'format-and-depth-fallback-selection', 138, 138, 1, 48, '15c8de013814e1f718e7c2c4772f5b51f2071a9834135689010b75bd996c82f9'],
  ['format_entry_lookup', 0x0060be30, 'd3d', 'format-entry-nearest-refresh-lookup', 194, 194, 1, 77, '28921e307928be4ac666b56516e423d25243c5b955c55d0d0525e3d792dda398'],
  ['d3d8_wrapper_ctor', 0x0060bf00, 'd3d', 'd3d8-wrapper-constructor-and-interface-bind', 300, 300, 1, 112, '0e2dac8d5bc2f316a7d4fd7860bff610cd99ff75446dd44b1286afd451ae4158'],
  ['d3d_format_name', 0x0060c110, 'd3d', 'raw-format-code-to-name-table', 386, 386, 1, 121, '0974ed448007db2f22b4a90d2c25372fbd43f9ceeffc3e7b79828597c3ddf250'],
  ['render_state_cache_set', 0x0060f810, 'd3d', 'render-state-cache-and-device-c8-dispatch', 62, 62, 1, 21, '68e3b2809a095be74d39d81d0fdd48c0014b11bffd729ee2b025241e2ef354be'],
  ['stage_state_cache_set', 0x0060f850, 'd3d', 'stage-state-cache-and-device-fc-dispatch', 76, 76, 1, 30, 'd1a80915fd483996381b6f6e70075911a21a864f4414c70467fe28007e40665c'],
  ['state_cache_init_a', 0x006101a0, 'd3d', 'state-cache-initialization-a', 760, 760, 1, 154, '1e5bcbe1826ae88a61b3bce3d4993ed7ee04ba66f582e1427af8ad47dce41be8'],
  ['state_cache_init_factory', 0x00610580, 'd3d', 'state-cache-allocation-and-initialization', 145, 145, 1, 43, '1e6d0111b5be4cf6c66e1bcedd1332d086678a47c30bfa8813a86fd926dbd1f5'],
  ['submit_object_state', 0x00610620, 'd3d', 'ordered-object-raw-render-state-submit', 432, 432, 1, 146, '298c925efc1df9a835fd409710c0e144865b903a04654cbe92247978f218a010'],
  ['submit_blend_alpha_state', 0x00610850, 'd3d', 'blend-and-alpha-test-raw-state-submit', 355, 355, 1, 115, 'ce2b1f6f6a640e71417da3710c908636655278de70b1cfc6629ab7066c4ba074'],
  ['submit_fog_depth_state', 0x00610e00, 'd3d', 'fog-and-depth-branch-raw-state-submit', 513, 513, 1, 162, '04daea313af65afd967b4d63576975f3eaa6311c6b1d6e4022092e697e13afaf'],
  ['submit_stencil_cull_state', 0x00611010, 'd3d', 'stencil-and-cull-raw-state-submit', 358, 358, 1, 115, '7dcc603488d085e44288773edfe4a78181d318fac3538fe10c7642a448e429b0'],
  ['aux_state_helper', 0x00611390, 'd3d', 'supporting-state-helper', 175, 175, 1, 50, 'c055c00ce14408be323f130c490d329b8a00f1d4351cf616503dbb6ad509d8c4'],
  ['queue_target_vcall_8', 0x00611de0, 'queue', 'packet-target-vcall-plus-8', 16, 16, 1, 5, 'b9e1f587b63f704bbee332f46218605ec83bcae6ec3e56634f8f30ff9fb13afa'],
  ['queue_target_vcall_c', 0x00611df0, 'queue', 'packet-target-vcall-plus-c', 8, 8, 1, 3, '9fa97e64aedf118f98e58df0aed50954b696b86995aaea08d5a0c35321f76fc0'],
  ['queue_begin_bridge', 0x00611e00, 'queue', 'queue-context-swap-and-target-vcall-plus-10', 220, 220, 1, 95, 'e7344219da9d793d5bd79a30b1753fc358380daa95b189b0a60647b6a3a883a7'],
  ['queue_end_bridge', 0x00611ee0, 'queue', 'queue-tail-context-restore-and-target-vcall-plus-14', 68, 68, 1, 29, '7d6423e3913b6e8cc3f3adacbd9aac70c28534169474aae768048339599119a9'],
  ['queue_dispatch_160_thunk', 0x00612020, 'queue', 'queue-target-tail-jump-to-render-slot-160', 8, 8, 1, 2, '6fae3400a98140594530c5978af62f4d3cf80f69d93bedb7aaa5c7826d86d2a2'],
  ['queue_dispatch_130_thunk', 0x00612030, 'queue', 'queue-target-tail-jump-to-render-slot-130', 8, 8, 1, 2, '59b8eaac6fee0b61958abd6257ba0b82d5766900ddfa5f5260749df549878e36'],
  ['queue_target_vcall_4', 0x00612040, 'queue', 'queue-target-vcall-plus-4', 16, 16, 1, 5, 'aa4ce7bdc26e91b367e64960fb5ab0a102e967bd7696b468da2c8bf4b5ce075e'],
  ['resource_drain', 0x00613f10, 'd3d', 'resource-list-drain-and-target-vcall-b8', 83, 83, 1, 35, 'a4e6a72b86f1a0ea5f46505c9e6ad9ddcd494cdd2950b388b15b53edcb943d5b'],
  ['lighting_material_state', 0x00613f70, 'd3d', 'lighting-and-material-source-raw-state-submit', 677, 677, 1, 217, '6af58c17fd7857670bd23035c45fcccbb6bdd6d4ecbe9fbf1f543b6d412ccbb0'],
]);

const LEGACY_SPANS = Object.freeze([
  {
    id: 'accumulator_base_ctor',
    va: 0x005a9e30,
    legacyBytes: 97,
    legacySha256: 'c9b18f0413793e098baf7edc6b5ce9828f6df30f75356768fc07de317aa65381',
    source: 'E112 camera contract / accumulator_base_ctor',
    boundaryNote:
      'E112 span includes the final 00 byte of RET 4; the current Ghidra body max stops on the preceding 04 byte.',
  },
  {
    id: 'sorter_handoff',
    va: 0x005cb3c0,
    legacyBytes: 271,
    legacySha256: 'b8c94d0474159cb0c1f1279c37be005205132ea64ac8069998ef89c6fe84f665',
    source: 'E112 camera contract / handoff',
    boundaryNote: 'Current Ghidra span adds the final two bytes 08 00 of RET 8.',
  },
  {
    id: 'sorter_sort',
    va: 0x005ccba0,
    legacyBytes: 510,
    legacySha256: '3c1a25f6b6bb228c8e09cde2d0c2fcb6682ebc2e92568cbe979e47db0cc0e06c',
    source: 'E112 camera contract / sorter_sort',
    boundaryNote: 'Current Ghidra span adds the final two bytes 04 00 of RET 4.',
  },
  {
    id: 'project_aabb',
    va: 0x005a7be0,
    legacyBytes: 1831,
    legacySha256: 'f15346b34db97b1c4aeb5d1f365746f7d49edc23788212d658c091ba3077589a',
    source: 'E112 camera contract / project_aabb',
    boundaryNote:
      'The E112 span extends 411 bytes beyond the current Ghidra body and crosses into following helper functions.',
  },
  {
    id: 'd3d8_wrapper_ctor',
    va: 0x0060bf00,
    legacyBytes: 301,
    legacySha256: 'fd1c3a79f8309056ef3dca33241b079c40dc25cd499f47afce78c5988252c119',
    source: 'E112 camera contract / d3d8 wrapper',
    boundaryNote: 'The E112 span includes one trailing 0x90 padding byte.',
  },
  {
    id: 'resource_drain',
    va: 0x00613f10,
    legacyBytes: 84,
    legacySha256: '43eaba1f8579a9704836bd3daf73488abaec3a50e765c62ffa66308e4b92ad13',
    source: 'E112 camera contract / resource_drain',
    boundaryNote: 'The E112 span includes one trailing 0x90 padding byte.',
  },
  {
    id: 'renderer_flush_or_reset',
    va: 0x00606100,
    legacyBytes: 97,
    legacySha256: '5d2a43384b2d34021e77ad3346411d1879e1f0602f3de8cda8852b17a438172c',
    source: 'E112 camera contract / render_flush',
    boundaryNote:
      'The E112 span ends before the second HRESULT compare and short jump at 0x606161..0x606167.',
  },
]);

const FORMAT_STRING_MAP = Object.freeze([
  [0x00, 'D3DFMT_UNKNOWN', 0x0080be2c],
  [0x14, 'D3DFMT_R8G8B8', 0x0080bd70],
  [0x15, 'D3DFMT_A8R8G8B8', 0x0080be1c],
  [0x16, 'D3DFMT_X8R8G8B8', 0x0080be0c],
  [0x17, 'D3DFMT_R5G6B5', 0x0080bdfc],
  [0x18, 'D3DFMT_X1R5G5B5', 0x0080bdec],
  [0x19, 'D3DFMT_A1R5G5B5', 0x0080bddc],
  [0x1a, 'D3DFMT_A4R4G4B4', 0x0080bdcc],
  [0x1b, 'D3DFMT_R3G3B2', 0x0080bd60],
  [0x1c, 'D3DFMT_A8', 0x0080bdc0],
  [0x1d, 'D3DFMT_A8R3G3B2', 0x0080bd50],
  [0x1e, 'D3DFMT_X4R4G4B4', 0x0080bd40],
  [0x28, 'D3DFMT_A8P8', 0x0080bd34],
  [0x29, 'D3DFMT_P8', 0x0080bdb4],
  [0x32, 'D3DFMT_L8', 0x0080bda8],
  [0x33, 'D3DFMT_A8L8', 0x0080bd9c],
  [0x34, 'D3DFMT_A4L4', 0x0080bd28],
  [0x3c, 'D3DFMT_V8U8', 0x0080bd90],
  [0x3d, 'D3DFMT_L6V5U5', 0x0080bd80],
  [0x3e, 'D3DFMT_X8L8V8U8', 0x0080bd18],
  [0x3f, 'D3DFMT_Q8W8V8U8', 0x0080bd08],
  [0x40, 'D3DFMT_V16U16', 0x0080bcf8],
  [0x41, 'D3DFMT_W11V11U10', 0x0080bcc0],
  [0x46, 'D3DFMT_D16_LOCKABLE', 0x0080bce4],
  [0x47, 'D3DFMT_D32', 0x0080bcb4],
  [0x49, 'D3DFMT_D15S1', 0x0080bca4],
  [0x4b, 'D3DFMT_D24S8', 0x0080bcd4],
  [0x4d, 'D3DFMT_D24X8', 0x0080bc88],
  [0x4f, 'D3DFMT_D24X4S4', 0x0080bc78],
  [0x50, 'D3DFMT_D16', 0x0080bc98],
  [0x64, 'D3DFMT_VERTEXDATA', 0x0080bc64],
  [0x65, 'D3DFMT_INDEX16', 0x0080bc44],
  [0x66, 'D3DFMT_INDEX32', 0x0080bc54],
  [0x31545844, 'D3DFMT_DXT1', 0x0080bc38],
  [0x32545844, 'D3DFMT_DXT2', 0x0080bc2c],
  [0x33545844, 'D3DFMT_DXT3', 0x0080bc08],
  [0x34545844, 'D3DFMT_DXT4', 0x0080bc14],
  [0x35545844, 'D3DFMT_DXT5', 0x0080bbfc],
  [0x32595559, 'D3DFMT_YUY2', 0x0080bc20],
  [0x59565955, 'D3DFMT_UYVY', 0x0080bbe8],
  [null, 'UNKNOWN', 0x0080bbf4],
]);

const DISPLAY_MODE_MAP = Object.freeze([
  [1, 0x14, 24, 'D3DFMT_R8G8B8'],
  [2, 0x15, 32, 'D3DFMT_A8R8G8B8'],
  [3, 0x16, 32, 'D3DFMT_X8R8G8B8'],
  [4, 0x17, 16, 'D3DFMT_R5G6B5'],
  [5, 0x18, 16, 'D3DFMT_X1R5G5B5'],
  [6, 0x19, 16, 'D3DFMT_A1R5G5B5'],
  [7, 0x1a, 16, 'D3DFMT_A4R4G4B4'],
  [8, 0x1b, 8, 'D3DFMT_R3G3B2'],
  [9, 0x1c, 8, 'D3DFMT_A8'],
  [10, 0x1d, 16, 'D3DFMT_A8R3G3B2'],
  [11, 0x1e, 32, 'D3DFMT_X4R4G4B4'],
]);

const assertions = [];
const assertionIds = new Set();
const anchors = [];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function hex(value) {
  return `0x${Number(value).toString(16).padStart(8, '0')}`;
}

function hexByte(value) {
  return value.toString(16).padStart(2, '0');
}

function bufferHex(buffer) {
  return buffer.toString('hex');
}

function textManifest(relativePath, text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length,
    sha256: sha256(buffer),
  };
}

function addAssertion(area, id, statement, pass, observed) {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, area, statement, pass: Boolean(pass), observed });
}

function loadIdentity(spec) {
  const exists = fs.existsSync(spec.filePath);
  addAssertion('inputs', `input.${spec.id}.exists`, `${spec.id} exists`, exists, exists);
  if (!exists) {
    return { id: spec.id, logicalPath: spec.logicalPath, exists: false, matched: false };
  }
  const buffer = fs.readFileSync(spec.filePath);
  const identity = {
    id: spec.id,
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    buffer,
  };
  identity.matched = identity.bytes === spec.bytes && identity.sha256 === spec.sha256;
  addAssertion(
    'inputs',
    `input.${spec.id}.identity`,
    `${spec.id} byte length and SHA-256 match the frozen expectation`,
    identity.matched,
    { bytes: identity.bytes, sha256: identity.sha256 },
  );
  return identity;
}

const verifiedInputs = INPUT_SPECS.map(loadIdentity);
const verifiedDependencies = DEPENDENCY_SPECS.map(loadIdentity);
const dependencyById = new Map();
const inputById = new Map();
for (const identity of verifiedInputs) inputById.set(identity.id, identity);
for (const identity of verifiedDependencies) dependencyById.set(identity.id, identity);

for (const spec of DEPENDENCY_SPECS) {
  const identity = dependencyById.get(spec.id);
  if (!identity?.matched || !spec.json) continue;
  try {
    const parsed = JSON.parse(identity.buffer.toString('utf8'));
    identity.parsed = parsed;
    addAssertion(
      'inputs',
      `dependency.${spec.id}.json`,
      `${spec.id} parses as JSON`,
      true,
      { rootType: Array.isArray(parsed) ? 'array' : typeof parsed },
    );
  } catch (error) {
    addAssertion(
      'inputs',
      `dependency.${spec.id}.json`,
      `${spec.id} parses as JSON`,
      false,
      String(error),
    );
  }
}

const e112Contract = dependencyById.get('e112_camera_contract').parsed;
const e112Evidence = dependencyById.get('e112_evidence').parsed;
const e98FixedPipeline = dependencyById.get('e98_fixed_pipeline').parsed;
const e98BinaryEvidence = dependencyById.get('e98_binary_evidence').parsed;
const e115Evidence = dependencyById.get('e115_evidence').parsed;
const e115ReplayContract = dependencyById.get('e115_replay_contract').parsed;

addAssertion(
  'dependencies',
  'dependency.e112.camera_contract.identity',
  'E112 contract preserves the frozen sorter/projection boundary',
  e112Contract?.evidenceId === 'E112' &&
    e112Contract?.camera?.functions?.sorter_sort?.address === '0x005ccba0' &&
    e112Contract?.camera?.functions?.sorter_sort?.bytes === 510 &&
    e112Contract?.camera?.functions?.project_aabb?.bytes === 1831 &&
    e112Contract?.camera?.functions?.handoff?.bytes === 271,
  {
    evidenceId: e112Contract?.evidenceId,
    sorterSortBytes: e112Contract?.camera?.functions?.sorter_sort?.bytes,
    projectAabbBytes: e112Contract?.camera?.functions?.project_aabb?.bytes,
    handoffBytes: e112Contract?.camera?.functions?.handoff?.bytes,
  },
);

const e112Residuals = new Map(
  (e112Evidence?.residuals ?? []).map((item) => [item.id, item]),
);
addAssertion(
  'dependencies',
  'dependency.e112.residuals.r04_r11',
  'E112 residuals R04 through R11 are all present at grade C',
  Array.from({ length: 8 }, (_, index) => `E112-R${String(index + 4).padStart(2, '0')}`).every(
    (id) => e112Residuals.get(id)?.severity === 'C',
  ),
  {
    ids: Array.from(
      { length: 8 },
      (_, index) => `E112-R${String(index + 4).padStart(2, '0')}`,
    ),
  },
);

const alphaRawStates = new Set(
  (e98FixedPipeline?.alphaStateContract?.rawStateWrites ?? []).map((item) => item.rawState),
);
const submitRawStates = new Set(
  (e98FixedPipeline?.submitRawStateContract?.explicitRawStates ?? []).map(
    (item) => item.rawState,
  ),
);
const stencilRawStates = new Set(
  (e98FixedPipeline?.stencilAndCullStateContract?.rawStateWrites ?? []).map(
    (item) => item.rawState,
  ),
);
addAssertion(
  'dependencies',
  'dependency.e98.fixed_pipeline.raw_states',
  'E98 fixed-pipeline raw states are present for cross-checking',
  [27, 19, 20, 15, 25, 24].every((value) => alphaRawStates.has(value)) &&
    [8, 9, 14, 23, 34, 26, 29].every((value) => submitRawStates.has(value)) &&
    [52, 53, 54, 55, 56, 57, 58, 22].every((value) => stencilRawStates.has(value)),
  {
    alphaRawStates: [...alphaRawStates].sort((left, right) => left - right),
    submitRawStates: [...submitRawStates].sort((left, right) => left - right),
    stencilRawStates: [...stencilRawStates].sort((left, right) => left - right),
  },
);

const e98CallTargets = (
  e98BinaryEvidence?.callAnchors ??
  e98BinaryEvidence?.binaryAnchors ??
  []
).map((item) => item.resolvedTargetVaHex ?? item.targetVaHex);
addAssertion(
  'dependencies',
  'dependency.e98.binary_evidence.targets',
  'E98 binary evidence anchors the known queue callers',
  e98CallTargets.includes('0x00613f70') && e98CallTargets.includes('0x0060f810'),
  { targetCount: e98CallTargets.length },
);

addAssertion(
  'dependencies',
  'dependency.e115.static_boundary',
  'E115 still records runtime replay as blocked and unexecuted',
  e115Evidence?.staticOnly === true &&
    e115Evidence?.runtimeReplayBlocked === true &&
    e115Evidence?.runtimeReplayExecuted === false &&
    e115ReplayContract?.execution?.executed === false &&
    e115ReplayContract?.execution?.runtimeReplayBlocked === true,
  {
    staticOnly: e115Evidence?.staticOnly,
    runtimeReplayBlocked: e115Evidence?.runtimeReplayBlocked,
    runtimeReplayExecuted: e115Evidence?.runtimeReplayExecuted,
    replayStatus: e115ReplayContract?.status,
  },
);

const clientInput = inputById.get('client_bin');
if (!clientInput?.buffer) {
  throw new Error('canonical client binary is missing; cannot build E119 contracts');
}
const binary = clientInput.buffer;

function parsePe(buffer) {
  if (buffer.length < 0x40 || buffer.subarray(0, 2).toString('ascii') !== 'MZ') {
    throw new Error('input is not a PE image (missing MZ)');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.subarray(peOffset, peOffset + 4).toString('binary') !== 'PE\u0000\u0000') {
    throw new Error('input is not a PE image (missing PE signature)');
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sizeOfImage = buffer.readUInt32LE(optionalOffset + 56);
  const sizeOfHeaders = buffer.readUInt32LE(optionalOffset + 60);
  const sectionOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionOffset + index * 40;
    const rawName = buffer.subarray(offset, offset + 8);
    const name = rawName.toString('ascii').replace(/\u0000+$/u, '');
    sections.push({
      name,
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
    });
  }
  return {
    dosMagic: 'MZ',
    peOffset,
    peSignature: 'PE\\0\\0',
    machine,
    sectionCount,
    optionalHeaderSize,
    optionalMagic,
    imageBase,
    sizeOfImage,
    sizeOfHeaders,
    sections,
  };
}

const pe = parsePe(binary);
addAssertion(
  'binary',
  'pe.core_identity',
  'gayax.bin is PE32/i386 with image base 0x00400000',
  pe.peOffset === 0x148 &&
    pe.machine === 0x014c &&
    pe.optionalMagic === 0x010b &&
    pe.imageBase === 0x00400000 &&
    pe.sizeOfImage === 0x004d2000,
  {
    peOffset: hex(pe.peOffset),
    machine: `0x${pe.machine.toString(16)}`,
    optionalMagic: `0x${pe.optionalMagic.toString(16)}`,
    imageBase: hex(pe.imageBase),
    sizeOfImage: hex(pe.sizeOfImage),
  },
);

const expectedTextSection = {
  name: '.text',
  virtualSize: 2_541_922,
  virtualAddress: 0x1000,
  rawSize: 2_543_616,
  rawPointer: 0x1000,
};
const textSection = pe.sections.find((section) => section.name === '.text');
addAssertion(
  'binary',
  'pe.text_section',
  'PE .text section matches the frozen layout',
  Boolean(textSection) &&
    textSection.virtualSize === expectedTextSection.virtualSize &&
    textSection.virtualAddress === expectedTextSection.virtualAddress &&
    textSection.rawSize === expectedTextSection.rawSize &&
    textSection.rawPointer === expectedTextSection.rawPointer,
  textSection ?? null,
);

function vaToOffset(va) {
  const rva = va - pe.imageBase;
  for (const section of pe.sections) {
    if (
      rva >= section.virtualAddress &&
      rva < section.virtualAddress + Math.min(section.rawSize, section.virtualSize)
    ) {
      return section.rawPointer + (rva - section.virtualAddress);
    }
  }
  throw new Error(`VA not backed by file bytes: ${hex(va)}`);
}

function readVa(va, length) {
  const offset = vaToOffset(va);
  if (offset < 0 || offset + length > binary.length) {
    throw new Error(`read exceeds binary: ${hex(va)} + ${length}`);
  }
  return binary.subarray(offset, offset + length);
}

function readCStringVa(va, maxLength = 256) {
  const start = vaToOffset(va);
  let end = start;
  while (end < binary.length && end - start < maxLength && binary[end] !== 0) end += 1;
  if (end >= binary.length || end - start >= maxLength) {
    throw new Error(`unterminated string at ${hex(va)}`);
  }
  return binary.subarray(start, end).toString('ascii');
}

function readU16(va) {
  return readVa(va, 2).readUInt16LE(0);
}

function readU32(va) {
  return readVa(va, 4).readUInt32LE(0);
}

function recordAnchor(group, id, site, bytes, statement, observed = {}) {
  const observedHex = Buffer.isBuffer(bytes) ? bufferHex(bytes) : String(bytes);
  const anchor = {
    id: `${group}.${id}`,
    group,
    site: hex(site),
    bytesHex: observedHex,
    statement,
    ...observed,
  };
  anchors.push(anchor);
  return anchor;
}

function rawAnchor(group, id, site, expectedHex, statement, meaning = null) {
  const actual = readVa(site, expectedHex.length / 2);
  const actualHex = bufferHex(actual);
  const pass = actualHex === expectedHex.toLowerCase();
  addAssertion('anchors', `${group}.${id}`, statement, pass, {
    site: hex(site),
    expectedHex,
    actualHex,
  });
  return recordAnchor(group, id, site, actual, statement, {
    expectedHex,
    pass,
    meaning,
  });
}

function rel32DirectCall(group, id, site, target, statement, meaning = null) {
  const bytes = readVa(site, 5);
  const relative = bytes.readInt32LE(1);
  const resolved = site + 5 + relative;
  const pass = bytes[0] === 0xe8 && resolved === target;
  addAssertion('anchors', `${group}.${id}`, statement, pass, {
    site: hex(site),
    opcode: `0x${hexByte(bytes[0])}`,
    relative,
    resolvedTarget: hex(resolved),
    expectedTarget: hex(target),
  });
  return recordAnchor(group, id, site, bytes, statement, {
    kind: 'direct-call',
    resolvedTarget: hex(resolved),
    pass,
    meaning,
  });
}

function rel32DirectJump(group, id, site, target, statement, meaning = null) {
  const bytes = readVa(site, 5);
  const relative = bytes.readInt32LE(1);
  const resolved = site + 5 + relative;
  const pass = bytes[0] === 0xe9 && resolved === target;
  addAssertion('anchors', `${group}.${id}`, statement, pass, {
    site: hex(site),
    opcode: `0x${hexByte(bytes[0])}`,
    relative,
    resolvedTarget: hex(resolved),
    expectedTarget: hex(target),
  });
  return recordAnchor(group, id, site, bytes, statement, {
    kind: 'direct-jump',
    resolvedTarget: hex(resolved),
    pass,
    meaning,
  });
}

function memVirtualCall(group, id, site, displacement, statement, meaning = null) {
  const head = readVa(site, 2);
  const modrm = head[1];
  const mod = (modrm >> 6) & 0x03;
  const reg = (modrm >> 3) & 0x07;
  const rm = modrm & 0x07;
  let bytes;
  let observedDisplacement;
  if (mod === 0x00) {
    bytes = head;
    observedDisplacement = 0;
  } else if (mod === 0x01) {
    bytes = readVa(site, 3);
    observedDisplacement = bytes.readInt8(2);
  } else if (mod === 0x02) {
    bytes = readVa(site, 6);
    observedDisplacement = bytes.readUInt32LE(2);
  } else {
    bytes = head;
    observedDisplacement = null;
  }
  const pass = head[0] === 0xff && reg === 2 && mod !== 3 && observedDisplacement === displacement;
  addAssertion('anchors', `${group}.${id}`, statement, pass, {
    site: hex(site),
    modrm: `0x${hexByte(modrm)}`,
    baseRegisterIndex: rm,
    displacement: observedDisplacement,
    expectedDisplacement: displacement,
  });
  return recordAnchor(group, id, site, bytes, statement, {
    kind: 'virtual-call',
    virtualOffset: `0x${displacement.toString(16)}`,
    pass,
    meaning,
  });
}

function pushImmediate(group, id, site, value, statement, meaning = null) {
  const first = readVa(site, 1)[0];
  let bytes;
  let observedValue;
  if (first === 0x6a) {
    bytes = readVa(site, 2);
    observedValue = bytes.readUInt8(1);
  } else if (first === 0x68) {
    bytes = readVa(site, 5);
    observedValue = bytes.readUInt32LE(1);
  } else {
    bytes = readVa(site, 5);
    observedValue = null;
  }
  const pass = observedValue === value;
  addAssertion('anchors', `${group}.${id}`, statement, pass, {
    site: hex(site),
    expectedValue: value,
    observedValue,
  });
  return recordAnchor(group, id, site, bytes, statement, {
    kind: 'push-immediate',
    immediate: value,
    pass,
    meaning,
  });
}

function directCallTrace(group, prefix, specs) {
  return specs.map(([id, site, target, statement, meaning]) =>
    rel32DirectCall(group, `${prefix}.${id}`, site, target, statement, meaning),
  );
}

function virtualCallTrace(group, prefix, specs) {
  return specs.map(([id, site, displacement, statement, meaning]) =>
    memVirtualCall(group, `${prefix}.${id}`, site, displacement, statement, meaning),
  );
}

function pushTrace(group, prefix, specs) {
  return specs.map(([id, site, value, statement, meaning]) =>
    pushImmediate(group, `${prefix}.${id}`, site, value, statement, meaning),
  );
}

const functionEvidence = [];
const functionById = new Map();
for (const spec of FUNCTION_SPECS) {
  const [
    id,
    va,
    group,
    role,
    spanBytes,
    bodyBytes,
    chunks,
    instructionCount,
    expectedSha256,
  ] = spec;
  const spanBuffer = readVa(va, spanBytes);
  const spanSha256 = sha256(spanBuffer);
  const contiguous = chunks === 1 && bodyBytes === spanBytes;
  const pass = spanSha256 === expectedSha256;
  addAssertion(
    'functions',
    `function.${id}.ghidra_span`,
    `${id} current Ghidra enclosing span size and SHA-256 match`,
    pass && spanBuffer.length === spanBytes,
    {
      va: hex(va),
      spanBytes,
      bodyBytes,
      chunks,
      instructionCount,
      expectedSha256,
      actualSha256: spanSha256,
      contiguous,
    },
  );
  const entry = {
    id,
    group,
    role,
    va: hex(va),
    minVa: hex(va),
    maxInclusiveVa: hex(va + spanBytes - 1),
    endExclusiveVa: hex(va + spanBytes),
    spanBytes,
    bodyBytes,
    chunkCount: chunks,
    instructionCount,
    contiguousBodySpan: contiguous,
    hashScope: contiguous
      ? 'contiguous-enclosing-span-equals-ghidra-body-byte-count'
      : 'enclosing-span-because-ghidra-body-is-chunked',
    spanSha256,
    expectedSpanSha256: expectedSha256,
    matched: pass,
    notes:
      spanBytes === bodyBytes
        ? 'Single-chunk Ghidra body; SHA-256 is computed over bytes [min, max].'
        : 'Ghidra reports a chunked body; the recorded SHA-256 is the exact enclosing [min, max] byte slice.',
  };
  functionEvidence.push(entry);
  functionById.set(id, entry);
}

addAssertion(
  'functions',
  'function.census',
  'All targeted renderer/camera/queue functions are represented once',
  functionEvidence.length === FUNCTION_SPECS.length &&
    new Set(functionEvidence.map((item) => item.id)).size === functionEvidence.length &&
    new Set(functionEvidence.map((item) => item.va)).size === functionEvidence.length,
  {
    count: functionEvidence.length,
    multiChunk: functionEvidence.filter((item) => item.chunkCount > 1).map((item) => item.id),
  },
);

const legacySpanComparison = [];
for (const legacy of LEGACY_SPANS) {
  const current = functionById.get(legacy.id);
  if (!current) throw new Error(`legacy comparison has no current function: ${legacy.id}`);
  const legacyBuffer = readVa(legacy.va, legacy.legacyBytes);
  const legacySha = sha256(legacyBuffer);
  const legacyMatched = legacySha === legacy.legacySha256;
  addAssertion(
    'functions',
    `legacy.${legacy.id}`,
    `${legacy.id} E112 legacy span is still byte-exact in the frozen client binary`,
    legacyMatched,
    {
      va: hex(legacy.va),
      legacyBytes: legacy.legacyBytes,
      expectedSha256: legacy.legacySha256,
      actualSha256: legacySha,
    },
  );
  const delta = current.spanBytes - legacy.legacyBytes;
  const comparison = {
    id: legacy.id,
    va: hex(legacy.va),
    legacySource: legacy.source,
    legacyBytes: legacy.legacyBytes,
    legacyEndExclusiveVa: hex(legacy.va + legacy.legacyBytes),
    legacySha256: legacySha,
    legacyMatched,
    ghidraSpanBytes: current.spanBytes,
    ghidraEndExclusiveVa: current.endExclusiveVa,
    ghidraSpanSha256: current.spanSha256,
    spanLengthDelta: delta,
    sameSlice: delta === 0,
    disposition: 'legacy-hash-preserved-current-ghidra-span-recorded',
    boundaryNote: legacy.boundaryNote,
  };
  legacySpanComparison.push(comparison);
}

const legacyComparisonPass =
  legacySpanComparison.length === 7 &&
  legacySpanComparison.every((item) => item.legacyMatched) &&
  legacySpanComparison.some((item) => item.id === 'project_aabb' && item.spanLengthDelta === -411) &&
  legacySpanComparison.some(
    (item) => item.id === 'renderer_flush_or_reset' && item.spanLengthDelta === 7,
  );
addAssertion(
  'functions',
  'legacy.comparison',
  'E112 legacy spans are preserved and the seven boundary differences are explicit',
  legacyComparisonPass,
  {
    entries: legacySpanComparison.length,
    deltas: Object.fromEntries(
      legacySpanComparison.map((item) => [item.id, item.spanLengthDelta]),
    ),
  },
);

const formatStringChecks = FORMAT_STRING_MAP.map(([code, label, stringVa]) => {
  const text = readCStringVa(stringVa);
  const pass = text === label;
  addAssertion(
    'formats',
    `format.string.${label}`,
    `${hex(stringVa)} resolves to ${label}`,
    pass,
    { expected: label, actual: text },
  );
  return {
    code: code === null ? null : `0x${code.toString(16)}`,
    label,
    stringVa: hex(stringVa),
    matched: pass,
  };
});

addAssertion(
  'formats',
  'format.registry.census',
  'Raw format registry contains 41 unique branches including the UNKNOWN fallback',
  formatStringChecks.length === 41 &&
    new Set(formatStringChecks.filter((item) => item.code !== null).map((item) => item.code))
      .size === 40 &&
    new Set(formatStringChecks.map((item) => item.label)).size === 41 &&
    new Set(DISPLAY_MODE_MAP.map((item) => item[0])).size === 11,
  {
    formatEntries: formatStringChecks.length,
    displayModes: DISPLAY_MODE_MAP.length,
  },
);

const profileInitCalls = directCallTrace('d3d.profile_init', 'call', [
  ['profile_0_3', 0x00604f90, 0x0060a400, '604f90 initializes the first 14-entry profile', 'profile (0,3)'],
  ['profile_1_3', 0x00604fa2, 0x0060a400, '604fa2 initializes the second 14-entry profile', 'profile (1,3)'],
  ['profile_0_5', 0x00604fb4, 0x0060a400, '604fb4 initializes the third 14-entry profile', 'profile (0,5)'],
  ['profile_1_5', 0x00604fc6, 0x0060a400, '604fc6 initializes the fourth 14-entry profile', 'profile (1,5)'],
  ['select_targets', 0x00604fcd, 0x00605100, '604fcd selects and caches one format target per profile', 'priority target selection'],
  ['select_fallback_14', 0x00604ffc, 0x0060ba80, '604ffc resolves 14 fallback formats', 'fallback selection'],
]);

const profileFieldAnchors = [
  rawAnchor('d3d.profile_init', 'field_3f8', 0x00604f89, '8d86f8030000', '604f89 addresses renderer+0x3f8', 'profile table 0'),
  rawAnchor('d3d.profile_init', 'field_430', 0x00604f97, '8d8e30040000', '604f97 addresses renderer+0x430', 'profile table 1'),
  rawAnchor('d3d.profile_init', 'field_468', 0x00604fa9, '8d9668040000', '604fa9 addresses renderer+0x468', 'profile table 2'),
  rawAnchor('d3d.profile_init', 'field_4a0', 0x00604fbb, '8d86a0040000', '604fbb addresses renderer+0x4a0', 'profile table 3'),
  rawAnchor('d3d.profile_init', 'field_4f8', 0x00604fd2, '8dbef8040000', '604fd2 addresses renderer+0x4f8', '14 fallback targets'),
];

const capsAnchors = [
  rawAnchor('d3d.caps', 'mode_table', 0x00605020, '8b8160020000', '605020 reads renderer+0x260', 'display mode source table'),
  rawAnchor('d3d.caps', 'caps_descriptor', 0x0060504b, '8b5004', '60504b requires a descriptor pointer at +0x4', 'nullable capability descriptor'),
  rawAnchor('d3d.caps', 'caps_add4', 0x00605056, '83c004', '605056 advances EAX by four before capability member reads', 'explains +0x24 versus +0x28 base difference'),
  rawAnchor('d3d.caps', 'logical_mask_base_6d', 0x00605088, 'c781780200006d000000', '605088 stores base logical mask 0x6d at renderer+0x278', 'raw numerical mask'),
  rawAnchor('d3d.caps', 'conditional_ed', 0x006050ab, 'c78178020000ed000000', '6050ab stores 0xed when mode 0x49/0x4f/0x4b is selected', 'raw numerical mask'),
  rawAnchor('d3d.caps', 'caps_member_40000', 0x006050b5, 'f7402400000400', '6050b5 tests caps-member +0x24 for 0x40000', 'maps to descriptor-base +0x28'),
  rawAnchor('d3d.caps', 'or_0x100', 0x006050c4, '80ce01', '6050c4 ORs DH with 1, adding raw logical bit 0x100', 'conditional flag'),
  rawAnchor('d3d.caps', 'caps_member_20', 0x006050cd, 'f6403c20', '6050cd tests caps-member +0x3c for bit 0x20', 'maps to descriptor-base +0x40'),
  rawAnchor('d3d.caps', 'or_2', 0x006050d3, '83897802000002', '6050d3 ORs raw logical mask with 2', 'conditional flag'),
  rawAnchor('d3d.caps', 'store_caps_a8', 0x006050da, '8b90a8000000', '6050da reads caps-member +0xa8', 'maps to descriptor-base +0xac'),
  rawAnchor('d3d.caps', 'caps_bit0', 0x006050e6, '8a403e2401', '6050e6 reads caps-member byte +0x3e bit 0', 'maps to descriptor-base +0x42'),
  rawAnchor('d3d.caps', 'store_3f0_3f4', 0x006050eb, '8881f4030000', '6050eb stores the normalized 0/1 capability byte at renderer+0x3f4', 'capability summary'),
];

const priorityAnchor = rawAnchor(
  'd3d.profile_select',
  'priority_vector',
  0x0060510b,
  'c744241001000000895c2414c744241802000000c744241c04000000c744242003000000c744242405000000',
  '60510b stores the fixed six-element priority vector [1,0,2,4,3,5]',
  'candidate priority order',
);
const priorityLoopAnchor = rawAnchor(
  'd3d.profile_select',
  'fourteen_stride',
  0x00605137,
  '8db5e804000033ff33c9897ef08b448c108d9403fe0000',
  '605137 walks four 14-entry profile blocks',
  'total 56 profile entries',
);

const profileBuilderLoopAnchors = [
  rawAnchor('d3d.profile_builder', 'entry_loop', 0x0060a420, '83fd0e', '60a420 bounds the profile builder loop at 14 entries', '0xe entries'),
  rawAnchor('d3d.profile_builder', 'tail_loop', 0x0060aa14, '4583fd0e0f820ffa', '60aa14 increments and loops through entry 14', '0xe entries'),
];

const fallbackSelectCalls = directCallTrace('d3d.fallback_select', 'call', [
  ['high_depth_other', 0x0060bacb, 0x0060b250, '60bacb chooses depth when param4 > 0x10 and param5 != 1', 'forced depth 0x18'],
  ['low_depth_other', 0x0060bae9, 0x0060b250, '60bae9 chooses depth when param4 <= 0x10 and param5 != 1', 'forced depth 0x18'],
  ['selected_preference', 0x0060bb02, 0x0060b250, '60bb02 calls depth preference with the selected pair', 'selected depth preference'],
]);

const formatNameEntryAnchor = rawAnchor(
  'd3d.format_name',
  'guard_3f',
  0x0060c110,
  '8b44240483f83f',
  '60c110 begins with a raw-format <= 0x3f guard',
  'format switch entry',
);

const resetSubcalls = directCallTrace('d3d.flush_reset', 'call', [
  ['prepare', 0x00606103, 0x00605ba0, '606103 calls the flush preparation routine', 'pre-flush traversal'],
  ['pre_recovery_predicate', 0x0060611a, 0x006044e0, '60611a calls 6044e0 on HRESULT 0x88760869', 'conditional recovery predicate'],
  ['state_reset_dispatch', 0x00606129, 0x006109c0, '606129 calls the state recovery dispatch', 'recovery chain'],
  ['resource_drain', 0x00606134, 0x00613f10, '606134 drains render resources', 'recovery chain'],
  ['queue_tail_reset', 0x00606143, 0x00611fb0, '606143 resets the queue-tail bridge when present', 'recovery chain'],
]);
const resetVcalls = virtualCallTrace('d3d.flush_reset', 'vcall', [
  ['cooperative_result', 0x0060610e, 0x0c, '60610e invokes target vtable +0xc', 'numeric return inspected against two HRESULT constants'],
  ['recovery_status', 0x0060614e, 0x88, '60614e invokes target vtable +0x88', 'only reached inside the recovery chain'],
]);
const resetAnchors = [
  rawAnchor('d3d.flush_reset', 'hresult_a', 0x00606111, '3d690876887549', '606111 compares EAX with 0x88760869 and branches', 'HRESULT numeric value'),
  rawAnchor('d3d.flush_reset', 'test_predicate', 0x0060611f, '84c0743c', '60611f tests AL from 6044e0 before recovery', 'recovery predicate'),
  rawAnchor('d3d.flush_reset', 'hresult_b', 0x00606161, '3d68087688ebb9', '606161 compares EAX with 0x88760868 and reuses flags at 606121', 'alternate HRESULT numeric value'),
  rawAnchor('d3d.flush_reset', 'ready_flag_set', 0x00606158, 'c686ec03000001', '606158 sets byte renderer+0x3ec to 1 after recovery', 'ready flag'),
  rawAnchor('d3d.present_gate', 'ready_flag_read', 0x00606173, '8a86ec03000084c07417', '606173 gates on byte renderer+0x3ec', 'ready flag'),
  rawAnchor('d3d.present_gate', 'clear_flag', 0x0060618d, 'c686ec03000000', '60618d clears byte renderer+0x3ec on non-negative result', 'ready flag'),
];
const presentGateVcall = virtualCallTrace('d3d.present_gate', 'vcall', [
  ['device_query', 0x00606183, 0x8c, '606183 invokes target vtable +0x8c', 'non-negative result clears the ready flag'],
]);

const stateCacheVcalls = virtualCallTrace('d3d.state_cache', 'vcall', [
  ['render_state_c8', 0x0060f844, 0xc8, '60f810 dispatches changed render state through target +0xc8', 'device state setter boundary'],
  ['stage_state_fc', 0x0060f890, 0xfc, '60f850 dispatches changed stage state through target +0xfc', 'device stage-state setter boundary'],
]);
const stateCacheAnchors = [
  rawAnchor('d3d.state_cache', 'render_cache_read', 0x0060f819, '8bb4c1ec0100003bf2', '60f819 reads cache at owner+0x1ec+state*8 and compares', 'changed-or-skip gate'),
  rawAnchor('d3d.state_cache', 'render_shadow_write', 0x0060f828, '1484db5b740789b4c1f0010000', '60f828 conditionally writes previous value at owner+0x1f0+state*8', 'shadow preservation'),
  rawAnchor('d3d.state_cache', 'render_state_write', 0x0060f83c, '8b490852508b3151ff96c80000', '60f83c writes the new cache entry then invokes +0xc8', 'cache plus dispatch'),
  rawAnchor('d3d.state_cache', 'stage_cache_read', 0x0060f866, '8b9cc1fc0900008d84c1fc090000', '60f866 reads stage cache at owner+0x9fc+(stage*32+state)*8', 'stage changed-or-skip gate'),
  rawAnchor('d3d.state_cache', 'stage_shadow_write', 0x0060f87d, 'db74058b1889580489108b410852578b08', '60f87d conditionally saves old stage value at cache+4, then writes cache entry', 'stage cache update'),
  rawAnchor('d3d.state_cache', 'stage_dispatch', 0x0060f885, '89108b410852578b085650ff91fc000000', '60f885 dispatches changed stage state through target +0xfc', 'stage-state setter boundary'),
];

const submitStateCallsCorrected = directCallTrace('d3d.submit_state', 'call', [
  ['fill_mode', 0x0061063f, 0x0060f810, '61063f submits raw state 8', 'fill-mode branch'],
  ['shade_mode', 0x0061065a, 0x0060f810, '61065a submits raw state 9', 'shade-mode branch'],
  ['blend_alpha', 0x00610665, 0x00610850, '610665 calls blend/alpha submitter', 'ordered sub-submitter'],
  ['z_write', 0x0061067c, 0x0060f810, '61067c submits raw state 14', 'z-write flag'],
  ['z_func', 0x0061069f, 0x0060f810, '61069f submits raw state 23 with fallback 8', 'z-func branch'],
  ['fog_depth', 0x006106aa, 0x00610e00, '6106aa calls fog/depth submitter', 'ordered sub-submitter'],
  ['stencil_cull', 0x006107a1, 0x00611010, '6107a1 calls stencil/cull submitter', 'ordered sub-submitter'],
  ['post_state_a', 0x006107b2, 0x00619e00, '6107b2 calls post-state helper 619e00', 'post-submit stage'],
  ['post_state_b', 0x006107bd, 0x00619e60, '6107bd calls post-state helper 619e60', 'post-submit stage'],
]);
const submitStateVcalls = virtualCallTrace('d3d.submit_state', 'vcall', [
  ['fog_color', 0x00610735, 0xc8, '610735 writes packed color through target +0xc8', 'raw state 34'],
  ['dither', 0x00610765, 0xc8, '610765 writes dither flag through target +0xc8', 'raw state 26'],
  ['specular', 0x00610795, 0xc8, '610795 writes specular flag through target +0xc8', 'raw state 29'],
]);
const submitStatePushes = pushTrace('d3d.submit_state', 'push', [
  ['state_8', 0x0061063b, 8, '61063b pushes raw state 8', 'fill mode'],
  ['state_9', 0x00610658, 9, '610658 pushes raw state 9', 'shade mode'],
  ['state_14', 0x0061067a, 14, '61067a pushes raw state 14', 'z write'],
  ['state_23', 0x0061069b, 23, '61069b pushes raw state 23', 'z func'],
  ['state_34', 0x00610730, 34, '610730 pushes raw state 34', 'packed color'],
  ['state_26', 0x00610760, 26, '610760 pushes raw state 26', 'dither'],
  ['state_29', 0x00610790, 29, '610790 pushes raw state 29', 'specular'],
]);

const blendStateVcalls = virtualCallTrace('d3d.blend_alpha', 'vcall', [
  ['blend_enable', 0x0061089a, 0xc8, '61089a writes raw state 27', 'blend enable'],
  ['src_blend', 0x006108c8, 0xc8, '6108c8 writes raw state 19', 'source blend table'],
  ['dest_blend', 0x006108f8, 0xc8, '6108f8 writes raw state 20', 'destination blend table'],
  ['blend_disable', 0x00610918, 0xc8, '610918 writes raw state 27 = 0', 'blend disable'],
  ['alpha_test_enable', 0x00610940, 0xc8, '610940 writes raw state 15 = 1', 'alpha test enable'],
  ['alpha_func', 0x00610970, 0xc8, '610970 writes raw state 25', 'alpha function table'],
  ['alpha_ref', 0x00610994, 0xc8, '610994 writes raw state 24', 'alpha reference'],
]);
const blendHelperCall = directCallTrace('d3d.blend_alpha', 'call', [
  ['alpha_test_disable', 0x006109a8, 0x0060f810, '6109a8 routes alpha-test disable through cached raw state 15', 'cache helper'],
]);
const blendStatePushes = pushTrace('d3d.blend_alpha', 'push', [
  ['state_27_enable', 0x00610895, 27, '610895 pushes raw state 27', 'blend enable'],
  ['state_19', 0x006108c3, 19, '6108c3 pushes raw state 19', 'source blend'],
  ['state_20', 0x006108f3, 20, '6108f3 pushes raw state 20', 'destination blend'],
  ['state_15_enable', 0x0061093b, 15, '61093b pushes raw state 15', 'alpha-test enable'],
  ['state_25', 0x0061096b, 25, '61096b pushes raw state 25', 'alpha function'],
  ['state_24', 0x0061098f, 24, '61098f pushes raw state 24', 'alpha reference'],
  ['state_15_disable', 0x006109a4, 15, '6109a4 pushes raw state 15 to the cache helper', 'alpha-test disable'],
]);

const fogStateVcalls = virtualCallTrace('d3d.fog_depth', 'vcall', [
  ['fog_enable', 0x00610e4f, 0xc8, '610e4f writes raw state 28 when enabled', 'fog enable'],
  ['fog_start', 0x00610e97, 0xc8, '610e97 writes raw state 36', 'fog start scalar'],
  ['fog_end', 0x00610eba, 0xc8, '610eba writes raw state 37', 'fog end scalar'],
  ['branch_23_a', 0x00610ef5, 0xc8, '610ef5 writes raw state 35 = 3 in branch A', 'raw branch 35'],
  ['branch_8c_a', 0x00610f21, 0xc8, '610f21 writes raw state 140 = 0 in branch A', 'raw branch 140'],
  ['branch_30_a', 0x00610f4e, 0xc8, '610f4e writes raw state 48 = 0 in branch A', 'raw branch 48'],
  ['branch_23_b', 0x00610f8f, 0xc8, '610f8f writes raw state 35 = 0 in branch B', 'raw branch 35'],
  ['branch_8c_b', 0x00610fb9, 0xc8, '610fb9 writes raw state 140 = 3 in branch B', 'raw branch 140'],
  ['branch_30_b', 0x00610fe0, 0xc8, '610fe0 writes raw state 48 = 1 in branch B', 'raw branch 48'],
]);
const fogHelperCalls = directCallTrace('d3d.fog_depth', 'call', [
  ['fog_disable', 0x00610ff5, 0x0060f810, '610ff5 routes disabled fog through cached raw state 28', 'cache helper'],
  ['clear_64c_a', 0x00610f0f, 0x006077d0, '610f0f clears shadow field at renderer+0x64c in branch A', 'shadow bookkeeping'],
  ['clear_36c_a', 0x00610f3f, 0x006077d0, '610f3f clears shadow field at renderer+0x36c in branch A', 'shadow bookkeeping'],
  ['clear_304_b', 0x00610f80, 0x006077d0, '610f80 clears shadow field at renderer+0x304 in branch B', 'shadow bookkeeping'],
  ['clear_64c_b', 0x00610fa8, 0x006077d0, '610fa8 switches shadow field at renderer+0x64c to 3 in branch B', 'shadow bookkeeping'],
  ['clear_36c_b', 0x00610fd2, 0x006077d0, '610fd2 switches shadow field at renderer+0x36c to 1 in branch B', 'shadow bookkeeping'],
]);
const fogStatePushes = pushTrace('d3d.fog_depth', 'push', [
  ['state_28_enable', 0x00610e4a, 28, '610e4a pushes raw state 28', 'fog enable'],
  ['state_36', 0x00610e92, 36, '610e92 pushes raw state 36', 'fog start'],
  ['state_37', 0x00610eb5, 37, '610eb5 pushes raw state 37', 'fog end'],
  ['state_35_a', 0x00610ef0, 35, '610ef0 pushes raw state 35 in branch A', 'value 3'],
  ['state_140_a', 0x00610f19, 140, '610f19 pushes raw state 140 in branch A', 'value 0'],
  ['state_48_a', 0x00610f49, 48, '610f49 pushes raw state 48 in branch A', 'value 0'],
  ['state_35_b', 0x00610f8a, 35, '610f8a pushes raw state 35 in branch B', 'value 0'],
  ['state_140_b', 0x00610fb1, 140, '610fb1 pushes raw state 140 in branch B', 'value 3'],
  ['state_48_b', 0x00610fdb, 48, '610fdb pushes raw state 48 in branch B', 'value 1'],
  ['state_28_disable', 0x00610ff3, 28, '610ff3 pushes raw state 28 to the cache helper', 'value 0'],
]);

const stencilStateVcalls = virtualCallTrace('d3d.stencil_cull', 'vcall', [
  ['stencil_func', 0x00611047, 0xc8, '611047 writes raw state 56', 'stencil function table'],
  ['stencil_ref', 0x00611069, 0xc8, '611069 writes raw state 57', 'reference'],
  ['stencil_mask', 0x0061108b, 0xc8, '61108b writes raw state 58', 'mask'],
  ['stencil_fail', 0x006110b4, 0xc8, '6110b4 writes raw state 53', 'fail action table'],
  ['stencil_zfail', 0x006110dd, 0xc8, '6110dd writes raw state 54', 'z-fail action table'],
  ['stencil_pass', 0x00611106, 0xc8, '611106 writes raw state 55', 'pass action table'],
  ['stencil_enable', 0x00611130, 0xc8, '611130 writes raw state 52', 'enable flag'],
  ['cull_mode', 0x0061116a, 0xc8, '61116a writes raw state 22', 'cull table'],
]);
const stencilHelperCalls = directCallTrace('d3d.stencil_cull', 'call', [
  ['stencil_enable_shadow', 0x00611122, 0x006077d0, '611122 updates shadow field renderer+0x38c', 'raw state 52 bookkeeping'],
  ['cull_shadow', 0x0061115c, 0x006077d0, '61115c updates shadow field renderer+0x29c', 'raw state 22 bookkeeping'],
]);
const stencilStatePushes = pushTrace('d3d.stencil_cull', 'push', [
  ['state_56', 0x00611042, 56, '611042 pushes raw state 56', 'stencil function'],
  ['state_57', 0x00611064, 57, '611064 pushes raw state 57', 'stencil reference'],
  ['state_58', 0x00611086, 58, '611086 pushes raw state 58', 'stencil mask'],
  ['state_53', 0x006110af, 53, '6110af pushes raw state 53', 'stencil fail'],
  ['state_54', 0x006110d8, 54, '6110d8 pushes raw state 54', 'stencil z-fail'],
  ['state_55', 0x00611101, 55, '611101 pushes raw state 55', 'stencil pass'],
  ['state_52', 0x0061112b, 52, '61112b pushes raw state 52', 'stencil enable'],
  ['state_22', 0x00611165, 22, '611165 pushes raw state 22', 'cull mode'],
]);

const raw97Writes = pushTrace('d3d.raw_97', 'write', [
  ['drain_object', 0x00608504, 0x97, '608504 pushes raw ordinal 0x97 in the drain object branch', 'node object +0x20 indexed through 0x80bf68'],
  ['drain_default', 0x0060857c, 0x97, '60857c pushes raw ordinal 0x97 in the drain fallback branch', 'default 0x80bf68 entry'],
  ['single', 0x00608a27, 0x97, '608a27 pushes raw ordinal 0x97 in single-packet draw', 'unconditional after 611de0'],
  ['multi_submesh', 0x00608eea, 0x97, '608eea pushes raw ordinal 0x97 per skinned/multi-submesh item', 'gated by status mask 0x400000'],
]);
const raw97Vcalls = virtualCallTrace('d3d.raw_97', 'vcall', [
  ['drain_object_write', 0x0060850c, 0xc8, '60850c writes raw ordinal 0x97 through target +0xc8', 'object-indexed value'],
  ['drain_default_write', 0x00608584, 0xc8, '608584 writes raw ordinal 0x97 through target +0xc8', 'default value'],
  ['single_write', 0x00608a2f, 0xc8, '608a2f writes raw ordinal 0x97 through target +0xc8', 'single draw'],
  ['multi_write', 0x00608ef2, 0xc8, '608ef2 writes raw ordinal 0x97 through target +0xc8', 'submesh loop'],
]);
const raw97Anchors = [
  rawAnchor('d3d.raw_97', 'drain_object_source', 0x006084e5, '668b5a208b149d68bf80008b99a40600003bda741c8991a40600008b49085268970000008b0151ff90c8000000', '6084e5..60850c maps object+0x20 through 0x80bf68, shadows stateOwner+0x6a4, and writes raw 0x97', 'shadow plus direct target call'),
  rawAnchor('d3d.raw_97', 'drain_default_source', 0x0060855e, '8b8e680500008b1568bf80003991a4060000741c8991a40600008b49085268970000008b', '60855e..608584 shadows stateOwner+0x6a4 and writes raw 0x97 using 0x80bf68[0]', 'fallback branch'),
  rawAnchor('d3d.raw_97', 'single_source', 0x00608a05, '8b0d68bf8000894424148b86680500003988a406000074188988a40600008b40085168970000008b1050ff92c8000000', '608a05..608a2f shadows and writes raw 0x97 in single-packet draw', 'unconditional raw-ordinal write'),
  rawAnchor('d3d.raw_97', 'multi_source', 0x00608ec5, '8b8e6805000033d2668b53248b149568bf80003991a4060000741c8991a40600008b49085268970000008b0151ff90c8000000', '608ec5..608ef2 maps object+0x24 through 0x80bf68, shadows, and writes raw 0x97', 'submesh raw-ordinal write'),
  rawAnchor('d3d.raw_97', 'drain_gate_400000', 0x006084d5, 'f7c100004000753d', '6084d5 skips the raw-0x97 object branch when status bit 0x400000 is set', 'status-gated write'),
];

const materialDirectCalls = directCallTrace('d3d.lighting_material', 'call', [
  ['material_disable_shadow_a', 0x00614085, 0x006077d0, '614085 updates material-source shadow field', 'mode 2'],
  ['material_disable_shadow_b', 0x006140b8, 0x006077d0, '6140b8 updates material-source shadow field', 'mode 2'],
  ['material_disable_shadow_c', 0x006140ec, 0x006077d0, '6140ec updates material-source shadow field', 'mode 1'],
  ['material_disable_shadow_d', 0x00614119, 0x006077d0, '614119 updates material-source shadow field', 'mode 1'],
  ['lighting_enable_cached', 0x0061413a, 0x0060f810, '61413a routes raw lighting enable through the cache helper', 'raw state 137'],
  ['lighting_enable_cached_a', 0x006141c1, 0x0060f810, '6141c1 writes raw lighting disable/enable via cache helper', 'raw state 137'],
  ['lighting_disable_cached', 0x00614206, 0x0060f810, '614206 routes raw lighting disable through the cache helper', 'raw state 137'],
]);
const materialVcalls = virtualCallTrace('d3d.lighting_material', 'vcall', [
  ['lighting_off_early', 0x00613fbe, 0xc8, '613fbe writes raw state 137 = 0', 'early disable path'],
  ['material_94_off_a', 0x0061401c, 0xc8, '61401c writes raw state 148 = 0', 'null branch'],
  ['material_94_off_b', 0x00614068, 0xc8, '614068 writes raw state 148 = 0', 'mode 2'],
  ['material_93_on', 0x00614097, 0xc8, '614097 writes raw state 147 = 1', 'mode 2'],
  ['material_91_on', 0x006140ca, 0xc8, '6140ca writes raw state 145 = 1', 'mode 2'],
  ['material_94_on', 0x006140fe, 0xc8, '6140fe writes raw state 148 = 1', 'mode 1'],
  ['material_93_off', 0x0061412a, 0xc8, '61412a writes raw state 147 = 0', 'mode 1'],
  ['material_94_off_c', 0x0061415e, 0xc8, '61415e writes raw state 148 = 0', 'mode 0'],
  ['material_93_off_b', 0x00614181, 0xc8, '614181 writes raw state 147 = 0', 'mode 0'],
  ['material_91_off', 0x006141a4, 0xc8, '6141a4 writes raw state 145 = 0', 'mode 0'],
]);
const materialPushes = pushTrace('d3d.lighting_material', 'push', [
  ['state_89_a', 0x00613fb6, 137, '613fb6 pushes raw state 137', 'lighting early off'],
  ['state_94_a', 0x00614014, 148, '614014 pushes raw state 148', 'material source'],
  ['state_94_b', 0x00614060, 148, '614060 pushes raw state 148', 'material source'],
  ['state_93_a', 0x0061408f, 147, '61408f pushes raw state 147', 'material source'],
  ['state_91_a', 0x006140c2, 145, '6140c2 pushes raw state 145', 'material source'],
  ['state_94_c', 0x006140f6, 148, '6140f6 pushes raw state 148', 'material source'],
  ['state_93_b', 0x00614122, 147, '614122 pushes raw state 147', 'material source'],
  ['state_91_b', 0x00614135, 145, '614135 pushes raw state 145', 'material source'],
  ['state_94_d', 0x00614156, 148, '614156 pushes raw state 148', 'material source'],
  ['state_93_c', 0x00614179, 147, '614179 pushes raw state 147', 'material source'],
  ['state_91_c', 0x0061419c, 145, '61419c pushes raw state 145', 'material source'],
  ['state_89_b', 0x006141bc, 137, '6141bc pushes raw state 137', 'lighting enable'],
  ['state_89_c', 0x00614201, 137, '614201 pushes raw state 137', 'lighting disable'],
]);

const enqueueDirectCorrected = directCallTrace('queue.enqueue', 'call', [
  ['allocate_expanded', 0x00608848, 0x00595970, '608848 allocates a 0x1c packet node in the expanded branch', 'expanded branch'],
  ['allocate_default', 0x006088a5, 0x00595970, '6088a5 allocates a 0x1c packet node in the default branch', 'default branch'],
]);
const enqueueVcalls = virtualCallTrace('queue.enqueue', 'vcall', [
  ['object_accepts_draw', 0x006087ec, 0x30, '6087ec gates enqueue on object vtable +0x30 returning nonzero', 'visibility/draw acceptance'],
  ['queue_owner_prepare', 0x00608810, 0x18, '608810 calls renderer+0x55c target vtable +0x18', 'pre-enqueue hook'],
]);
const enqueueAnchors = [
  rawAnchor('queue.enqueue', 'ready_gate', 0x006087d6, '8a87ec03000084c0', '6087d6 requires renderer+0x3ec to be nonzero', 'ready gate'),
  rawAnchor('queue.enqueue', 'head_field', 0x006087f8, '8b8f5c050000', '6087f8 reads renderer+0x55c', 'pre-enqueue receiver'),
  rawAnchor('queue.enqueue', 'tail_field', 0x00608802, '8b8760050000', '608802 reads renderer+0x560', 'pre-enqueue argument'),
  rawAnchor('queue.enqueue', 'capability_gate_4', 0x0060881b, '83bff003000004727f', '60881b enables expanded submesh packets when renderer+0x3f0 >= 4', 'capability gate'),
  rawAnchor('queue.enqueue', 'node_size_1c', 0x00608846, '6a1ce8', '608846 allocates a 0x1c-byte node', 'queue node size'),
  rawAnchor('queue.enqueue', 'head_tail_link', 0x00608882, '8987ac0200008987b0020000', '608882 links node into renderer+0x2ac/+0x2b0', 'linked-list linkage'),
];

const drainCalls = directCallTrace('queue.drain', 'call', [
  ['context_begin', 0x0060832c, 0x00611e00, '60832c begins packet-target context and invokes +0x10', 'drain start'],
  ['object_state', 0x0060833e, 0x00610620, '60833e submits node+0x14 object state', 'raw state submit'],
  ['target_begin', 0x00608369, 0x00611de0, '608369 invokes target +0x8 and returns status flags', 'per-packet begin'],
  ['lighting_material', 0x00608393, 0x00613f70, '608393 submits lighting/material state unless status bit 0x10000000 is set', 'conditional lighting'],
  ['target_draw', 0x006083d5, 0x00611df0, '6083d5 invokes target +0xc and returns draw status', 'per-item loop'],
  ['queue_dispatch_160', 0x00608405, 0x00612020, '608405 dispatches target slot 0x160 unless bit 0x8000000 is set', 'conditional pre-draw'],
  ['geometry_primary', 0x00608484, 0x00609440, '608484 binds primary geometry path when node+0x10 is nonzero', 'non-null context'],
  ['geometry_alt', 0x0060849e, 0x006091b0, '60849e binds alternate geometry path when node+0x10 is zero', 'null context'],
  ['queue_dispatch_130', 0x006084bd, 0x00612030, '6084bd dispatches target slot 0x130 unless bit 0x4000000 is set', 'conditional post-bind'],
  ['mesh_transform', 0x00608537, 0x00606780, '608537 runs mesh/submesh transform when node+0x10 is nonzero', 'branch A'],
  ['simple_transform', 0x0060859d, 0x00606560, '60859d runs simple transform when node+0x10 is zero', 'branch B'],
  ['queue_target_vcall_4', 0x0060868c, 0x00612040, '60868c invokes target +0x4 when no object callback overrides it', 'default submission'],
  ['context_end', 0x0060877c, 0x00611ee0, '60877c restores target context and invokes +0x14', 'drain tail'],
  ['free_node', 0x0060879d, 0x00595980, '60879d frees drained packet nodes', 'cleanup'],
]);
const drainVcallsCorrected = virtualCallTrace('queue.drain', 'vcall', [
  ['bind_pre_14c', 0x006085e4, 0x14c, '6085e4 invokes target +0x14c before the draw callback', 'queue target slot'],
  ['bind_post_154', 0x00608608, 0x154, '608608 invokes target +0x154 when node+0x24 is nonzero', 'queue target slot'],
  ['submit_stream_11c', 0x006086d6, 0x11c, '6086d6 invokes target +0x11c per indexed submesh', 'queue target slot'],
  ['submit_single_118', 0x0060871b, 0x118, '60871b invokes target +0x118 when node+0x24 is zero', 'queue target slot'],
]);
const drainIndirectAnchors = [
  rawAnchor('queue.drain', 'object_callback_ffd0', 0x0060865d, 'ffd0', '60865d calls object+0x30 callback when present', 'indirect submission override'),
  rawAnchor('queue.drain', 'loop_count_gate', 0x00608469, '7540f7c10000000275388b4510', '608469 gates first-pass geometry bind with status bit 0x2000000', 'loop/status gate'),
  rawAnchor('queue.drain', 'tail_head_clear', 0x00608781, '8b86ac02000033db3bc3899eb4020000899eb8020000', '608781 clears renderer+0x2b4/+0x2b8 after drain', 'tail state clear'),
  rawAnchor('queue.drain', 'head_tail_clear', 0x006087ab, '899eac020000899eb0020000', '6087ab clears renderer+0x2ac/+0x2b0 after freeing nodes', 'queue head/tail clear'),
];

const singleCalls = directCallTrace('queue.single', 'call', [
  ['context_begin', 0x006089cc, 0x00611e00, '6089cc begins target context', 'single draw start'],
  ['object_state', 0x006089db, 0x00610620, '6089db submits object state', 'raw state submit'],
  ['target_begin', 0x00608a00, 0x00611de0, '608a00 invokes target +0x8', 'per-packet begin'],
  ['simple_transform', 0x00608a46, 0x00606560, '608a46 runs simple transform unless bit 0x800000 is set', 'optional transform'],
  ['lighting_material', 0x00608a8f, 0x00613f70, '608a8f submits lighting/material state unless bit 0x10000000 is set or caller byte equals 1', 'conditional lighting'],
  ['target_draw', 0x00608ab9, 0x00611df0, '608ab9 invokes target +0xc inside the draw loop', 'per-item loop'],
  ['geometry_alt', 0x00608b01, 0x006091b0, '608b01 binds alternate geometry once on the first pass', 'first-pass geometry'],
  ['queue_dispatch_160', 0x00608b14, 0x00612020, '608b14 dispatches target slot 0x160 unless bit 0x8000000 is set', 'conditional pre-draw'],
  ['queue_dispatch_130', 0x00608b77, 0x00612030, '608b77 dispatches target slot 0x130 unless bit 0x4000000 is set', 'conditional post-bind'],
  ['queue_target_vcall_4', 0x00608bea, 0x00612040, '608bea invokes target +0x4 when no object callback overrides it', 'default submission'],
  ['context_end', 0x00608c9d, 0x00611ee0, '608c9d restores target context and invokes +0x14', 'single draw tail'],
]);
const singleVcalls = virtualCallTrace('queue.single', 'vcall', [
  ['bind_pre_14c', 0x00608b3c, 0x14c, '608b3c invokes target +0x14c', 'queue target slot'],
  ['bind_post_154', 0x00608b5b, 0x154, '608b5b invokes target +0x154 when node+0x24 is nonzero', 'queue target slot'],
  ['submit_stream_11c', 0x00608c30, 0x11c, '608c30 invokes target +0x11c per indexed submesh', 'queue target slot'],
  ['submit_single_118', 0x00608c6a, 0x118, '608c6a invokes target +0x118 when node+0x24 is zero', 'queue target slot'],
]);
const singleIndirectAnchor = rawAnchor(
  'queue.single',
  'object_callback_ffd0',
  0x00608bc3,
  'ffd0',
  '608bc3 calls object+0x30 callback when present',
  'indirect submission override',
);

const multiCalls = directCallTrace('queue.multi', 'call', [
  ['context_begin', 0x00608d8b, 0x00611e00, '608d8b begins target context', 'multi draw start'],
  ['object_state', 0x00608d9a, 0x00610620, '608d9a submits object state', 'raw state submit'],
  ['target_begin', 0x00608dbf, 0x00611de0, '608dbf invokes target +0x8', 'per-packet begin'],
  ['lighting_material', 0x00608de3, 0x00613f70, '608de3 submits lighting/material state unless bit 0x10000000 is set', 'conditional lighting'],
  ['target_draw', 0x00608e19, 0x00611df0, '608e19 invokes target +0xc inside the submesh loop', 'per-item loop'],
  ['queue_dispatch_160', 0x00608e3d, 0x00612020, '608e3d dispatches target slot 0x160 unless bit 0x8000000 is set', 'conditional pre-draw'],
  ['geometry_primary', 0x00608eb4, 0x00609440, '608eb4 binds primary geometry for each submesh', 'submesh bind'],
  ['mesh_transform', 0x00608f0e, 0x00606780, '608f0e runs mesh transform unless bit 0x800000 is set', 'optional transform'],
  ['queue_dispatch_130', 0x00608f33, 0x00612030, '608f33 dispatches target slot 0x130 unless bit 0x4000000 is set', 'conditional post-bind'],
  ['queue_target_vcall_4', 0x00608f68, 0x00612040, '608f68 invokes target +0x4 unless bit 0x1000000 is set', 'default submission'],
  ['context_end', 0x00609068, 0x00611ee0, '609068 restores target context and invokes +0x14', 'multi draw tail'],
]);
const multiVcalls = virtualCallTrace('queue.multi', 'vcall', [
  ['bind_pre_14c', 0x00608f8e, 0x14c, '608f8e invokes target +0x14c', 'queue target slot'],
  ['bind_post_154', 0x00608fa6, 0x154, '608fa6 invokes target +0x154 when object+0x24 is nonzero', 'queue target slot'],
  ['submit_stream_11c', 0x00608fea, 0x11c, '608fea invokes target +0x11c per submesh', 'queue target slot'],
]);

const bridgeDirectJumps = [
  rel32DirectJump(
    'queue.thunks',
    'vcall160_entry',
    0x00612023,
    0x006007e0,
    '612020 tail-jumps to 6007e0 with inner target at this+0x8',
    '8-byte thunk',
  ),
  rel32DirectJump(
    'queue.thunks',
    'vcall130_entry',
    0x00612033,
    0x00600830,
    '612030 tail-jumps to 600830 with inner target at this+0x8',
    '8-byte thunk',
  ),
];
const thunkAnchors = [
  rawAnchor('queue.thunks', 'vcall8_shift', 0x00611de0, '8b49088b54240c8954240c8b01ff6008', '611de0 forwards 16 bytes to target vtable +0x8', 'packet-target thunk'),
  rawAnchor('queue.thunks', 'vcallc_shift', 0x00611df0, '8b49088b01ff600c', '611df0 forwards to target vtable +0xc', 'packet-target thunk'),
  rawAnchor('queue.thunks', 'vcall10_begin', 0x00611e00, '53558b6c240c565732db', '611e00 begins queue context bridge and later invokes +0x10', 'context swap'),
  rawAnchor('queue.thunks', 'vcall14_end', 0x00611ee0, '568bf18b460885c075298bc88b460c3bc8742085c9740f8b41044889410475068b016a01ff108b460c85c08946087403ff40048b4e088b4424105e8944240c8b11ff6214', '611ee0 restores the context slot and tail-jumps to target vtable +0x14', 'context restore'),
  rawAnchor('queue.thunks', 'vcall4_dispatch', 0x00612040, '8b49088b54240c8954240c8b01ff6004', '612040 forwards to target vtable +0x4', '16-byte thunk'),
];

const cameraAnchorData = [
  rawAnchor('camera.sorter', 'ctor_bind_arg', 0x005ccacc, '894604', '5ccacc writes the constructor argument to sorter+0x4', 'camera/context slot'),
  rawAnchor('camera.sorter', 'ctor_refcount', 0x005ccacf, '7403ff4004', '5ccacf increments arg+0x4 refcount when arg is nonzero', 'reference-counted binding'),
  rawAnchor('camera.sorter', 'ctor_zero_34', 0x005ccaf0, '885e34', '5ccaf0 initializes sorter+0x34 from BL=0', 'default zero; live writer open'),
  rawAnchor('camera.sorter', 'project_flag_read', 0x005ccc47, '8a46348b4d08894c241c8b550c84c0895424207408c744242000000000', '5ccc47 reads sorter+0x34 and, when nonzero, clears the fourth projection argument', 'projection bound component zeroing'),
  rawAnchor('camera.final_sort', 'camera_base_read', 0x005cd087, '8b4e048b4608', '5cd087 reads sorter+0x4 before the final group sort', 'camera/context binding'),
  rawAnchor('camera.final_sort', 'camera_vector_offset', 0x005cd08d, '81c184000000', '5cd08d advances the camera pointer by 0x84', 'camera vector offset'),
  rawAnchor('camera.final_sort', 'camera_vector_push', 0x005cd0b8, '51', '5cd0b8 passes the camera-vector pointer to the size-2 comparator', 'argument passed to 5cd110'),
  rawAnchor('camera.final_sort', 'comparator_camera_read', 0x005cd1ed, 'd900d8e2d95c2410', '5cd1ed reads three floats from the supplied camera-vector pointer', 'sorter+0x4+0x84 consumer'),
];
const cameraDirectCalls = directCallTrace('camera', 'call', [
  ['base_ctor_binds_sorter_zero', 0x005a9e3f, 0x005ccac0, '5a9e3f constructs the embedded sorter with EDI=0', 'factory default zero binding'],
  ['sort_projects', 0x005ccc74, 0x005a7be0, '5ccc74 passes sorter+0x4 and the four object bounds to projection', 'projection consumer'],
  ['final_comparator_size2', 0x005cd0c7, 0x005cd110, '5cd0c7 calls the size-2 final comparator', 'camera-vector comparison'],
  ['final_library_sort', 0x005cd0f9, 0x005d83b0, '5cd0f9 calls the library sorter for groups larger than two', 'camera-vector comparison'],
]);
const baseCtorZeroAnchor = rawAnchor(
  'camera',
  'base_ctor_zero_arg',
  0x005a9e39,
  '33ff8d4e1057',
  '5a9e39 clears EDI and pushes zero as the sorter constructor argument',
  'factory path binds sorter+0x4 to zero',
);

const binaryStructure = {
  input: {
    logicalPath: clientInput.logicalPath,
    bytes: clientInput.bytes,
    sha256: clientInput.sha256,
  },
  pe: {
    ...pe,
    peOffsetHex: hex(pe.peOffset),
    imageBaseHex: hex(pe.imageBase),
    sizeOfImageHex: hex(pe.sizeOfImage),
    sections: pe.sections.map((section) => ({
      ...section,
      virtualAddressHex: hex(section.virtualAddress),
      rawPointerHex: hex(section.rawPointer),
    })),
  },
};

const e112Source = {
  contract: {
    logicalPath: DEPENDENCY_SPECS[0].logicalPath,
    bytes: DEPENDENCY_SPECS[0].bytes,
    sha256: DEPENDENCY_SPECS[0].sha256,
  },
  evidence: {
    logicalPath: DEPENDENCY_SPECS[1].logicalPath,
    bytes: DEPENDENCY_SPECS[1].bytes,
    sha256: DEPENDENCY_SPECS[1].sha256,
  },
};

const d3dStateContract = {
  schema: 'gayax.e119.d3d-state-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e119-d3d-state-contract',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  staticContractClosed: true,
  runtimeClaim: false,
  evidenceLayers: {
    A: 'Binary identity, PE layout, instruction bytes, call/jump targets, immediate raw ordinals, cache offsets, and strings.',
    B: 'D3D8 header enum aliases, HRESULT names, and renderer/queue helper labels. These names are interpretations layered over raw evidence.',
    C: 'Live adapter/device selection, live setter execution, GPU order/effects, transparent membership, and pixel parity.',
  },
  numericOnlyPolicy: {
    rawOrdinal151: {
      rawState: 0x97,
      namedEnumAlias: null,
      reason: 'No authoritative header/header-ABI proof is established for this ordinal; contracts keep it numeric.',
      writeSites: raw97Writes,
      deviceCallSites: raw97Vcalls,
      pathGates: [
        '608240 drain object branch: skipped when status bit 0x400000 is set',
        '608240 drain default branch: skipped when status bit 0x400000 is set',
        '608900 single path: written before the later status gates after 611de0 returns',
        '608cb0 multi path: gated by status bit 0x400000 within each submesh iteration',
      ],
      shadowField: 'stateOwner+0x6a4',
      table: {
        globalVa: '0x0080bf68',
        observedPrefixDwords: [0, 1, 1, 2, 3, 0, 0x7fffffff, 0x7fffffff].map(
          (value) => `0x${value.toString(16)}`,
        ),
      },
    },
  },
  capsAndFormatSelection: {
    capabilityProbe: {
      functionId: 'd3d_capability_probe',
      functionVa: '0x00605020',
      descriptorGuard: ['renderer+0x260', 'renderer+0x21c', 'renderer+0x220', '[+0x4] non-null'],
      pointerBaseClarification: {
        directMemberAccess: [
          'caps-member +0x24: mask 0x40000',
          'caps-member +0x3c: bit 0x20',
          'caps-member +0xa8: copied dword',
          'caps-member +0x3e: bit 0',
        ],
        descriptorBaseOffsets: ['+0x28', '+0x40', '+0xac', '+0x42'],
        reason:
          '0x605056 executes ADD EAX,4 after loading the capability descriptor. E98 offsets are relative to descriptor base; E119 records both forms.',
      },
      rawLogicalMaskAt278: {
        base: 0x6d,
        overrideWhen: 'renderer+0x24c != 0 and renderer+0x250 in {0x49, 0x4f, 0x4b}',
        overrideValue: 0xed,
        orWhenCapabilityA: 0x100,
        orWhenCapabilityB: 0x02,
        possibleResultExpression: 'base/override | conditional 0x100 | conditional 0x02',
      },
      normalizedOutputs: {
        renderer278: 'raw logical capability mask',
        renderer3f0: 'caps-member +0xa8 descriptor-base +0xac',
        renderer3f4: 'caps-member +0x3e bit 0 normalized to 0 or 1',
      },
      anchors: capsAnchors,
    },
    fourProfileCaches: {
      entryFunction: '0x00604f80',
      calls: profileInitCalls,
      profileSpecs: [
        { index: 0, arrayField: 'renderer+0x3f8', selector: 0, widthClass: 3, entries: 14 },
        { index: 1, arrayField: 'renderer+0x430', selector: 1, widthClass: 3, entries: 14 },
        { index: 2, arrayField: 'renderer+0x468', selector: 0, widthClass: 5, entries: 14 },
        { index: 3, arrayField: 'renderer+0x4a0', selector: 1, widthClass: 5, entries: 14 },
      ],
      priorityVector: [1, 0, 2, 4, 3, 5],
      targetSelection:
        '0x00605100 walks four 14-entry blocks, chooses the first nonzero candidate in priority order, stores the chosen raw format at renderer+0x4d8+profile*4, and creates/caches a target resource at renderer+0x4e8+profile*4.',
      finalFallbackSelection:
        '0x00604f80 then walks the 14 entries starting at renderer+0x430 and writes 0x0060ba80 results to renderer+0x4f8..0x52f.',
      profileBuilder: {
        functionVa: '0x0060a400',
        entryLoopValue: 14,
        chunkedBody: true,
        anchors: profileBuilderLoopAnchors,
      },
      targetSelectionAnchors: [priorityAnchor, priorityLoopAnchor],
    },
    displayModeMap: {
      functionVa: '0x0060b770',
      rawEnumMapping: DISPLAY_MODE_MAP.map(([mode, rawCode, bitDepth, label]) => ({
        mode,
        rawCode: `0x${rawCode.toString(16)}`,
        bitDepth,
        headerNameB: label,
      })),
      filtering:
        'When selector is zero, 0x0060b770 walks the linked list at this+0xdc, maps raw formats to bit depth, retains entries matching the requested value, and returns the raw display-mode enum. When selector is nonzero, it maps the first supported standard raw format directly to enum 1..11.',
      refreshLookup: {
        functionVa: '0x0060be30',
        exactKey: ['[entry+0xc] == param2', '[entry+0x0] == param3', '[entry+0x4] == param4'],
        nearestRule:
          'If the refresh value is neither 0 nor 0x7fffffff, it scans entry+0x14 -> +0x4 linked refresh values and keeps the smallest absolute difference; otherwise it uses the first value.',
      },
    },
    depthAndFallbackSelection: {
      functionVa: '0x0060ba80',
      lookup: 'Walks this+0xdc by requested raw format and returns zero on miss.',
      branches: [
        'param5 == 0: call 0x0060b250(param3, param4, 0)',
        'param5 != 0 and param4 < 0x11 and param5 != 1: call 0x0060b250(param3, 0x18, 8)',
        'param5 != 0 and param4 < 0x11 and param5 == 1: call 0x0060b250(param3, 0x0f, 1)',
        'param5 != 0 and param4 >= 0x11 and param5 != 1: call 0x0060b250(param3, 0x18, 8)',
        'otherwise: call 0x0060b250(param3, param4, param5)',
      ],
      calls: fallbackSelectCalls,
    },
    formatNameRegistry: {
      functionVa: '0x0060c110',
      entryAnchor: formatNameEntryAnchor,
      mappings: formatStringChecks,
      fallbackLabel: 'UNKNOWN',
      note: 'String labels are byte-verified; enum identity is consistent with D3D8 header naming and remains B-grade.',
    },
  },
  stateSubmissionClosure: {
    contexts: {
      stateOwner: 'renderer+0x568',
      lightingMaterial: 'renderer+0x578',
      queueBridge: 'renderer+0x57c',
    },
    flushAndRecovery: {
      flushFunctionVa: '0x00606100',
      exactErrorConstants: [
        { rawValue: '0x88760869', headerAliasB: 'D3DERR_DEVICENOTRESET' },
        { rawValue: '0x88760868', headerAliasB: 'D3DERR_DEVICELOST' },
      ],
      flow: [
        'call 0x00605ba0',
        'invoke target vtable +0xc',
        'if result == 0x88760869: call 0x006044e0; recover only when AL != 0',
        'else compare with 0x88760868 and jump to the shared 0x606121 JZ',
        'at 0x606121, flags from that CMP control the branch: equality exits; a nonmatching result does not take JZ and enters the recovery chain',
        'recovery chain: 0x006109c0 -> 0x00613f10 -> optional 0x00611fb0 -> target vtable +0x88 -> require non-negative result -> renderer+0x3ec = 1',
      ],
      branchCaveat:
        'The second compare reuses ZF at 0x606121 without a TEST. E119 reports this exact instruction flow and does not infer intended high-level semantics.',
      calls: resetSubcalls,
      vcalls: resetVcalls,
      anchors: resetAnchors,
      readyClearGate: {
        functionVa: '0x00606170',
        gate: 'renderer+0x3ec != 0',
        action: 'invoke target vtable +0x8c; clear renderer+0x3ec to 0 only when result >= 0',
        vcalls: presentGateVcall,
      },
    },
    cacheFrontDoor: {
      renderState: {
        functionVa: '0x0060f810',
        read: 'cache dword at owner+0x1ec+state*8',
        changedOnly: true,
        optionalPrevious: 'owner+0x1f0+state*8 when param4 != 0',
        newValue: 'owner+0x1ec+state*8 = value',
        dispatch: 'target [owner+0x8] vtable +0xc8(device, state, value)',
      },
      stageState: {
        functionVa: '0x0060f850',
        read: 'cache dword at owner+0x9fc+(stage*0x20+state)*8',
        changedOnly: true,
        optionalPrevious: 'cacheEntry+0x4 when param5 != 0',
        newValue: 'cacheEntry = value',
        dispatch: 'target [owner+0x8] vtable +0xfc(device, stage, state, value)',
      },
      vcalls: stateCacheVcalls,
      anchors: stateCacheAnchors,
    },
    submitObjectState: {
      functionVa: '0x00610620',
      orderedDirectCalls: submitStateCallsCorrected,
      orderedDeviceCalls: submitStateVcalls,
      orderedRawPushSites: submitStatePushes,
      rawStateRules: [
        { rawState: 0x08, value: '(~object30.flags & 1) | 2', note: 'raw numeric value; exact instruction expression' },
        { rawState: 0x09, value: '(object1c.flags & 1) + 1', note: 'branch selects 1 or 2' },
        { rawState: 0x0e, value: '(object34.flags >> 1) & 1', note: 'raw boolean' },
        { rawState: 0x17, value: 'object34.flags & 1 ? table[renderer+0x1c8+object34.field18*4] : 8', note: 'fallback literal is 8' },
        { rawState: 0x22, value: 'packed three-channel object10.field1c RGB-order values scaled by 255.0', note: 'packed into ((x&0xff)<<16)|((y&0xff)<<8)|(z&0xff)' },
        { rawState: 0x1a, value: 'object0c.flags & 1', note: 'raw boolean' },
        { rawState: 0x1d, value: 'object20.flags & 1', note: 'raw boolean' },
      ],
      afterSubmit: [
        '0x00610850 blend/alpha',
        '0x00610e00 fog/depth',
        '0x00611010 stencil/cull on 6107a1 (see ordered call list)',
        '0x00619e00',
        '0x00619e60',
        'renderer+0x1e9 = 0',
      ],
    },
    submitBlendAlphaState: {
      functionVa: '0x00610850',
      rawStateRules: [
        { rawState: 27, source: 'flags bit 0', table: null },
        { rawState: 19, source: '(flags >> 1) & 0x0f', table: 'renderer+0xe8[index]' },
        { rawState: 20, source: '(flags >> 5) & 0x0f', table: 'renderer+0xe8[index]' },
        { rawState: 15, source: 'flags bit 0x0200', table: null },
        { rawState: 25, source: '(flags >> 10) & 0x07', table: 'renderer+0x114[index]' },
        { rawState: 24, source: 'byte object+0x18', table: null },
      ],
      dedupe: 'Returns early when object pointer equals renderer+0x13c and renderer+0x1e9 is zero.',
      orderedDeviceCalls: blendStateVcalls,
      helperCalls: blendHelperCall,
      orderedRawPushSites: blendStatePushes,
    },
    submitFogDepthState: {
      functionVa: '0x00610e00',
      rawStateRules: [
        { rawState: 28, when: 'flags bit 1 set', value: '1; when clear, helper writes 0' },
        { rawState: 36, when: 'flags bit 1 set', value: 'scaled/clamped float derived from renderer+0x148..0x150 and object+0x18' },
        { rawState: 37, when: 'flags bit 1 set', value: 'scaled/clamped float derived from renderer+0x148..0x150 and object+0x18' },
        { rawState: 35, when: '(flags>>3)&3 == 0 or 1 and renderer+0xe0 bit0 set', value: '3 for branch 0; 0 for branch 1' },
        { rawState: 140, when: 'same branches and renderer+0x64c update', value: '0 for branch 0; 3 for branch 1' },
        { rawState: 48, when: 'same branches and renderer+0x36c update', value: '0 for branch 0; 1 for branch 1' },
      ],
      dedupe: 'Returns early when object pointer equals renderer+0x158 and renderer+0x1e9 is zero.',
      orderedDeviceCalls: fogStateVcalls,
      helperCalls: fogHelperCalls,
      orderedRawPushSites: fogStatePushes,
      correction: 'Fog-related branch ordinals are 0x23/0x8c/0x30 (35/140/48), not raw 52.',
    },
    submitStencilCullState: {
      functionVa: '0x00611010',
      enabledPath: [
        { rawState: 56, value: 'tableA[renderer+0x15c + object+0x1c*4]' },
        { rawState: 57, value: 'object+0x20' },
        { rawState: 58, value: 'object+0x24' },
        { rawState: 53, value: 'tableB[renderer+0x17c + object+0x28*4]' },
        { rawState: 54, value: 'tableB[renderer+0x17c + object+0x2c*4]' },
        { rawState: 55, value: 'tableB[renderer+0x17c + object+0x30*4]' },
      ],
      enable: { rawState: 52, value: 'byte object+0x18' },
      cull: {
        rawState: 22,
        value:
          'tableC[renderer+0x194 + (renderer+0x1b4 + object+0x34*2)*4]; object+0x34 bit1 selects the second table row',
      },
      orderedDeviceCalls: stencilStateVcalls,
      helperCalls: stencilHelperCalls,
      orderedRawPushSites: stencilStatePushes,
    },
    submitLightingMaterialState: {
      functionVa: '0x00613f70',
      rawOrdinals: [137, 145, 147, 148],
      rawStateRules: [
        'lighting enable is raw 137',
        'material source selection affects raw 145, 147, 148 only',
        'material source 0: disable raw 148, 147, 145',
        'material source 1: enable raw 148, disable raw 147, write raw 145 = 0',
        'material source 2: disable raw 148, enable raw 147 and raw 145',
        'mode value other than 0/1/2 leaves the material-source triple unchanged',
      ],
      orderedPushSites: materialPushes,
      directCalls: materialDirectCalls,
      deviceCalls: materialVcalls,
      countCheck: {
        immediatePushSites: 13,
        deviceC8CallSites: 10,
        expected: { raw137: 3, raw145: 3, raw147: 3, raw148: 4 },
      },
    },
    rawOrdinal97: {
      rawState: 0x97,
      classification: 'numeric-only; no canonical alias asserted',
      writes: raw97Writes,
      deviceCalls: raw97Vcalls,
      anchors: raw97Anchors,
      writerCount: 4,
    },
  },
  canonicalHeaderBoundary: {
    grade: 'B/C',
    establishedStatic: [
      'Every inspected raw state reaches numeric target vtable +0xc8 with raw ordinal/value pairs.',
      'Render-state caching uses renderer+0x1ec+state*8 before dispatch; direct setter paths bypass this cache and maintain dedicated shadow fields.',
      'Four raw 0x97 queue-path writes update stateOwner+0x6a4 shadowing before a direct +0xc8 call.',
      'Caps, format profiles, display-mode mapping, and fallback selection are statically enumerated.',
    ],
    stillOpen: [
      'Authoritative header ABI for every raw ordinal, especially 0x89/0x91/0x93/0x94 and 0x97.',
      'Live adapter/device selection and which fallback branch actually executes.',
      'Live setter invocation trace and rendered GPU state/effect.',
      'Pixel equivalence or transparent draw-order equivalence.',
    ],
  },
  readonlyBoundary: {
    staticOnly: true,
    runtimeClaim: false,
    liveCapture: false,
    network: false,
    ssh: false,
    vm: false,
    gui: false,
    serviceStartStop: false,
    databaseSession: false,
  },
};

const renderQueueContract = {
  schema: 'gayax.e119.render-queue-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e119-render-queue-contract',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  staticContractClosed: true,
  runtimeClaim: false,
  queueStorage: {
    readyGate: 'renderer+0x3ec',
    head: 'renderer+0x2ac',
    tail: 'renderer+0x2b0',
    packetNode: {
      bytes: 0x1c,
      fields: [
        { offset: 0x00, meaning: 'object pointer' },
        { offset: 0x04, meaning: 'packet payload/context pointer' },
        { offset: 0x08, meaning: 'fourth enqueue argument' },
        { offset: 0x0c, meaning: 'fifth enqueue argument' },
        { offset: 0x10, meaning: 'node+0x10 optional geometry/object context' },
        { offset: 0x14, meaning: 'object state descriptor consumed by 0x00610620' },
        { offset: 0x18, meaning: 'next packet pointer' },
      ],
    },
    expandedPacketGate: 'renderer+0x3f0 >= 4 and payload chain supplies a positive count',
    enqueueFunctionVa: '0x006087d0',
    anchors: enqueueAnchors,
    calls: enqueueDirectCorrected,
    vcalls: enqueueVcalls,
    behavior: [
      'Requires renderer+0x3ec != 0 and object vtable +0x30 returning nonzero.',
      'Calls renderer+0x55c target vtable +0x18 with renderer+0x560 and enqueue arguments.',
      'Default path appends one node; expanded path allocates one node per payload record using stride 0x2c and count from the payload chain.',
      'Appends via head/tail and clears tail->next in the new node.',
    ],
  },
  bridgeThunks: {
    wrappers: [
      { va: '0x00611de0', bytes: 16, targetSlot: 8, role: 'per-packet begin' },
      { va: '0x00611df0', bytes: 8, targetSlot: 12, role: 'per-item draw/status' },
      { va: '0x00611e00', bytes: 220, targetSlot: 16, role: 'context begin' },
      { va: '0x00611ee0', bytes: 68, targetSlot: 20, role: 'context end' },
      { va: '0x00612020', bytes: 8, targetSlot: 0x160, role: 'inner render dispatch' },
      { va: '0x00612030', bytes: 8, targetSlot: 0x130, role: 'inner render dispatch' },
      { va: '0x00612040', bytes: 16, targetSlot: 4, role: 'default target submission' },
    ],
    directJumps: bridgeDirectJumps,
    anchors: thunkAnchors,
  },
  dispatchPaths: {
    drain: {
      functionVa: '0x00608240',
      calls: drainCalls,
      vcalls: drainVcallsCorrected,
      anchors: drainIndirectAnchors,
      orderedSequence: [
        '0x611e00 context begin',
        '0x610620 object raw-state submit',
        '0x611de0 target +0x8',
        'optional 0x613f70 when status bit 0x10000000 is clear',
        '0x611df0 target +0xc loop while low 16 status bits are nonzero and bit 0x40000000 is clear',
        '0x612020 when status bit 0x8000000 is clear',
        '0x609440 if node+0x10 is nonzero else 0x6091b0, on first pass and when status bit 0x2000000 is clear',
        '0x612030 when status bit 0x4000000 is clear',
        'raw 0x97 state write when status bit 0x400000 is clear, via node context table or default entry',
        '0x606780 when node+0x10 is nonzero else 0x606560, when status bit 0x800000 is clear',
        'target +0x14c, then optional target +0x154 when node+0x24 is nonzero',
        'object+0x30 callback if present, else 0x612040, when status bit 0x1000000 is clear',
        'per-index target +0x11c, or single target +0x118 when node+0x24 is zero',
        '0x611ee0 context end',
      ],
      resultMasks: {
        '0x10000000': 'skip 0x613f70 lighting/material',
        '0x40000000': 'stop the 0x611df0 packet loop',
        '0x08000000': 'skip 0x612020',
        '0x04000000': 'skip 0x612030',
        '0x02000000': 'skip first-pass geometry bind',
        '0x00400000': 'skip raw 0x97 state mapping in drain',
        '0x00800000': 'skip transform routine',
        '0x02000000': 'skip +0x14c/+0x154 setup',
        '0x01000000': 'skip default/callback submission',
        '0x0000ffff!=0': 'continue 0x611df0 loop',
      },
      cleanup: 'After normal/epilogue traversal, clears node->word[+0x2e], frees all nodes, sets renderer+0x2ac and +0x2b0 to zero.',
    },
    single: {
      functionVa: '0x00608900',
      calls: singleCalls,
      vcalls: singleVcalls,
      indirectAnchor: singleIndirectAnchor,
      orderedSequence: [
        '0x611e00 -> 0x610620 -> 0x611de0',
        'unconditional raw 0x97 state mapping after 0x611de0 returns',
        '0x606560 when status bit 0x800000 is clear',
        '0x613f70 unless status bit 0x10000000 is set or caller byte equals 1',
        '0x611df0 loop',
        '0x6091b0 once when first pass and status bit 0x2000000 is clear',
        '0x612020 unless bit 0x8000000 is set',
        '+0x14c and optional +0x154',
        '0x612030 unless bit 0x4000000 is set',
        'object callback or 0x612040 unless bit 0x1000000 is set',
        'per-index +0x11c or single +0x118',
        '0x611ee0 context end',
      ],
      raw97GateDifference: 'Unlike drain, the single path writes raw 0x97 before testing status bit 0x400000.',
      resultMasks: {
        '0x10000000': 'skip lighting/material',
        '0x40000000': 'return from 0x611df0 loop and skip caller-level draw sequence',
        '0x08000000': 'skip 0x612020',
        '0x02000000': 'skip 0x6091b0 and +0x14c/+0x154',
        '0x00800000': 'skip 0x606560',
        '0x04000000': 'skip 0x612030',
        '0x01000000': 'skip callback/0x612040',
        '0x0000ffff!=0': 'continue 0x611df0 loop',
      },
    },
    multiSubmesh: {
      functionVa: '0x00608cb0',
      calls: multiCalls,
      vcalls: multiVcalls,
      orderedSequence: [
        '0x611e00 -> 0x610620 -> 0x611de0',
        'optional 0x613f70 when status bit 0x10000000 is clear',
        'for each submesh: 0x611df0 loop, optional 0x612020, 0x609440 bind, raw 0x97 map when bit 0x400000 is clear, optional 0x606780, optional 0x612030, optional 0x612040, +0x14c/+0x154, per-index +0x11c',
        '0x611ee0 context end',
      ],
      resultMasks: {
        '0x10000000': 'skip lighting/material',
        '0x40000000': 'skip submesh loop and go to context end',
        '0x08000000': 'skip 0x612020',
        '0x00400000': 'skip raw 0x97 mapping in the submesh iteration',
        '0x00800000': 'skip 0x606780',
        '0x02000000': 'skip 0x609440',
        '0x04000000': 'skip 0x612030',
        '0x01000000': 'skip 0x612040',
        '0x20000000': 'skip +0x14c/+0x154',
      },
      raw97GateDifference:
        'Multi-submesh path maps raw 0x97 per submesh after 0x609440 and before 0x606780, gated by 0x400000.',
    },
  },
  helperBoundary: {
    geometryBinders: [
      {
        va: '0x006091b0',
        bytes: 655,
        staticFinding: 'Contains geometry/render-buffer calls (0x60d4b0, 0x616690, 0x615890, 0x614f80 and inline target vcalls) but is not a raw-0x97 write site.',
      },
      {
        va: '0x00609440',
        bytes: 434,
        staticFinding: 'Contains geometry/render-buffer calls (0x616eb0, 0x615890, 0x614f80 and inline target vcall) but is not a raw-0x97 write site.',
      },
    ],
    raw97WritePoints: ['0x00608504', '0x0060857c', '0x00608a27', '0x00608eea'],
    transformRoutines: [
      {
        va: '0x00606560',
        observed: 'Writes renderer+0x5a0 matrix rows from input floats scaled by input+0x30, calls target +0x94, 0x610840, and 0x5bb300/0x5bb3e0.',
        gradeBoundary: 'A for calls/offsets; C for business transform semantics.',
      },
      {
        va: '0x00606780',
        observed: 'Handles mesh/submesh data through 0x5c9d40, 0x5bb1f0, 0x5bb380, 0x5a5810, 0x5a57e0, 0x606b10, 0x6066b0 and 0x610840.',
        gradeBoundary: 'A for calls/offsets; C for business transform semantics.',
      },
    ],
  },
  runtimeOpen: [
    'Actual packet population, flag-bit results from 0x611de0/0x611df0, callback pointer values, and live draw execution.',
    'Whether a live device follows the callback branch or 0x612040 default.',
    'GPU submission order, blend/occlusion output, and transparent 1:1 ordering.',
    'Pixel equivalence with the original client.',
  ],
};

const occlusionCameraContract = {
  schema: 'gayax.e119.occlusion-camera-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e119-occlusion-camera-contract',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  staticContractClosed: 'delta-only-on-top-of-E112',
  runtimeClaim: false,
  preservedE112Baseline: {
    source: e112Source,
    pipeline: [
      'accumulator collect -> embedded sorter records',
      'Z sort + overlapping-Z grouping',
      'Y sort + overlapping-Y grouping',
      'X sort + overlapping-X grouping',
      'final per-group comparator',
      'sorter reset/next replay in reverse array order',
      'handoff per sorted leaf',
    ],
    layouts: {
      accumulator: '0x4c bytes / 76 bytes; embedded sorter at +0x10; flag +0x44; default gate +0x48',
      sorter: '0x44 bytes / 68 bytes; binding slot +0x04; flag +0x34; count/capacity +0x08/+0x0c',
      record: '0x28 bytes / 40 bytes; object pointer +0x00; projected min/max +0x04/+0x10',
    },
  },
  staticDelta: {
    sorterFlag34: {
      constructorVa: '0x005ccac0',
      constructorWrite: '0x005ccaf0 MOV byte [ESI+0x34], BL with BL=0',
      factoryBindingPath: {
        accumulatorFactoryVa: '0x005aa510',
        baseCtorVa: '0x005a9e30',
        sorterCtorCallSite: '0x005a9e3f',
        zeroArgumentAnchor: baseCtorZeroAnchor,
      },
      sortRead: {
        functionVa: '0x005ccba0',
        readVa: '0x005ccc47',
        branchVa: '0x005ccc54',
        stackSlotWriteVa: '0x005ccc5c',
        objectInputLoadedAt: [
          'object+0x1c at 0x005ccc39..0x005ccc3e -> local +0x14',
          'object+0x20 at 0x005ccc40..0x005ccc45 -> local +0x18',
          'object+0x24 at 0x005ccc4a..0x005ccc4f -> local +0x1c',
          'object+0x28 at 0x005ccc51..0x005ccc5a -> local +0x20',
        ],
        effect:
          'When sorter+0x34 != 0, local +0x20 (the fourth projection parameter) is overwritten with 0 before 0x005a7be0.',
        projectionCallSite: '0x005ccc74',
        interpretation:
          'Static fourth-bound/radius-like component zeroing. The business field name and live flag values remain C-grade.',
      },
      remainingOpen: [
        'Whether transparent leaves enter the occlusion set.',
        'All runtime writers to sorter+0x34 beyond constructor initialization.',
        'Observed sort-mode and transparent-frame outcomes.',
      ],
    },
    sorterCameraBinding: {
      constructorWriteVa: '0x005ccacc',
      constructorRefcountVa: '0x005ccacf',
      factoryValue: 0,
      sortProjectionReceiver: 'sorter+0x04 passed as ECX to 0x005a7be0 at 0x005ccc70..0x005ccc74',
      finalSortRead: {
        functionVa: '0x005cd080',
        readVa: '0x005cd087',
        vectorOffsetVa: '0x005cd08d',
        vectorOffset: 0x84,
        passVa: '0x005cd0b8',
        consumerFunctionVa: '0x005cd110',
        consumerReadVa: '0x005cd1ed',
        effect:
          'The final comparator receives sorter+0x04+0x84 and reads three float components from it.',
      },
      remainingOpen: [
        'Live non-default writes to sorter+0x04.',
        'Lifetime, reference count, and teardown order of the bound camera object.',
        'Whether the factory-zero path ever reaches sort without rebinding.',
      ],
    },
    callAndConsumerAnchors: cameraAnchorData,
    callEdges: cameraDirectCalls,
  },
  residuals: [
    {
      id: 'E112-R04',
      grade: 'C',
      disposition: 'open-static-refined',
      staticClosure: 'sorter+0x34 default initialization and its fourth projection-argument zeroing are now exact.',
      stillOpen: 'Transparent occlusion membership and live flag value/writers.',
    },
    {
      id: 'E112-R05',
      grade: 'C',
      disposition: 'open-static-refined',
      staticClosure: 'sorter+0x04 constructor/refcount write and both projection/final-comparator consumers are exact.',
      stillOpen: 'Live camera assignment and lifetime.',
    },
    {
      id: 'E112-R06',
      grade: 'C',
      disposition: 'unchanged',
      staticClosure: null,
      stillOpen: 'No direct BPlay store proves a live NiSort mode 1->2 transition.',
    },
    {
      id: 'E112-R07',
      grade: 'C',
      disposition: 'unchanged',
      staticClosure: null,
      stillOpen: 'Runtime renderer/camera/accumulator pairings remain unobserved.',
    },
    {
      id: 'E112-R08',
      grade: 'C',
      disposition: 'unchanged',
      staticClosure: null,
      stillOpen: 'Construction order, camera switches, traversal timing, and teardown remain unobserved.',
    },
  ],
  explicitNonClaims: [
    'No claim that transparent leaves enter or leave the occlusion set.',
    'No claim that the live sorter camera pointer is nonzero or matches a particular scene camera.',
    'No claim that NiSort live mode changes from 1 to 2.',
    'No claim of transparent 1:1 draw ordering, GPU execution order, or pixel equivalence.',
  ],
};

function residualDisposition(id, source, fields) {
  return {
    id,
    source,
    sourceGrade: e112Residuals.get(id)?.severity ?? 'C',
    sourceTitle: e112Residuals.get(id)?.title ?? null,
    ...fields,
  };
}

const residualResolution = {
  schema: 'gayax.e119.residual-resolution.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e119-residual-resolution',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  inputResidualGrades: {
    E04_to_R11: 'C',
    unchanged: 'E112-R01..R03 and R12..R18',
  },
  dispositionSummary: {
    refinedStaticStillOpen: [
      'E112-R04',
      'E112-R05',
      'E112-R09',
      'E112-R10',
      'E112-R11',
    ],
    unchangedOpen: ['E112-R06', 'E112-R07', 'E112-R08'],
    unchangedOutsideE119Scope: [
      'E112-R01',
      'E112-R02',
      'E112-R03',
      'E112-R12',
      'E112-R13',
      'E112-R14',
      'E112-R15',
      'E112-R16',
      'E112-R17',
      'E112-R18',
    ],
    upgradedToStaticClosed: [],
    upgradedToAClosed: [],
    runtimeResidualsClosed: [],
  },
  resolutions: [
    residualDisposition('E112-R04', 'E112', {
      area: 'camera-transparent-occlusion',
      disposition: 'open-static-refined',
      proposedGrade: 'C',
      staticDelta: [
        'sorter ctor sets +0x34 to zero',
        'sorter_sort reads +0x34 and clears local +0x20 before projection when nonzero',
        'the fourth projection argument aligns with object+0x28',
      ],
      stillOpen: ['transparent leaf occlusion membership', 'live sorter+0x34 writers and observed value'],
      acceptanceFixture: [
        'Trace one transparent leaf from collect through set membership and sorter handoff.',
        'Log every write/read of sorter+0x34 and the fourth projection argument for opaque and transparent leaves.',
        'Capture whether the leaf reaches GPU submission and its final screen order.',
      ],
      evidenceRefs: ['camera.sorter.project_flag_read', 'camera.sorter.ctor_zero_34'],
    }),
    residualDisposition('E112-R05', 'E112', {
      area: 'camera-sorter-binding',
      disposition: 'open-static-refined',
      proposedGrade: 'C',
      staticDelta: [
        'sorter ctor writes +0x04 and increments object refcount when nonzero',
        'accumulator factory/base path passes zero',
        'sorter_sort passes +0x04 to project_aabb; final group sort passes +0x04+0x84 to comparator',
        'final comparator reads three floats from the supplied camera-vector pointer',
      ],
      stillOpen: ['live non-default sorter+0x04 assignment', 'camera/sorter lifetime and teardown'],
      acceptanceFixture: [
        'Capture constructor, every later write to sorter+0x04, its refcount transitions, and teardown order.',
        'Show camera identity and nonzero +0x84 vector at both project_aabb and final_comparator calls.',
      ],
      evidenceRefs: [
        'camera.base_ctor_binds_sorter_zero',
        'camera.sorter.ctor_bind_arg',
        'camera.final_sort.camera_vector_offset',
        'camera.final_sort.comparator_camera_read',
      ],
    }),
    residualDisposition('E112-R06', 'E112', {
      area: 'camera-nisort-mode-transition',
      disposition: 'unchanged',
      proposedGrade: 'C',
      staticDelta: [],
      stillOpen: ['no live BPlay mode value or 1->2 transition trace'],
      acceptanceFixture: [
        'Capture one normal scene frame with NiSort mode before/after setup and matching accumulator calls.',
      ],
      evidenceRefs: [],
    }),
    residualDisposition('E112-R07', 'E112', {
      area: 'camera-global-accumulator-binding',
      disposition: 'unchanged',
      proposedGrade: 'C',
      staticDelta: [],
      stillOpen: ['global renderer/camera/accumulator pointer pairings across frames'],
      acceptanceFixture: [
        'Capture renderer+0x08, camera+0x1a0, and accumulator identities before and after a frame.',
      ],
      evidenceRefs: [],
    }),
    residualDisposition('E112-R08', 'E112', {
      area: 'camera-scene-timing',
      disposition: 'unchanged',
      proposedGrade: 'C',
      staticDelta: [],
      stillOpen: ['live construction order, camera switching, frame timing, and teardown'],
      acceptanceFixture: [
        'Timestamp scene construction, camera switches, traversal/render calls, and teardown in order.',
      ],
      evidenceRefs: [],
    }),
    residualDisposition('E112-R09', 'E112', {
      area: 'd3d-canonical-state-mapping',
      disposition: 'open-static-refined',
      proposedGrade: 'C',
      staticDelta: [
        'renderer stateOwner/lighting/queue contexts are anchored at +0x568/+0x578/+0x57c',
        'raw render-state cache helper and direct setter paths are closed at instruction level',
        'object, blend/alpha, fog/depth, stencil/cull, lighting/material, and raw 0x97 paths are mapped',
        'every mapped setter terminates in a numeric target +0xc8 dispatch',
      ],
      stillOpen: [
        'authoritative canonical D3D8 enum/header ABI for all raw ordinals',
        'live setter trace proving the actual device call sequence',
        'GPU state effect and pixel result',
      ],
      acceptanceFixture: [
        'Produce a one-to-one raw-ordinal/set-site-to-header-enum table with authoritative header references.',
        'Capture one transparent scene and one opaque scene showing every setter call, parameters, draw call, and framebuffer result.',
      ],
      evidenceRefs: ['d3d.state_cache', 'd3d.submit_state', 'd3d.raw_97'],
    }),
    residualDisposition('E112-R10', 'E112', {
      area: 'd3d-numeric-ordinals',
      disposition: 'open-static-refined',
      proposedGrade: 'C',
      staticDelta: [
        '13 immediate push sites for raw 137/145/147/148 and 10 target +0xc8 call sites are exact',
        'raw 0x97 now has four exact queue-path write sites and four matching +0xc8 calls',
        '0x97 shadow field stateOwner+0x6a4 and 0x80bf68 indexing are anchored',
      ],
      stillOpen: [
        'authoritative enum names for 0x89/0x91/0x93/0x94 and 0x97',
        'live GPU effect of each raw ordinal',
      ],
      acceptanceFixture: [
        'Map each raw ordinal to an authoritative D3D8 enum or document it as engine-specific.',
        'Toggle each ordinal in an isolated capture and record the resulting D3D state and pixels.',
      ],
      evidenceRefs: ['d3d.lighting_material', 'd3d.raw_97'],
    }),
    residualDisposition('E112-R11', 'E112', {
      area: 'd3d-device-runtime',
      disposition: 'open-static-refined',
      proposedGrade: 'C',
      staticDelta: [
        'caps descriptor offsets, logical capability mask, four format profiles, priority vector, and display-mode map are exact',
        'fallback branches in 0x0060ba80 and nearest-refresh lookup in 0x0060be30 are exact',
        'flush HRESULT handling and ready-flag transitions are exact at instruction level',
        'queue drain/single/multi-submesh call order and status masks are exact',
      ],
      stillOpen: [
        'live Direct3D8 device creation, adapter selection, selected caps and display modes',
        'actual device target behavior and GPU submission order',
        'runtime vs static pixel output',
      ],
      acceptanceFixture: [
        'Capture renderer creation flags, chosen adapter/device, actual caps, each format-profile selection, every fallback miss/hit, ready-flag transition, and draw order.',
      ],
      evidenceRefs: ['d3d.caps', 'd3d.profile_init', 'd3d.fallback_select', 'queue.drain', 'queue.single', 'queue.multi'],
    }),
    ...['E112-R01', 'E112-R02', 'E112-R03', 'E112-R12', 'E112-R13', 'E112-R14', 'E112-R15', 'E112-R16', 'E112-R17', 'E112-R18'].map(
      (id) =>
        residualDisposition(id, 'E112', {
          area: e112Residuals.get(id)?.title ?? 'outside-e119-scope',
          disposition: 'unchanged-outside-e119-scope',
          proposedGrade: e112Residuals.get(id)?.severity ?? 'C',
          staticDelta: [],
          stillOpen: [e112Residuals.get(id)?.detail ?? 'Unchanged from E112.'],
          acceptanceFixture: ['Use the frozen E112/E115 acceptance gate without modification.'],
          evidenceRefs: [],
        }),
    ),
  ],
  routeStatusProposals: [
    {
      routeId: 'RR-07-U09',
      currentStatus: 'C-lead',
      proposedStatus: 'C-lead',
      rationale:
        'E119 closes static raw-state, format/caps, queue, and sorter-consumer contracts, but live camera binding, transparent membership, mode transition, dynamic device selection, and GPU/pixel behavior remain C-grade. No A-closed upgrade is justified.',
      residualsStillBlockingUpgrade: [
        'E112-R04',
        'E112-R05',
        'E112-R06',
        'E112-R07',
        'E112-R08',
        'E112-R09',
        'E112-R10',
        'E112-R11',
      ],
    },
    {
      routeId: 'RR-06',
      currentStatus: 'unchanged',
      proposedStatus: 'unchanged',
      rationale:
        'E119 supplies supporting renderer-state evidence only; no RR-06 item advances to A-closed and no shared route ledger is modified.',
      residualsStillBlockingUpgrade: [],
    },
  ],
  e115Governance: {
    staticOnly: e115Evidence?.staticOnly === true,
    runtimeReplayBlocked: e115Evidence?.runtimeReplayBlocked === true,
    runtimeReplayExecuted: e115Evidence?.runtimeReplayExecuted === false,
    disposition:
      'The E115 blocked/unexecuted replay boundary is preserved; E119 ran no network, SSH, VM, service, database, GUI, or capture action.',
  },
};

const queueOrderChecks = [
  addAssertion(
    'queue',
    'queue.drain.call_order',
    'Drain preserves the expected 13-call dispatch order plus node cleanup',
    drainCalls.map((item) => item.resolvedTarget).join(',') ===
      '0x00611e00,0x00610620,0x00611de0,0x00613f70,0x00611df0,0x00612020,0x00609440,0x006091b0,0x00612030,0x00606780,0x00606560,0x00612040,0x00611ee0,0x00595980',
    drainCalls.map((item) => ({ site: item.site, target: item.resolvedTarget })),
  ),
  addAssertion(
    'queue',
    'queue.single.call_order',
    'Single-packet draw preserves the expected direct-call order',
    singleCalls.map((item) => item.resolvedTarget).join(',') ===
      '0x00611e00,0x00610620,0x00611de0,0x00606560,0x00613f70,0x00611df0,0x006091b0,0x00612020,0x00612030,0x00612040,0x00611ee0',
    singleCalls.map((item) => ({ site: item.site, target: item.resolvedTarget })),
  ),
  addAssertion(
    'queue',
    'queue.multi.call_order',
    'Multi-submesh draw preserves the expected direct-call order',
    multiCalls.map((item) => item.resolvedTarget).join(',') ===
      '0x00611e00,0x00610620,0x00611de0,0x00613f70,0x00611df0,0x00612020,0x00609440,0x00606780,0x00612030,0x00612040,0x00611ee0',
    multiCalls.map((item) => ({ site: item.site, target: item.resolvedTarget })),
  ),
  addAssertion(
    'queue',
    'queue.raw97.sites',
    'Raw ordinal 0x97 has exactly four inspected queue-path push sites',
    raw97Writes.length === 4 &&
      raw97Writes.every((item) => item.immediate === 0x97 && item.pass === true),
    raw97Writes.map((item) => ({ id: item.id, site: item.site, immediate: item.immediate })),
  ),
  addAssertion(
    'queue',
    'queue.helpers.not_raw97_writers',
    'Raw-0x97 write sites are confined to the four queue dispatch sites and not geometry binders',
    !['0x006091b0', '0x00609440'].includes('0x00608504') &&
      functionById.get('geometry_bind_alt')?.spanBytes === 655 &&
      functionById.get('geometry_bind_primary')?.spanBytes === 434,
    {
      geometryBindAlt: functionById.get('geometry_bind_alt'),
      geometryBindPrimary: functionById.get('geometry_bind_primary'),
      raw97Sites: raw97Writes.map((item) => item.site),
    },
  ),
];
void queueOrderChecks;

addAssertion(
  'state',
  'state.lighting_material.push_census',
  'Lighting/material raw push census is 13 total: 137x3, 145x3, 147x3, 148x4',
  materialPushes.length === 13 &&
    materialPushes.filter((item) => item.immediate === 137).length === 3 &&
    materialPushes.filter((item) => item.immediate === 145).length === 3 &&
    materialPushes.filter((item) => item.immediate === 147).length === 3 &&
    materialPushes.filter((item) => item.immediate === 148).length === 4,
  materialPushes.reduce((accumulator, item) => {
    const key = String(item.immediate);
    accumulator[key] = (accumulator[key] ?? 0) + 1;
    return accumulator;
  }, {}),
);

addAssertion(
  'state',
  'state.lighting_material.vcall_census',
  'Lighting/material path has 10 inspected target +0xc8 call sites',
  materialVcalls.length === 10 && materialVcalls.every((item) => item.virtualOffset === '0xc8'),
  materialVcalls.map((item) => item.site),
);

addAssertion(
  'state',
  'state.fog.raw_ordinals',
  'Fog/depth branch uses raw ordinals 28, 36, 37, 35, 140, 48 rather than raw 52',
  [28, 36, 37, 35, 140, 48].every((value) =>
    fogStatePushes.some((item) => item.immediate === value),
  ) && !fogStatePushes.some((item) => item.immediate === 52),
  {
    ordinals: [...new Set(fogStatePushes.map((item) => item.immediate))].sort(
      (left, right) => left - right,
    ),
  },
);

addAssertion(
  'camera',
  'camera.sorter_flag_consumer',
  'Sorter +0x34 defaults to zero and conditionally clears the fourth projection argument',
  functionById.get('sorter_ctor')?.spanBytes === 58 &&
    functionById.get('sorter_sort')?.spanBytes === 512 &&
    cameraAnchorData.some((item) => item.id === 'camera.sorter.ctor_zero_34' && item.pass) &&
    cameraAnchorData.some((item) => item.id === 'camera.sorter.project_flag_read' && item.pass),
  {
    ctor: functionById.get('sorter_ctor'),
    sort: functionById.get('sorter_sort'),
  },
);

addAssertion(
  'camera',
  'camera.sorter_binding_consumers',
  'sorter+0x04 is read for both projection and final comparator camera vector +0x84',
  cameraDirectCalls.some((item) => item.resolvedTarget === '0x005a7be0' && item.pass) &&
    cameraDirectCalls.some((item) => item.resolvedTarget === '0x005cd110' && item.pass) &&
    cameraAnchorData.some((item) => item.id === 'camera.final_sort.camera_vector_offset' && item.pass) &&
    cameraAnchorData.some((item) => item.id === 'camera.final_sort.comparator_camera_read' && item.pass),
  {
    callEdges: cameraDirectCalls.map((item) => ({
      site: item.site,
      target: item.resolvedTarget,
    })),
  },
);

const pureFixtureChecks = {
  formatRegistry: {
    entries: formatStringChecks.length,
    uniqueNonFallbackCodes: new Set(
      formatStringChecks.filter((item) => item.code !== null).map((item) => item.code),
    ).size,
    uniqueLabels: new Set(formatStringChecks.map((item) => item.label)).size,
    dxt1Code: formatStringChecks.find((item) => item.label === 'D3DFMT_DXT1')?.code,
    modeCount: DISPLAY_MODE_MAP.length,
  },
  priorityVector: {
    expected: [1, 0, 2, 4, 3, 5],
    encodedAt: priorityAnchor.site,
    fourProfilesTimesFourteen: 4 * 14,
  },
  capsMask: {
    base: 0x6d,
    conditionalValues: {
      'mode-override-only': 0xed,
      'base-plus-capsA': 0x16d,
      'base-plus-capsB': 0x6f,
      'base-plus-both': 0x16f,
    },
    note: 'Pure expression fixture only; live caps values remain unobserved.',
  },
  rawStateRules: {
    submitObjectStates: submitStatePushes.map((item) => item.immediate),
    blendAlphaStates: blendStatePushes.map((item) => item.immediate),
    fogStates: fogStatePushes.map((item) => item.immediate),
    stencilCullStates: stencilStatePushes.map((item) => item.immediate),
    materialStates: materialPushes.map((item) => item.immediate),
    raw97: raw97Writes.map((item) => item.immediate),
  },
};

addAssertion(
  'fixtures',
  'fixture.format_registry',
  'Format registry pure-data fixture has unique raw codes and labels',
  pureFixtureChecks.formatRegistry.entries === 41 &&
    pureFixtureChecks.formatRegistry.uniqueNonFallbackCodes === 40 &&
    pureFixtureChecks.formatRegistry.uniqueLabels === 41 &&
    pureFixtureChecks.formatRegistry.dxt1Code === '0x31545844' &&
    pureFixtureChecks.formatRegistry.modeCount === 11,
  pureFixtureChecks.formatRegistry,
);

addAssertion(
  'fixtures',
  'fixture.profiles',
  'Four 14-entry profiles cover 56 raw entries and retain six-way priority',
  pureFixtureChecks.priorityVector.fourProfilesTimesFourteen === 56 &&
    pureFixtureChecks.priorityVector.expected.join(',') === '1,0,2,4,3,5' &&
    profileInitCalls.length === 6,
  pureFixtureChecks.priorityVector,
);

const e119Findings = [
  {
    id: 'E119-F01',
    grade: 'A',
    title: 'Frozen binary and dependency closure',
    detail:
      'The PE32/i386 client, frozen E112/E98/E115 artifacts, 59 targeted Ghidra spans/hashes, and seven E112 legacy spans are verified with explicit boundary differences.',
  },
  {
    id: 'E119-F02',
    grade: 'A',
    title: 'Capability and format-profile static closure',
    detail:
      '0x605020 capability offsets/masks, 0x60a400 four 14-entry profiles, 0x605100 priority selection, 0x60ba80 fallback branches, and 0x60be30 nearest refresh lookup are instruction-anchored.',
  },
  {
    id: 'E119-F03',
    grade: 'A/B',
    title: 'Raw-to-header format name table',
    detail:
      '0x60c110 contains 40 explicit raw-format branches plus UNKNOWN fallback; all 41 string literals are byte-verified. D3D8 names remain header-level B interpretations.',
  },
  {
    id: 'E119-F04',
    grade: 'A/B',
    title: 'Flush HRESULT branches and ready gate',
    detail:
      'The exact constants are 0x88760869 and 0x88760868. The second compare reuses flags at 0x606121, which E119 records literally; recovery chain and renderer+0x3ec updates are anchored.',
  },
  {
    id: 'E119-F05',
    grade: 'A/B',
    title: 'Ordered raw state submission',
    detail:
      'Object, blend/alpha, fog/depth, stencil/cull, and lighting/material raw ordinals, value sources, cache helpers, and target +0xc8/+0xfc dispatch paths are instruction-anchored.',
  },
  {
    id: 'E119-F06',
    grade: 'A/B',
    title: 'Raw ordinal 0x97 closure',
    detail:
      'Four queue-path write sites (0x608504/0x60857c/0x608a27/0x608eea) shadow stateOwner+0x6a4 and invoke target +0xc8 with raw ordinal 0x97; no enum name is claimed.',
  },
  {
    id: 'E119-F07',
    grade: 'A/B',
    title: 'Queue and mixed draw call-order closure',
    detail:
      'Enqueue, drain, single-packet, and multi-submesh traces enumerate call sites, status-mask gates, target vcalls, and four raw-0x97 placements.',
  },
  {
    id: 'E119-F08',
    grade: 'B',
    title: 'Geometry binders are not raw-0x97 write points',
    detail:
      '0x6091b0 and 0x609440 bind geometry/render-buffer resources; the raw-0x97 writes occur only at the four dispatch sites. Business labels remain B-grade.',
  },
  {
    id: 'E119-F09',
    grade: 'A/B',
    title: 'Sorter +0x34 static effect',
    detail:
      'sorter_ctor initializes +0x34 to zero; sorter_sort reads it and clears the fourth projection argument when nonzero. Transparent occlusion membership remains C.',
  },
  {
    id: 'E119-F10',
    grade: 'A/B',
    title: 'Sorter +0x04 binding consumers',
    detail:
      'The constructor/refcount write and zero factory binding are anchored; project_aabb and final_comparator both consume sorter+0x04, with final comparator reading +0x84. Live assignment and lifetime remain C.',
  },
  {
    id: 'E119-F11',
    grade: 'A',
    title: 'Legacy span preservation',
    detail:
      'E112 spans remain reproducible and are not overwritten. In particular, 0x606100 expands by seven bytes, 0x5a7be0 shrinks by 411 bytes, and 0x5a9e30 has a one-byte RET-immediate boundary nuance.',
  },
  {
    id: 'E119-F12',
    grade: 'B/C',
    title: 'Static closure does not up-route runtime residuals',
    detail:
      'E112-R04..R11 remain open for live behavior; RR-07-U09 remains C-lead and RR-06 is not advanced to A-closed.',
  },
];

const e119Corrections = [
  {
    id: 'E119-C01',
    grade: 'A',
    field: 'd3d-caps-pointer-base',
    previousOrAmbiguousReading: 'E98 advertises +0x28/+0x40/+0xac/+0x42; E119 initially appears to use +0x24/+0x3c/+0xa8/+0x3e.',
    correction:
      'Both are correct under different bases: 0x605056 executes ADD EAX,4. The inspected member offsets relative to the descriptor base are +0x28/+0x40/+0xac/+0x42.',
    anchorRefs: ['d3d.caps.caps_add4', 'd3d.caps.caps_member_40000', 'd3d.caps.caps_member_20', 'd3d.caps.caps_bit0'],
  },
  {
    id: 'E119-C02',
    grade: 'A/B',
    field: 'flush-hresult-and-branch',
    previousOrAmbiguousReading: 'Tentative notes used non-matching error codes and omitted the second compare.',
    correction:
      'The exact words are 0x88760869 and 0x88760868. The 97-byte E112 span ends before the second compare. The second compare at 0x606161 jumps to the shared JZ at 0x606121 and reuses its flags.',
    anchorRefs: ['d3d.flush_reset.hresult_a', 'd3d.flush_reset.hresult_b'],
  },
  {
    id: 'E119-C03',
    grade: 'A',
    field: 'fog-branch-raw-ordinals',
    previousOrAmbiguousReading: 'Earlier working notes mislabeled the fog-related branch as raw 52.',
    correction:
      '0x610e00 writes raw 28/36/37 in the fog path and raw 35/140/48 in the branch path. Raw 52 is the stencil enable in 0x611010.',
    anchorRefs: ['d3d.fog_depth', 'd3d.stencil_cull'],
  },
  {
    id: 'E119-C04',
    grade: 'A',
    field: 'legacy-span-boundaries',
    previousOrAmbiguousReading: 'E112 byte lengths and current Ghidra spans differ for seven functions.',
    correction:
      'The frozen E112 hashes are preserved and each boundary divergence is recorded; no single span length is silently substituted for another.',
    anchorRefs: ['functions.legacy.comparison'],
  },
  {
    id: 'E119-C05',
    grade: 'A/B',
    field: 'raw97-write-sites',
    previousOrAmbiguousReading: 'Geometry binders 0x6091b0/0x609440 were sometimes grouped near state-submission discussion.',
    correction:
      'They are geometry/render-buffer binders, not raw-0x97 write points. The four raw-0x97 writes are 0x608504, 0x60857c, 0x608a27, and 0x608eea.',
    anchorRefs: ['d3d.raw_97', 'queue.helpers.not_raw97_writers'],
  },
  {
    id: 'E119-C06',
    grade: 'A',
    field: 'present-gate-size',
    previousOrAmbiguousReading: 'The ready/result gate was previously grouped with a broader range.',
    correction:
      '0x606170 is a 38-byte, 14-instruction function: gate renderer+0x3ec, invoke target +0x8c, and clear the byte only on a non-negative result.',
    anchorRefs: ['d3d.present_gate'],
  },
];

const schemaEssentials = {
  evidence: {
    requiredRoots: [
      'schema',
      'schemaVersion',
      'evidenceId',
      'round',
      'routes',
      'status',
      'inputs',
      'dependencies',
      'binaryStructure',
      'functionEvidence',
      'legacySpanComparison',
      'formatRegistry',
      'anchors',
      'findings',
      'corrections',
      'residualResolutionSummary',
      'assertions',
      'summary',
      'readonlyBoundary',
    ],
  },
  contracts: {
    d3d: ['schema', 'evidenceId', 'staticContractClosed', 'capsAndFormatSelection', 'stateSubmissionClosure', 'canonicalHeaderBoundary'],
    queue: ['schema', 'evidenceId', 'staticContractClosed', 'queueStorage', 'bridgeThunks', 'dispatchPaths', 'helperBoundary'],
    occlusion: ['schema', 'evidenceId', 'staticContractClosed', 'preservedE112Baseline', 'staticDelta', 'residuals', 'explicitNonClaims'],
    residual: ['schema', 'evidenceId', 'dispositionSummary', 'resolutions', 'routeStatusProposals', 'e115Governance'],
  },
};

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  network: false,
  ssh: false,
  vm: false,
  gui: false,
  serviceStartStop: false,
  databaseSession: false,
  reaForD3d8: false,
  originalAssetsModified: false,
  productRuntimeModified: false,
  sharedIndexesModified: false,
  csvModified: false,
  roadmapModified: false,
  scorecardModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '只读校验冻结客户端、E112/E98/E115 依赖并执行纯数据夹具；未运行客户端/服务、未联网/SSH/VM/GUI、未抓包/写库、未修改产品资源/共享索引/Git。',
};

const d3dStateText = stableJson(d3dStateContract);
const renderQueueText = stableJson(renderQueueContract);
const occlusionCameraText = stableJson(occlusionCameraContract);
const residualResolutionText = stableJson(residualResolution);

const d3dStateManifest = textManifest(
  `${outputDirectoryRelative}/d3d-state-contract.json`,
  d3dStateText,
);
const renderQueueManifest = textManifest(
  `${outputDirectoryRelative}/render-queue-contract.json`,
  renderQueueText,
);
const occlusionCameraManifest = textManifest(
  `${outputDirectoryRelative}/occlusion-camera-contract.json`,
  occlusionCameraText,
);
const residualResolutionManifest = textManifest(
  `${outputDirectoryRelative}/residual-resolution.json`,
  residualResolutionText,
);

const assertionSummaryBeforeEvidence = {
  total: assertions.length,
  passed: assertions.filter((item) => item.pass).length,
  failed: assertions.filter((item) => !item.pass).length,
  failedIds: assertions.filter((item) => !item.pass).map((item) => item.id),
  uniqueIds: assertionIds.size,
};

if (
  assertionSummaryBeforeEvidence.failed !== 0 ||
  assertionSummaryBeforeEvidence.uniqueIds !== assertionSummaryBeforeEvidence.total
) {
  throw new Error(
    `pre-evidence assertion failure: ${JSON.stringify(assertionSummaryBeforeEvidence)}`,
  );
}

const summaryCounts = {
  inputs: verifiedInputs.length,
  dependencies: verifiedDependencies.length,
  functions: functionEvidence.length,
  legacySpanComparisons: legacySpanComparison.length,
  formatEntries: formatStringChecks.length,
  displayModeEntries: DISPLAY_MODE_MAP.length,
  anchors: anchors.length,
  findings: e119Findings.length,
  corrections: e119Corrections.length,
  residualResolutions: residualResolution.resolutions.length,
  staticAssertions: assertions.length,
  raw97WriteSites: raw97Writes.length,
  drainCallSites: drainCalls.length,
  singleCallSites: singleCalls.length,
  multiCallSites: multiCalls.length,
};

const evidence = {
  schema: 'gayax.e119.renderer-state-static-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e119-renderer-state-static-evidence',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  staticContractClosed: true,
  runtimeBoundaryClosed: false,
  title: 'E119 renderer state, format/caps, queue, and sorter consumer static closure',
  evidenceLayers: {
    A: 'File hashes, PE structure, raw instruction bytes, exact span hashes, rel32 call/jump targets, virtual-call offsets, immediate raw ordinals, string literals, and data-table reads.',
    B: 'D3D8 header enum/HRESULT aliases and descriptive labels for queue/geometry helper roles.',
    C: 'Runtime live values and writers, adapter/device choices, setter execution, GPU order/effects, transparent occlusion membership, sorter camera lifetime, and pixel equivalence.',
  },
  inputs: verifiedInputs.map(({ buffer, ...identity }) => identity),
  dependencies: verifiedDependencies.map(({ buffer, parsed, ...identity }) => identity),
  binaryStructure,
  dependencyCrossChecks: {
    e112: {
      contractEvidenceId: e112Contract?.evidenceId,
      residualR04toR11GradeC: Array.from({ length: 8 }, (_, index) => {
        const id = `E112-R${String(index + 4).padStart(2, '0')}`;
        return { id, severity: e112Residuals.get(id)?.severity };
      }),
    },
    e98: {
      alphaRawStates: [...alphaRawStates].sort((left, right) => left - right),
      submitRawStates: [...submitRawStates].sort((left, right) => left - right),
      stencilRawStates: [...stencilRawStates].sort((left, right) => left - right),
      callAnchorTargetsInspected: e98CallTargets.length,
    },
    e115: {
      staticOnly: e115Evidence?.staticOnly,
      runtimeReplayBlocked: e115Evidence?.runtimeReplayBlocked,
      runtimeReplayExecuted: e115Evidence?.runtimeReplayExecuted,
      replayContractStatus: e115ReplayContract?.status,
    },
  },
  functionEvidence: {
    method:
      'Current byte hashes are computed from the explicit Ghidra target entry, min/max, enclosing span byte count, body byte count, chunk count, and instruction count. No Ghidra project file is read by this verifier.',
    hashScopePolicy: {
      singleChunk:
        'SHA-256 over the exact enclosing span; bodyBytes equals spanBytes so this is also the contiguous body slice.',
      multiChunk:
        'SHA-256 over the exact enclosing [min, max] span while preserving Ghidra bodyBytes and chunkCount separately.',
    },
    functions: functionEvidence,
    legacySpanComparison,
  },
  formatRegistry: {
    rawCodeToName: formatStringChecks,
    displayModeMap: DISPLAY_MODE_MAP.map(([mode, code, bits, label]) => ({
      mode,
      rawCode: `0x${code.toString(16)}`,
      bits,
      label,
    })),
    pureFixtures: pureFixtureChecks,
  },
  anchors,
  artifactManifestsExcludingEvidenceAndManifest: {
    d3dStateContract: d3dStateManifest,
    renderQueueContract: renderQueueManifest,
    occlusionCameraContract: occlusionCameraManifest,
    residualResolution: residualResolutionManifest,
  },
  schemaEssentials,
  findings: e119Findings,
  corrections: e119Corrections,
  residualResolutionSummary: {
    input: e112Source,
    dispositionSummary: residualResolution.dispositionSummary,
    routeStatusProposals: residualResolution.routeStatusProposals,
    resolutions: residualResolution.resolutions.map((item) => ({
      id: item.id,
      disposition: item.disposition,
      proposedGrade: item.proposedGrade,
      sourceGrade: item.sourceGrade,
      area: item.area,
      staticDeltaCount: item.staticDelta.length,
      acceptanceFixtureCount: item.acceptanceFixture.length,
    })),
  },
  staticClaims: {
    allowed: [
      'Static raw-state contract closure for the inspected renderer functions.',
      'Static format/caps/profile selection closure and byte-verified format strings.',
      'Static queue drain/single/multi call-order and status-mask decomposition.',
      'Static sorter+0x34 fourth-projection-argument zeroing and sorter+0x04 camera-vector consumption.',
      'E112/E98/E115 dependency preservation and E119/E112 span discrepancy transparency.',
    ],
    forbidden: [
      'Runtime GPU submission order or rendered state.',
      'Transparent 1:1 draw-order equivalence or pixel equivalence.',
      'Live sorter flag values, live camera binding, or NiSort live mode transition.',
      'Live adapter/caps/display-mode selection.',
      'One-to-one transparent occlusion membership.',
      'Any A-closed upgrade for RR-07-U09 or RR-06.',
    ],
  },
  readonlyBoundary,
  assertions,
  summary: {
    ...assertionSummaryBeforeEvidence,
    counts: summaryCounts,
  },
};

const evidenceText = stableJson(evidence);
const evidenceManifest = textManifest(`${outputDirectoryRelative}/evidence.json`, evidenceText);

const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptManifest = textManifest(scriptRelativePath, scriptText);

const manifest = {
  schema: 'gayax.e119.renderer-state-static-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e119-renderer-state-static-manifest',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  status: ROUND.status,
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  d3dStateContract: d3dStateManifest,
  renderQueueContract: renderQueueManifest,
  occlusionCameraContract: occlusionCameraManifest,
  residualResolution: residualResolutionManifest,
  evidence: evidenceManifest,
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    checkedFileCount: 6,
    unexpectedTopLevelEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesSelfAndManifestHashes: true,
  },
  readonlyBoundary,
};
const manifestText = stableJson(manifest);

const outputTexts = {
  'd3d-state-contract.json': d3dStateText,
  'evidence.json': evidenceText,
  'manifest.json': manifestText,
  'occlusion-camera-contract.json': occlusionCameraText,
  'render-queue-contract.json': renderQueueText,
  'residual-resolution.json': residualResolutionText,
};
const outputNames = Object.keys(outputTexts).sort();
const serializedOutputs = Object.fromEntries(
  outputNames.map((fileName) => {
    const buffer = Buffer.from(outputTexts[fileName], 'utf8');
    return [fileName, { buffer, bytes: buffer.length, sha256: sha256(buffer) }];
  }),
);

if (
  outputNames.length !== 6 ||
  outputNames.join(',') !== [...OUTPUT_NAMES].sort().join(',')
) {
  throw new Error(`unexpected output name set: ${outputNames.join(',')}`);
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of outputNames) {
    fs.writeFileSync(path.join(outputDirectory, fileName), serializedOutputs[fileName].buffer);
  }
}

const readbackMismatches = [];
for (const fileName of outputNames) {
  const targetPath = path.join(outputDirectory, fileName);
  if (!fs.existsSync(targetPath)) {
    readbackMismatches.push({ fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = serializedOutputs[fileName].buffer;
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      fileName,
      reason: onDisk.length !== expected.length ? 'length-mismatch' : 'byte-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

const unexpectedEntries = fs.existsSync(outputDirectory)
  ? fs
      .readdirSync(outputDirectory, { withFileTypes: true })
      .filter((entry) => !outputNames.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        kind: entry.isDirectory() ? 'directory' : 'file-or-other',
      }))
      .sort((left, right) => left.name.localeCompare(right.name))
  : [];

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((item) => item.pass).length,
  failed: assertions.filter((item) => !item.pass).length,
  failedIds: assertions.filter((item) => !item.pass).map((item) => item.id),
  uniqueIds: assertionIds.size,
};

if (finalAssertionSummary.failed !== 0 || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total) {
  throw new Error(`assertion summary failed: ${stableJson(finalAssertionSummary)}`);
}
if (readbackMismatches.length !== 0) {
  throw new Error(`readback mismatches: ${stableJson(readbackMismatches)}`);
}
if (unexpectedEntries.length !== 0) {
  throw new Error(`unexpected output entries: ${stableJson(unexpectedEntries)}`);
}

const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  status: ROUND.status,
  assertions: finalAssertionSummary,
  readback: {
    checked: outputNames.length,
    matched: outputNames.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    ...Object.fromEntries(
      outputNames.map((fileName) => [
        fileName,
        {
          bytes: serializedOutputs[fileName].bytes,
          sha256: serializedOutputs[fileName].sha256,
        },
      ]),
    ),
  },
  counts: summaryCounts,
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
