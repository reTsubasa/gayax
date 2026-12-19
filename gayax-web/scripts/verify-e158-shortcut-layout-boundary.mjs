#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

export const SCHEMA_VERSION = 1;
export const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 136,
  evidenceId: 'E158',
  issue: 140,
  routeKey: 'R136E158',
  primaryRoutes: Object.freeze(['RR-16']),
  relatedRoutes: Object.freeze([]),
  status: 'B-partial',
});

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e158-shortcut-layout-boundary';
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e158-shortcut-layout-boundary.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/rf-e158-shortcut-layout-boundary.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-136-RR-16-E158-快捷栏独立结构边界与跨槽别名纠偏静态闭环.md';
export const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);

export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const EVIDENCE_STATUS = 'static-and-model-verified';
export const DOCUMENT_SCHEMAS = Object.freeze({
  schema: 'gayax-e158-shortcut-layout-boundary-v1-schema',
  contract: 'gayax-e158-shortcut-layout-boundary-v1-contract',
  evidence: 'gayax-e158-shortcut-layout-boundary-v1-evidence',
  residuals: 'gayax-e158-shortcut-layout-boundary-v1-residuals',
  manifest: 'gayax-e158-shortcut-layout-boundary-v1-manifest',
});
export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  networkAccess: false,
  sshAccess: false,
  dbAccess: false,
  vmOrGuiInvocation: false,
  serviceStartStop: false,
  injectionOrCapture: false,
  originalCodeExecution: false,
  productCodeModified: false,
  sharedRoutesModified: false,
  sharedScorecardModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
  syntheticModelExecution: true,
});
export const ROUTE_STATUS_PROPOSAL = Object.freeze({
  routeId: 'RR-16',
  currentStatus: 'B-partial',
  proposedStatus: 'B-partial',
  unitId: 'E118-R04',
  unitDisposition: 'static-closure-proposed-runtime-residual-open',
  staticClosureClaim:
    '快捷栏 0..99 独立布局、E118 数值地址等价的语义纠偏、macro99 与 craftskill 不重叠边界已静态闭合。',
  runtimeBoundary:
    '在线 DB 字符集/失败注入、真实客户端 0..99 UI 与端到端协议回放仍由 E158-R01..R06 跟踪；不提议升级 RR-16。',
  sharedLedgerTouched: false,
});
export const FINDINGS = Object.freeze([
  Object.freeze({
    id: 'E158-F01',
    grade: 'A',
    statement:
      '真实快捷栏入口基址为 player+0xb9d8+macro*0x8c；player+0xb9d0 是 itemsWeight float32，0xb9d4..0xb9d8 为 4 B padding；每项 0x8c B，100 项占 0xb9d8..0xf088。',
    boundary: '静态 x86/ELF 与确定性内存模型；未连接在线服务。',
  }),
  Object.freeze({
    id: 'E158-F02',
    grade: 'A',
    statement:
      'E118 以 B=player+0xb9d0 命名的数值地址 mainId+8、text+0xa、itemId+0x8c、type+0x90、index+0x91 全部与真实字段数值重合，但 B 比真实结构基址早 8 B，且 itemId 属于当前项的 +0x84，不是下一 macro 基址。',
    boundary: '只纠正静态语义；冻结 E118 文件不被改写，由 root 集成共享台账时同步说明。',
  }),
  Object.freeze({
    id: 'E158-F03',
    grade: 'A',
    statement:
      'macro99 基址 0xeffc，mainId 0xeffc..0xeffe，text 0xeffe..0xf07e，itemId 0xf080..0xf084，type 0xf084，index 0xf085，尾 padding 0xf086..0xf088；数组后另有 0xf088..0xf08c padding，craftSkillLevels 从 0xf08c 开始，macro99 不越界且不与 craftskill 重叠。',
    boundary: '假设 macro100 基址 0xf088 会侵入尾部 padding 与 craftSkillLevels，所有受审入口均严格拒绝 >99。',
  }),
  Object.freeze({
    id: 'E158-F04',
    grade: 'A',
    statement:
      '0x8033、0x8384、0x8108 入口均严格检查 u16 macro<=99；0x8384 先写 mainId/itemType/itemIndex 并清零 128 B text，负 held 查找保留部分写且不发送/不保存；正查找写 itemId 并把 held binding 设为 macro+1。',
    boundary: '测试夹具覆盖 -2 查找与空 itemInstance 的未检查解引用边界；不声称在线崩溃或利用。',
  }),
  Object.freeze({
    id: 'E158-F05',
    grade: 'A',
    statement:
      'read_player_shortcut 查询最多 100 行并逐行检查 0..99；0xffff 复制 128 B text，0xfffe 写入 u32 itemId 与 u8 type/index，普通行只写 mainText[0]=0。save_player_shortcut 先全删再按 0..99 顺序插入非零项，0xffff 编码 128 B 十六进制 String，0xfffe 写 ItemId/SlotType/SlotIdx，函数跨度内无事务。',
    boundary: '确定性静态行模型，不等价于真实 MySQL 列截断、字符集、失败注入或并发保存。',
  }),
  Object.freeze({
    id: 'E158-F06',
    grade: 'A',
    statement:
      'craftSkillLevels 为 20 个 u8（0xf08c..0xf0a0），craftSkillExp 为 20 个 u32（0xf0a0..0xf0f0）；read 在无行时仅清这两段，save 按 cs01..cs20 顺序更新。itemsWeight float32 位于 0xb9d0，inc/dec 只改该 dword。',
    boundary: '相邻结构静态边界已闭合；真实表 schema、NULL/默认值与跨保存并发仍未在线验证。',
  }),
]);
export const CORRECTIONS = Object.freeze([
  Object.freeze({
    id: 'E158-C01',
    frozenSource: 'E118-F10 / E118 implementation requirement',
    priorStatement:
      'B=player+macroId*0x8c+0xb9d0；mainId=B+0x08、text=B+0x0a、itemId=B+0x8c、type=B+0x90、index=B+0x91。',
    correctedStatement:
      '真实 entryBase=player+0xb9d8+macroId*0x8c；字段相对真实基址为 mainId+0x00、text+0x02、itemId+0x84、type+0x88、index+0x89；原 B 只是早 8 B 的地址别名。',
    numericParity: true,
  }),
  Object.freeze({
    id: 'E158-C02',
    frozenSource: 'E118-F10 boundary / E118-R residual',
    priorStatement:
      'itemId 起点等于下一 macro 基址，形成跨槽别名；macro99 尾字段边界待澄清。',
    correctedStatement:
      'itemId 距下一真实 macro 基址仍有 8 B（下一项 mainId/text），无跨槽别名；E118 所称下一基址实际是当前 itemId 的数值别名。macro99 终止于 0xf088，距 craftSkillLevels 0xf08c 还有 4 B tail padding。',
    numericParity: true,
  }),
  Object.freeze({
    id: 'E158-C03',
    frozenSource: 'E158 static anchor cross-check',
    priorStatement:
      'save_player_shortcut 的 itemType/itemIndex 读取锚点名称需与真实访存语义一致。',
    correctedStatement:
      '0x08081a68 读 entry+0x89(itemIndex) 并作为 SlotIdx 实参；0x08081a8b 读 entry+0x88(itemType) 并作为 SlotType 实参；调用按 SlotIdx→SlotType→ItemId 压栈，与 SQL 占位顺序一致。',
    numericParity: true,
  }),
]);
export const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E158-I01',
    area: 'canonical-layout',
    requirement:
      'Web/服务端重实现必须暴露独立 100 项 shortcut 数据结构，使用真实基址 0xb9d8、stride 0x8c 与字段 +0x00/+0x02/+0x84/+0x88/+0x89；允许保留 E118 数值地址兼容测试，但不得把 B=0xb9d0 当作 entry base 或序列化结构。',
    residualIds: Object.freeze(['E158-R02']),
  }),
  Object.freeze({
    id: 'E158-I02',
    area: 'strict-boundaries',
    requirement:
      '所有入站修改和数据库行应用必须对 macro 做 0..99 严格检查；100、负数转换值、u16 65535 均拒绝。队列/数组后保留 4 B padding，craftskill 20+20 项不得与快捷栏共享索引或写入器。',
    residualIds: Object.freeze(['E158-R04']),
  }),
  Object.freeze({
    id: 'E158-I03',
    area: 'mutation-order',
    requirement:
      '物品快捷栏更新必须复现“先写 mainId/type/index 并清 128 B text，再查找 held；负结果保留部分写且不发送/不保存；成功写 itemId 并把 held binding 设为 macro+1”的顺序；生产实现需在正查找空实例时显式失败而非解引用。',
    residualIds: Object.freeze(['E158-R02', 'E158-R04']),
  }),
  Object.freeze({
    id: 'E158-I04',
    area: 'database-roundtrip',
    requirement:
      'DB 读写必须保持 100 行上限、0..99 行过滤、普通/0xffff/0xfffe 三类哨兵、128 B 十六进制字符串、u32 ItemId 与 u8 SlotType/SlotIdx；保存顺序为先 delete 再按 0..99 插入非零项，并显式报告原版无事务的失败域。',
    residualIds: Object.freeze(['E158-R01', 'E158-R03', 'E158-R05']),
  }),
  Object.freeze({
    id: 'E158-I05',
    area: 'neighbor-regions',
    requirement:
      'itemsWeight 固定为 0xb9d0 float32，快捷栏写入不得触碰 0xb9d0..0xb9d8；craftSkill read/save 仅使用 0xf08c..0xf0f0，20 项顺序与 cs01..cs20 字段命名必须稳定。',
    residualIds: Object.freeze(['E158-R02']),
  }),
  Object.freeze({
    id: 'E158-I06',
    area: 'readback-and-runtime-boundary',
    requirement:
      '静态契约与五文件产物必须支持确定性双写、逐字节回读、严格五项集合与输入/输出篡改拒绝；报告与产物不得把离线夹具表述为在线 DB/抓包/客户端 1:1 已验证。',
    residualIds: Object.freeze(['E158-R06']),
  }),
]);
export const FAILURE_FALLBACK_RULES = Object.freeze([
  Object.freeze({
    id: 'E158-FR01',
    trigger: '输入或冻结依赖字节/SHA/结构不匹配',
    action: '立即失败，不写入输出，不生成或升级任何静态闭合声明。',
  }),
  Object.freeze({
    id: 'E158-FR02',
    trigger: '布局审计出现重叠、缺口、越界、跨槽重叠或 craft 重叠',
    action: '立即失败，保留现有安全基线，禁止按旧 E118 基址落产品代码。',
  }),
  Object.freeze({
    id: 'E158-FR03',
    trigger: '输出目录缺失、含额外/非普通/符号链接条目，或回读字节漂移',
    action: 'verify 模式立即失败；write 模式在写入前拒绝非安全目录，不删除用户文件。',
  }),
  Object.freeze({
    id: 'E158-FR04',
    trigger: '运行态验证或在线回放尚不可用',
    action: '保持 E158-R01..R06 与 RR-16/B-partial，不以静态模型替代动态证据。',
  }),
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
export const projectRoot = path.resolve(scriptDirectory, '..');
export const repoRoot = path.resolve(projectRoot, '..');
export const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e158-shortcut-layout-boundary',
);
export const defaultReportPath = path.join(repoRoot, REPORT_RELATIVE_PATH);
export const defaultTestPath = path.join(repoRoot, TEST_RELATIVE_PATH);

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  }),
]);

export const DEPENDENCY_SPECS = Object.freeze([
  Object.freeze({
    id: 'e118_evidence',
    role: 'frozen-e118-shortcut-handler-evidence',
    logicalPath:
      'gayax-web/output/reverse-e118-protocol-handlers/evidence.json',
    bytes: 644_931,
    sha256:
      'e8998dbcde89158dcac2f79cef6ee6586b17eb95f561498e71e9b6a3aae050ae',
    schema: 'gayax-e118-protocol-handlers-evidence-v1',
    evidenceId: 'E118',
    assertions: 637,
  }),
  Object.freeze({
    id: 'e130_evidence',
    role: 'frozen-e130-shortcut-sender-evidence',
    logicalPath:
      'gayax-web/output/reverse-e130-input-hotkeys/evidence.json',
    bytes: 378_854,
    sha256:
      '0bb69849b942a4d4ce064bcc4c34940f83035f2db60adf3ada7129ddc7c2cf48',
    schema: 'gayax-e130-input-hotkeys-evidence-v1',
    evidenceId: 'E130',
    assertions: 228,
  }),
  Object.freeze({
    id: 'e152_evidence',
    role: 'frozen-e152-items-weight-evidence',
    logicalPath:
      'gayax-web/output/reverse-e152-movement-speed-animation-input/evidence.json',
    bytes: 300_801,
    sha256:
      '4e5b9986a57598e98d1be6bce4f99b661fbfb73b273db34c9fb3cc449fb531ec',
    schema: 'gayax-e152-movement-speed-animation-input-v1-evidence',
    evidenceId: 'E152',
    assertions: 243,
  }),
]);

export const SERVER_FUNCTION_SPANS = Object.freeze([
  Object.freeze({
    id: 'DoUpPlayerShortcut',
    address: 0x080840b4,
    size: 347,
    sha256:
      '8ecb467de1ffc857bc3b1d21220b9200818c7ff46fa9a6235ddb0dcd63a3cdca',
    role: 'incoming shortcut slot update',
  }),
  Object.freeze({
    id: 'DoUpPlayerShortcutItem',
    address: 0x08084210,
    size: 612,
    sha256:
      'a2bf290e4e80fb51a0486a69846421853d411ec1f2970100f0cbbdd6b3c6ab29',
    role: 'incoming item binding update',
  }),
  Object.freeze({
    id: 'DoUpDeletePlayerShortcut',
    address: 0x08083e30,
    size: 641,
    sha256:
      '6d5e51d92049174284db9a909fe2925be829f10cdb7c0b62ac7521f3f09fc6ee',
    role: 'incoming shortcut deletion',
  }),
  Object.freeze({
    id: 'read_player_shortcut',
    address: 0x0807bbe0,
    size: 887,
    sha256:
      '529d67a1a677c71e8c7ad894ff0aa72acf7bd688dcd5aad6a4f8c956d5eca826',
    role: 'DB-to-player shortcut load',
  }),
  Object.freeze({
    id: 'save_player_shortcut',
    address: 0x08081828,
    size: 1274,
    sha256:
      'b1471c1abcae9563eeb1acc0c9b1ab695552bade2e29244c59f760933c9029e8',
    role: 'player-to-DB shortcut save',
  }),
  Object.freeze({
    id: 'send_player_shortcut',
    address: 0x080852d8,
    size: 410,
    sha256:
      '18c02c117a0a17e502f49fb4817f951a29498786b384d7b33d722e24b0ed6259',
    role: 'standard shortcut projection for slots 0..99',
  }),
  Object.freeze({
    id: 'send_player_shortcut97',
    address: 0x08085474,
    size: 526,
    sha256:
      '3ad179c2eb8121dd09501b927edc64e2f07c30d444150fdf2b2e8f18661d1838',
    role: 'binding-aware shortcut projection for slots 0..99',
  }),
  Object.freeze({
    id: 'set_default_shortcut',
    address: 0x08077418,
    size: 194,
    sha256:
      '774bf696e001f591f23d68c40ad15a86a78b0fef32e62fd44652c847f3577409',
    role: 'default macro 0 and macro 5..9 initializer',
  }),
  Object.freeze({
    id: 'read_player_craftskill',
    address: 0x0807a2ac,
    size: 716,
    sha256:
      'd40ede82605502cc42a304e846902bb21d891bcf042652f206b4758df9e90f36',
    role: 'craftskill load adjacent to shortcut array',
  }),
  Object.freeze({
    id: 'save_player_craftskill',
    address: 0x0807ea3c,
    size: 735,
    sha256:
      'c3843bc2036354b811951a04e5566bc3bb3168cc689d6f66ff9ddee2a63789a9',
    role: 'craftskill save adjacent to shortcut array',
  }),
  Object.freeze({
    id: 'get_speedmod_by_itemsweight',
    address: 0x0808733c,
    size: 120,
    sha256:
      'a13717f012ed1d6d928357c3d14f909c5e8ca0b5d2604e52d44aa33e65e72c9e',
    role: 'float32 itemsWeight read at +0xb9d0',
  }),
  Object.freeze({
    id: 'inc_player_items_weight',
    address: 0x080871a8,
    size: 403,
    sha256:
      '481fa6a38e9022ca9de574cc06be912cfd304a748bc6e2c41657cf2664d86b1b',
    role: 'float32 itemsWeight increment at +0xb9d0',
  }),
  Object.freeze({
    id: 'dec_player_items_weight',
    address: 0x080876ec,
    size: 311,
    sha256:
      '121b13160eb5ef87e4c58cb2f1f2a83062e2c42ee3ce7903988beb3cd1596fcb',
    role: 'float32 itemsWeight decrement at +0xb9d0',
  }),
  Object.freeze({
    id: 'request_save_player_shortcut',
    address: 0x0807d510,
    size: 62,
    sha256:
      'e8282fc174c7b0e3a95c2b2b4d410a7e31fd9d8386cd220a32bb08b3ee0507e9',
    role: 'flags shortcut persistence dirty bit 0x40',
  }),
  Object.freeze({
    id: 'request_save_player_craftskill',
    address: 0x0807d650,
    size: 64,
    sha256:
      '3527ae489509c92c4037c9fa70086938066ed0a67ee08a6644e1e411629b2e84',
    role: 'flags craftskill persistence dirty bit 0x800',
  }),
]);

export const TEXT_SECTION_SPEC = Object.freeze({
  name: '.text',
  address: 0x0804a250,
  fileOffset: 0x0000_2250,
  size: 1_004_384,
});

export const LAYOUT_SPEC = Object.freeze({
  playerBase: 0x1000_0000,
  windowStart: 0x0000_b9d0,
  windowEndExclusive: 0x0000_f0f0,
  itemsWeight: Object.freeze({
    name: 'itemsWeight',
    type: 'f32',
    offset: 0x0000_b9d0,
    size: 4,
  }),
  preShortcutPadding: Object.freeze({
    name: 'preShortcutPadding',
    type: 'padding',
    offset: 0x0000_b9d4,
    size: 4,
  }),
  shortcutArray: Object.freeze({
    name: 'shortcuts',
    offset: 0x0000_b9d8,
    count: 100,
    stride: 0x8c,
    totalSize: 0x36b0,
    endExclusive: 0x0000_f088,
  }),
  shortcutTailPadding: Object.freeze({
    name: 'shortcutTailPadding',
    type: 'padding',
    offset: 0x0000_f088,
    size: 4,
  }),
  craftSkillLevels: Object.freeze({
    name: 'craftSkillLevels',
    type: 'u8[20]',
    offset: 0x0000_f08c,
    count: 20,
    elementSize: 1,
    size: 20,
  }),
  craftSkillExp: Object.freeze({
    name: 'craftSkillExp',
    type: 'u32[20]',
    offset: 0x0000_f0a0,
    count: 20,
    elementSize: 4,
    size: 80,
  }),
  fields: Object.freeze([
    Object.freeze({
      name: 'mainId',
      type: 'u16',
      relativeOffset: 0x00,
      size: 2,
    }),
    Object.freeze({
      name: 'mainText',
      type: 'u8[128]',
      relativeOffset: 0x02,
      size: 128,
    }),
    Object.freeze({
      name: 'padding82',
      type: 'padding',
      relativeOffset: 0x82,
      size: 2,
    }),
    Object.freeze({
      name: 'itemId',
      type: 'u32',
      relativeOffset: 0x84,
      size: 4,
    }),
    Object.freeze({
      name: 'itemType',
      type: 'u8',
      relativeOffset: 0x88,
      size: 1,
    }),
    Object.freeze({
      name: 'itemIndex',
      type: 'u8',
      relativeOffset: 0x89,
      size: 1,
    }),
    Object.freeze({
      name: 'padding8a',
      type: 'padding',
      relativeOffset: 0x8a,
      size: 2,
    }),
  ]),
});

export const E118_BASE_DELTA = 8;
export const SHORTCUT_FIELD_NAMES = Object.freeze(
  LAYOUT_SPEC.fields.map((field) => field.name),
);

export const RAW_ANCHORS = Object.freeze([
  Object.freeze({ id: 'shortcut_up.macro_guard_0_63', functionId: 'DoUpPlayerShortcut', address: 0x0808411c, size: 8, hex: '8b450c6683780a63' }),
  Object.freeze({ id: 'shortcut_up.main_id_read', functionId: 'DoUpPlayerShortcut', address: 0x08084166, size: 10, hex: '05d0b90000668b440808' }),
  Object.freeze({ id: 'shortcut_up.main_id_store', functionId: 'DoUpPlayerShortcut', address: 0x0808418d, size: 18, hex: '8d90d0b900008b450c668b400c6689440a08' }),
  Object.freeze({ id: 'shortcut_up.text_store_b9da', functionId: 'DoUpPlayerShortcut', address: 0x080841c4, size: 14, hex: '0345f405dab9000050e87e5ffcff' }),
  Object.freeze({ id: 'shortcut_up.send_call', functionId: 'DoUpPlayerShortcut', address: 0x080841f7, size: 5, hex: 'e84cf6feff' }),
  Object.freeze({ id: 'shortcut_up.save_call', functionId: 'DoUpPlayerShortcut', address: 0x08084205, size: 5, hex: 'e80693ffff' }),
  Object.freeze({ id: 'shortcut_item.macro_guard_0_63', functionId: 'DoUpPlayerShortcutItem', address: 0x08084280, size: 8, hex: '8b450c6683780a63' }),
  Object.freeze({ id: 'shortcut_item.type_store', functionId: 'DoUpPlayerShortcutItem', address: 0x0808431c, size: 16, hex: '8d9050ba00008b450c8a400e88440a10' }),
  Object.freeze({ id: 'shortcut_item.index_store', functionId: 'DoUpPlayerShortcutItem', address: 0x08084345, size: 16, hex: '8d9050ba00008b450c8a400f88440a11' }),
  Object.freeze({ id: 'shortcut_item.text_zero_128', functionId: 'DoUpPlayerShortcutItem', address: 0x08084355, size: 46, hex: '83ec0468800000006a008b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0020345e805dab9000050e8550efeff' }),
  Object.freeze({ id: 'shortcut_item.lookup_negative', functionId: 'DoUpPlayerShortcutItem', address: 0x0808439d, size: 11, hex: '837df0007905e9c7000000' }),
  Object.freeze({ id: 'shortcut_item.item_id_store', functionId: 'DoUpPlayerShortcutItem', address: 0x080843be, size: 45, hex: '8b5de88b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0028d8850ba00008d430c89c28b45ec8b4008890411' }),
  Object.freeze({ id: 'shortcut_item.held_binding_plus_one', functionId: 'DoUpPlayerShortcutItem', address: 0x080843eb, size: 15, hex: '8b55ec8b450c668b400a4066894214' }),
  Object.freeze({ id: 'shortcut_item.send_call', functionId: 'DoUpPlayerShortcutItem', address: 0x0808442b, size: 5, hex: 'e8c0f4feff' }),
  Object.freeze({ id: 'shortcut_item.save_call', functionId: 'DoUpPlayerShortcutItem', address: 0x08084467, size: 5, hex: 'e8a490ffff' }),
  Object.freeze({ id: 'shortcut_delete.macro_guard_0_63', functionId: 'DoUpDeletePlayerShortcut', address: 0x08083ea0, size: 8, hex: '8b450c6683780a63' }),
  Object.freeze({ id: 'shortcut_delete.true_base_b9d8', functionId: 'DoUpDeletePlayerShortcut', address: 0x08083edc, size: 33, hex: '8b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0020345f405d8b900008945e8' }),
  Object.freeze({ id: 'shortcut_delete.item_id_compare_0x84', functionId: 'DoUpDeletePlayerShortcut', address: 0x08083f2c, size: 15, hex: '8b45ec8b55e88b40083b8284000000' }),
  Object.freeze({ id: 'shortcut_delete.clear_main_id', functionId: 'DoUpDeletePlayerShortcut', address: 0x08083fd4, size: 12, hex: '05d0b9000066c74408080000' }),
  Object.freeze({ id: 'shortcut_delete.clear_item_id', functionId: 'DoUpDeletePlayerShortcut', address: 0x08083ff9, size: 18, hex: '8d9050ba00008d410c89c0c7040200000000' }),
  Object.freeze({ id: 'shortcut_delete.clear_text_128', functionId: 'DoUpDeletePlayerShortcut', address: 0x08084051, size: 46, hex: '83ec0468800000006a008b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0020345f405dab9000050e85911feff' }),
  Object.freeze({ id: 'shortcut_read.query_limit_100', functionId: 'read_player_shortcut', address: 0x0807bc05, size: 19, hex: '83ec0c6a64ff3574731608ff750c6880861408' }),
  Object.freeze({ id: 'shortcut_read.index_guard_0_99', functionId: 'read_player_shortcut', address: 0x0807bd59, size: 20, hex: '83bde0dfffff00780e83bde0dfffff637f05eb23' }),
  Object.freeze({ id: 'shortcut_read.main_id_store', functionId: 'read_player_shortcut', address: 0x0807bdc2, size: 10, hex: '05d0b9000066895c0808' }),
  Object.freeze({ id: 'shortcut_read.main_id_minus_one_branch', functionId: 'read_player_shortcut', address: 0x0807bde4, size: 13, hex: '05d0b9000066837c0808ff753b' }),
  Object.freeze({ id: 'shortcut_read.text_copy_128', functionId: 'read_player_shortcut', address: 0x0807bdf1, size: 54, hex: '83ec0468800000008b85f0dfffff83c008ff308b95e0dfffff89d0c1e00301d0c1e00229d0c1e00203450805dab9000050e859e1fcff' }),
  Object.freeze({ id: 'shortcut_read.text_zero_else', functionId: 'read_player_shortcut', address: 0x0807be44, size: 10, hex: '05d0b90000c644080a00' }),
  Object.freeze({ id: 'shortcut_read.item_sentinel_branch', functionId: 'read_player_shortcut', address: 0x0807be66, size: 17, hex: '05d0b9000066837c0808fe0f85b6000000' }),
  Object.freeze({ id: 'shortcut_read.item_id_store', functionId: 'read_player_shortcut', address: 0x0807be91, size: 38, hex: '8b4d088b95e0dfffff89d0c1e00301d0c1e00229d0c1e0028d9050ba00008d410c89c0891c02' }),
  Object.freeze({ id: 'shortcut_read.item_type_store', functionId: 'read_player_shortcut', address: 0x0807bee9, size: 9, hex: '0550ba0000885c0810' }),
  Object.freeze({ id: 'shortcut_read.item_index_store', functionId: 'read_player_shortcut', address: 0x0807bf24, size: 9, hex: '0550ba0000885c0811' }),
  Object.freeze({ id: 'shortcut_save.loop_0_99', functionId: 'save_player_shortcut', address: 0x080818d0, size: 21, hex: 'c785f4dfffff0000000089f683bdf4dfffff637e07' }),
  Object.freeze({ id: 'shortcut_save.skip_zero_main_id', functionId: 'save_player_shortcut', address: 0x08081904, size: 18, hex: '05d0b9000066837c0808007507e9e3030000' }),
  Object.freeze({ id: 'shortcut_save.string_branch', functionId: 'save_player_shortcut', address: 0x08081942, size: 17, hex: '05d0b9000066837c0808ff0f85d1000000' }),
  Object.freeze({ id: 'shortcut_save.string_hex_loop_0_127', functionId: 'save_player_shortcut', address: 0x080819a8, size: 14, hex: '83bdf0dfffff7f7e07e99d010000' }),
  Object.freeze({ id: 'shortcut_save.item_branch', functionId: 'save_player_shortcut', address: 0x08081a3c, size: 17, hex: '05d0b9000066837c0808fe0f85bb000000' }),
  Object.freeze({ id: 'shortcut_save.item_id_read', functionId: 'save_player_shortcut', address: 0x08081aae, size: 14, hex: '8d9050ba00008d410c89c0ff3402' }),
  Object.freeze({ id: 'shortcut_save.item_index_read', functionId: 'save_player_shortcut', address: 0x08081a68, size: 10, hex: '0550ba00000fb6440811' }),
  Object.freeze({ id: 'shortcut_save.item_type_read', functionId: 'save_player_shortcut', address: 0x08081a8b, size: 10, hex: '0550ba00000fb6440810' }),
  Object.freeze({ id: 'shortcut_send.loop_0_99', functionId: 'send_player_shortcut', address: 0x0808533c, size: 11, hex: '837df4637e06e929010000' }),
  Object.freeze({ id: 'shortcut_send.zero_source_0x94', functionId: 'send_player_shortcut', address: 0x0808534b, size: 19, hex: '68940000006a008d8548ffffff50e87afefdff' }),
  Object.freeze({ id: 'shortcut_send.main_id_load', functionId: 'send_player_shortcut', address: 0x08085376, size: 10, hex: '05d0b900000fb7440808' }),
  Object.freeze({ id: 'shortcut_send.text_copy_128', functionId: 'send_player_shortcut', address: 0x0808540a, size: 50, hex: '83ec0468800000008b55f489d0c1e00301d0c1e00229d0c1e00203450c05dab90000508d8548ffffff83c01450e8144dfcff' }),
  Object.freeze({ id: 'shortcut_send97.loop_0_99', functionId: 'send_player_shortcut97', address: 0x080854d8, size: 11, hex: '837df4637e06e99d010000' }),
  Object.freeze({ id: 'shortcut_send97.zero_source_0x9c', functionId: 'send_player_shortcut97', address: 0x080854e7, size: 19, hex: '689c0000006a008d8548ffffff50e8defcfdff' }),
  Object.freeze({ id: 'shortcut_send97.item_id_read', functionId: 'send_player_shortcut97', address: 0x080855bf, size: 14, hex: '8d9050ba00008d410c89c08b0402' }),
  Object.freeze({ id: 'shortcut_send97.item_type_read', functionId: 'send_player_shortcut97', address: 0x080855e8, size: 15, hex: '0550ba00008a440810888560ffffff' }),
  Object.freeze({ id: 'shortcut_send97.item_index_read', functionId: 'send_player_shortcut97', address: 0x0808560c, size: 15, hex: '0550ba00008a440811888561ffffff' }),
  Object.freeze({ id: 'shortcut_send97.text_copy_128', functionId: 'send_player_shortcut97', address: 0x0808561b, size: 50, hex: '83ec0468800000008b55f489d0c1e00301d0c1e00229d0c1e00203450c05dab90000508d8548ffffff83c01a50e8034bfcff' }),
  Object.freeze({ id: 'shortcut_weight.speedmod_load_f32', functionId: 'get_speedmod_by_itemsweight', address: 0x08087350, size: 15, hex: '8b55fc8b4508db404cd982d0b90000' }),
  Object.freeze({ id: 'shortcut_weight.inc_add_store_f32', functionId: 'inc_player_items_weight', address: 0x08087245, size: 15, hex: 'd980d0b90000d8450cd99ad0b90000' }),
  Object.freeze({ id: 'shortcut_weight.dec_sub_store_f32', functionId: 'dec_player_items_weight', address: 0x08087769, size: 15, hex: 'd980d0b90000d8650cd99ad0b90000' }),
  Object.freeze({ id: 'shortcut_default.macro0_main_id_b9d8', functionId: 'set_default_shortcut', address: 0x0807747c, size: 12, hex: '8b450866c780d8b90000db07' }),
  Object.freeze({ id: 'shortcut_default.macro5_main_id_bc94', functionId: 'set_default_shortcut', address: 0x08077423, size: 12, hex: '8b450866c78094bc0000e9fd' }),
  Object.freeze({ id: 'craft_read.zero_levels_f08c', functionId: 'read_player_craftskill', address: 0x0807a3cd, size: 21, hex: '83ec046a146a008b4508058cf0000050e8f6adfeff' }),
  Object.freeze({ id: 'craft_read.zero_exps_f0a0', functionId: 'read_player_craftskill', address: 0x0807a3e5, size: 21, hex: '83ec046a506a008b450805a0f0000050e8deadfeff' }),
  Object.freeze({ id: 'craft_read.level_store_folded_f08c', functionId: 'read_player_craftskill', address: 0x0807a501, size: 23, hex: '8b45088b95e4ddffff81c280f0000083c00c89c0880c02' }),
  Object.freeze({ id: 'craft_read.exp_store_f0a0', functionId: 'read_player_craftskill', address: 0x0807a53b, size: 22, hex: '8b55088b85e4ddffff89c0c1e00205a0f00000890c10' }),
  Object.freeze({ id: 'craft_save.loop_0_19', functionId: 'save_player_craftskill', address: 0x0807ea88, size: 12, hex: '83bdf4eeffff137e03eb7d90' }),
  Object.freeze({ id: 'craft_save.level_read_folded_f08c', functionId: 'save_player_craftskill', address: 0x0807eabe, size: 15, hex: '81c280f0000083c00c89c00fb60402' }),
  Object.freeze({ id: 'craft_save.exp_read_f0a0', functionId: 'save_player_craftskill', address: 0x0807ea94, size: 22, hex: '83ec088b55088b85f4eeffff89c0c1e00205a0f00000' }),
]);

export const SQL_STRING_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'sql.shortcut_delete_all',
    address: 0x0814a940,
    text: 'delete from ICharShortcut where CharID=%lu and ServerID=%u',
  }),
  Object.freeze({
    id: 'sql.shortcut_select',
    address: 0x08148680,
    text: 'select CharShortcutID, SpellSkillID, String, ItemId, slotType, slotIdx from ICharShortcut where CharID=%lu and ServerID=%u order by CharShortcutID limit %d',
  }),
  Object.freeze({
    id: 'sql.shortcut_insert_string',
    address: 0x0814a9c0,
    text: 'insert into ICharShortcut set ServerID=%u, CharID=%lu, CharShortcutID=%i, SpellSkillID=%hu, String=0x',
  }),
  Object.freeze({
    id: 'sql.shortcut_insert_item',
    address: 0x0814aa40,
    text: 'insert into ICharShortcut set ServerID=%u, CharID=%lu, CharShortcutID=%i, SpellSkillID=%hu, ItemId = %lu, SlotType = %u, SlotIdx = %u',
  }),
  Object.freeze({
    id: 'sql.shortcut_insert_plain',
    address: 0x0814aae0,
    text: 'insert into ICharShortcut set ServerID=%u, CharID=%lu, CharShortcutID=%i, SpellSkillID=%hu',
  }),
  Object.freeze({
    id: 'sql.craft_insert_default',
    address: 0x08147fa0,
    text: 'insert into ICharCraftSkill set CharID=%lu, ServerID=%u',
  }),
  Object.freeze({
    id: 'sql.craft_select_prefix',
    address: 0x08147da0,
    text: 'select cs01Level,cs01Exp, cs02Level,cs02Exp, cs03Level,cs03Exp, cs04Level,cs04Exp, cs05Level,cs05Exp, \t\t\t\t\tcs06Level,cs06Exp, cs07Level,cs07Exp, cs08Level,cs08Exp, cs09Level,cs09Exp, cs10Level,cs10Exp, \t\t\t\t\tcs11Level,cs11Exp, cs12Level,cs12Exp, cs13Level,cs13Exp, cs14Level,cs14Exp, cs15Level,cs15Exp, \t\t\t\t\tcs16Level,cs16Exp, cs17Level,cs17Exp, cs18Level,cs18Exp, cs19Level,cs19Exp, cs20Level,cs20Exp',
  }),
  Object.freeze({
    id: 'sql.craft_select_suffix',
    address: 0x08147f40,
    text: ' from ICharCraftSkill where CharID=%lu and ServerID=%u',
  }),
  Object.freeze({
    id: 'sql.craft_update_prefix',
    address: 0x0814984b,
    text: 'update ICharCraftSkill set ',
  }),
  Object.freeze({
    id: 'sql.craft_update_field_format',
    address: 0x08149880,
    text: 'cs%.2dLevel=%d,cs%.02dExp=%lu,',
  }),
  Object.freeze({
    id: 'sql.craft_update_where',
    address: 0x08149780,
    text: ' where CharID=%lu and ServerID=%u',
  }),
]);

export const CONTROL_FLOW_ANCHORS = Object.freeze([
  Object.freeze({ id: 'branch.up_macro_guard', functionId: 'DoUpPlayerShortcut', address: 0x08084124, opcode: 0x76, target: 0x08084144, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.item_macro_guard', functionId: 'DoUpPlayerShortcutItem', address: 0x08084288, opcode: 0x76, target: 0x080842a8, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.item_lookup_nonnegative', functionId: 'DoUpPlayerShortcutItem', address: 0x080843a1, opcode: 0x79, target: 0x080843a8, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.item_lookup_negative_return', functionId: 'DoUpPlayerShortcutItem', address: 0x080843a3, opcode: 0xe9, target: 0x0808446f, kind: 'rel32-jmp' }),
  Object.freeze({ id: 'branch.delete_macro_guard', functionId: 'DoUpDeletePlayerShortcut', address: 0x08083ea8, opcode: 0x76, target: 0x08083ec8, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.read_index_negative', functionId: 'read_player_shortcut', address: 0x0807bd60, opcode: 0x78, target: 0x0807bd70, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.read_index_above_99', functionId: 'read_player_shortcut', address: 0x0807bd69, opcode: 0x7f, target: 0x0807bd70, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.read_index_accept', functionId: 'read_player_shortcut', address: 0x0807bd6b, opcode: 0xeb, target: 0x0807bd90, kind: 'short-jmp' }),
  Object.freeze({ id: 'branch.read_non_string_else', functionId: 'read_player_shortcut', address: 0x0807bdef, opcode: 0x75, target: 0x0807be2c, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.read_non_item_skip', functionId: 'read_player_shortcut', address: 0x0807be71, opcode: 0x0f85, target: 0x0807bf2d, kind: 'near-jcc' }),
  Object.freeze({ id: 'branch.save_loop_0_99', functionId: 'save_player_shortcut', address: 0x080818e3, opcode: 0x7e, target: 0x080818ec, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.save_skip_zero', functionId: 'save_player_shortcut', address: 0x0808190f, opcode: 0x75, target: 0x08081918, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.save_non_string', functionId: 'save_player_shortcut', address: 0x0808194d, opcode: 0x0f85, target: 0x08081a24, kind: 'near-jcc' }),
  Object.freeze({ id: 'branch.save_non_item', functionId: 'save_player_shortcut', address: 0x08081a47, opcode: 0x0f85, target: 0x08081b08, kind: 'near-jcc' }),
  Object.freeze({ id: 'branch.send_loop_0_99', functionId: 'send_player_shortcut', address: 0x08085340, opcode: 0x7e, target: 0x08085348, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.send97_loop_0_99', functionId: 'send_player_shortcut97', address: 0x080854dc, opcode: 0x7e, target: 0x080854e4, kind: 'short-jcc' }),
  Object.freeze({ id: 'branch.craft_save_loop_0_19', functionId: 'save_player_craftskill', address: 0x0807ea8f, opcode: 0x7e, target: 0x0807ea94, kind: 'short-jcc' }),
]);

export const CALL_ANCHORS = Object.freeze([
  Object.freeze({ id: 'call.up_strncpy', functionId: 'DoUpPlayerShortcut', address: 0x080841cd, target: 0x0804a150, expectedName: 'strncpy' }),
  Object.freeze({ id: 'call.up_send_change', functionId: 'DoUpPlayerShortcut', address: 0x080841f7, target: 0x08073848, expectedName: 'send_change_shortcutlist' }),
  Object.freeze({ id: 'call.up_request_save', functionId: 'DoUpPlayerShortcut', address: 0x08084205, target: 0x0807d510, expectedName: 'request_save_player_shortcut' }),
  Object.freeze({ id: 'call.item_lmemset_text', functionId: 'DoUpPlayerShortcutItem', address: 0x0808437e, target: 0x080651d8, expectedName: 'lmemset' }),
  Object.freeze({ id: 'call.item_get_items_idx', functionId: 'DoUpPlayerShortcutItem', address: 0x08084390, target: 0x081159cc, expectedName: 'get_items_idx' }),
  Object.freeze({ id: 'call.item_get_itemins_by_items_idx', functionId: 'DoUpPlayerShortcutItem', address: 0x080843b1, target: 0x08115e48, expectedName: 'get_itemins_by_items_idx' }),
  Object.freeze({ id: 'call.item_send_change_item', functionId: 'DoUpPlayerShortcutItem', address: 0x0808442b, target: 0x080738f0, expectedName: 'send_change_shortcutlist_item' }),
  Object.freeze({ id: 'call.item_request_save', functionId: 'DoUpPlayerShortcutItem', address: 0x08084467, target: 0x0807d510, expectedName: 'request_save_player_shortcut' }),
  Object.freeze({ id: 'call.delete_get_itemins_by_slottypeno', functionId: 'DoUpDeletePlayerShortcut', address: 0x08083f19, target: 0x08115e80, expectedName: 'get_itemins_by_slottypeno' }),
  Object.freeze({ id: 'call.delete_lmemset_text', functionId: 'DoUpDeletePlayerShortcut', address: 0x0808407a, target: 0x080651d8, expectedName: 'lmemset' }),
  Object.freeze({ id: 'call.delete_send_change', functionId: 'DoUpDeletePlayerShortcut', address: 0x08084099, target: 0x08073848, expectedName: 'send_change_shortcutlist' }),
  Object.freeze({ id: 'call.delete_request_save', functionId: 'DoUpDeletePlayerShortcut', address: 0x080840a7, target: 0x0807d510, expectedName: 'request_save_player_shortcut' }),
  Object.freeze({ id: 'call.read_memcpy_text', functionId: 'read_player_shortcut', address: 0x0807be22, target: 0x08049f80, expectedName: 'memcpy' }),
  Object.freeze({ id: 'call.read_atol_item_id', functionId: 'read_player_shortcut', address: 0x0807be85, target: 0x08049a00, expectedName: 'atol' }),
  Object.freeze({ id: 'call.send_begin_shortcut', functionId: 'send_player_shortcut', address: 0x0808532b, target: 0x08078838, expectedName: 'DoBeginShortcut' }),
  Object.freeze({ id: 'call.send_project_shortcut', functionId: 'send_player_shortcut', address: 0x0808545b, target: 0x08078718, expectedName: 'DoPlayerShortcut' }),
  Object.freeze({ id: 'call.send97_begin_shortcut', functionId: 'send_player_shortcut97', address: 0x080854c7, target: 0x08078838, expectedName: 'DoBeginShortcut' }),
  Object.freeze({ id: 'call.send97_project_shortcut', functionId: 'send_player_shortcut97', address: 0x0808566b, target: 0x080787a8, expectedName: 'DoPlayerShortcut97' }),
]);

export const E158_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E158-R01',
    status: 'blocked',
    route: 'RR-16',
    title: '真实 MySQL schema、列类型、字符集与落盘字节未运行态回放',
    whyOpen:
      '静态模型固定了 SELECT/INSERT 字段顺序、128 B 十六进制文本和 0xffff/0xfffe 哨兵，但未连接在线库验证列截断、排序、NULL 与非二进制字符集影响。',
    staticClosure:
      '函数跨度、SQL 常量、读写字段映射与确定性 DB 行模型已闭合。',
    acceptance:
      '在授权快照库中写入三类记录并回读，逐字节比对 128 B 文本、u32 itemId、u8 slotType/slotIdx 与排序结果。',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E158-R02',
    status: 'blocked',
    route: 'RR-16',
    title: '玩家对象进入 read_player_shortcut 前的初始化状态未动态观测',
    whyOpen:
      '静态代码只对未命中行保留旧字节，普通/物品行仅写 mainText[0]=0，不清 text[1..127] 或未覆盖绑定字段；前置 calloc/memset 与复用对象时序未在运行态观测。',
    staticClosure:
      '脏内存夹具证明部分覆盖边界，零初始化夹具证明规范回环。',
    acceptance:
      '在真实登录、重连与热重载路径抓取 player 分配前后 100 项原始字节，确认是否始终先清零。',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E158-R03',
    status: 'blocked',
    route: 'RR-16',
    title: 'save_player_shortcut 的删除后逐项插入缺少事务保护',
    whyOpen:
      '函数先执行 delete from ICharShortcut 再循环插入，静态跨度内无 BEGIN/COMMIT/ROLLBACK；中途断连或插入失败可留下部分表状态。',
    staticClosure:
      '语句顺序、返回路径与失败分支已由反编译和调用锚点固定。',
    acceptance:
      '在隔离库注入第 N 条插入失败并断开连接，核对删除结果、残余行与重连恢复路径。',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E158-R04',
    status: 'blocked',
    route: 'RR-16',
    title: '客户端 100 槽 UI、键盘组合与乱序入站包未运行态验证',
    whyOpen:
      '服务端函数和 Web 结构合同固定了 0..99 与字段布局，但未执行原版客户端宏栏滚动、组合键、拖放、并发修改或畸形包。',
    staticClosure:
      '客户端发包边界沿用 E118/E130 冻结证据，服务端布局以 E158 为准。',
    acceptance:
      '录制客户端 0、99、非法 100 槽操作与服务端响应，验证 UI 槽位、发送字段和删除确认逐字节一致。',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E158-R05',
    status: 'blocked',
    route: 'RR-16',
    title: '并发角色保存、跨会话覆盖与失败重试未验证',
    whyOpen:
      'E158 只建立单角色确定性读写模型，未覆盖同一 CharID 多会话、异步保存队列重入或保存失败后的内存脏位重试。',
    staticClosure:
      '请求函数与保存句柄字段已定位，入口互斥与队列调度不在本轮范围。',
    acceptance:
      '在受控双会话中并发修改同一角色并在保存失败/重试/踢下线时序抓取数据库与队列状态。',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E158-R06',
    status: 'blocked',
    route: 'RR-16',
    title: '在线协议端到端投递与 Web 客户端 1:1 行为尚未运行态对比',
    whyOpen:
      'E158 模型是静态合同与确定性夹具，不构成在线抓包、网络时序或浏览器实测声明。',
    staticClosure:
      '布局、哨兵、循环边界、数据库字段与相邻 craftskill 边界已闭合。',
    acceptance:
      '在授权环境捕获 0x8033/0x8384/0x8108 往返与 97 投影，并与 Web 客户端逐帧、逐槽、逐字段比对。',
    staticOnly: true,
    runtimeClaim: false,
  }),
]);

const assertions = [];
const assertionIds = new Set();

function addAssertion(area, id, statement, pass, observed) {
  if (assertionIds.has(id)) {
    throw new Error(`duplicate assertion id: ${id}`);
  }
  assertionIds.add(id);
  assertions.push({
    id,
    area,
    statement,
    pass: Boolean(pass),
    observed,
  });
}

function assertionAreaFor(id) {
  if (id.startsWith('layout.')) return 'layout';
  if (id.startsWith('model.')) return 'model';
  if (id.startsWith('binary.')) return 'binary';
  if (id.startsWith('span.')) return 'binary.span';
  if (id.startsWith('raw.')) return 'binary.anchor.raw';
  if (id.startsWith('sql.')) return 'binary.anchor.sql';
  if (id.startsWith('branch.')) return 'binary.control-flow';
  if (id.startsWith('call.')) return 'binary.call';
  if (id.startsWith('dependency.')) return 'identity.dependency';
  if (id.startsWith('input.')) return 'identity.input';
  if (id.startsWith('report.')) return 'identity.report';
  if (id.startsWith('correction.')) return 'finding.correction';
  return 'general';
}

function assertTrue(id, statement, condition, observed) {
  addAssertion(
    assertionAreaFor(id),
    id,
    statement,
    condition,
    observed,
  );
}

function assertEqual(id, statement, actual, expected) {
  addAssertion(assertionAreaFor(id), id, statement, Object.is(actual, expected), {
    actual,
    expected,
  });
}

function assertDeepEqual(id, statement, actual, expected) {
  addAssertion(assertionAreaFor(id), id, statement, isDeepStrictEqual(actual, expected), {
    actual,
    expected,
  });
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

export function byteLength(value) {
  return Buffer.byteLength(value, 'utf8');
}

export function lineCount(value) {
  return value.split('\n').length - 1;
}

function identityForText(text) {
  return {
    bytes: byteLength(text),
    lines: lineCount(text),
    sha256: sha256(text),
  };
}

function readCString(buffer, fileOffset) {
  const end = buffer.indexOf(0, fileOffset);
  if (end < 0) throw new Error(`unterminated C string at file offset ${fileOffset}`);
  return buffer.subarray(fileOffset, end);
}

function parseElf32(buffer) {
  const header = {
    magic: buffer.subarray(0, 4).toString('hex'),
    class: buffer.readUInt8(4),
    data: buffer.readUInt8(5),
    version: buffer.readUInt8(6),
    type: buffer.readUInt16LE(16),
    machine: buffer.readUInt16LE(18),
    entry: buffer.readUInt32LE(24),
    programHeaderOffset: buffer.readUInt32LE(28),
    sectionHeaderOffset: buffer.readUInt32LE(32),
    flags: buffer.readUInt32LE(36),
    headerSize: buffer.readUInt16LE(40),
    programHeaderEntrySize: buffer.readUInt16LE(42),
    programHeaderCount: buffer.readUInt16LE(44),
    sectionHeaderEntrySize: buffer.readUInt16LE(46),
    sectionHeaderCount: buffer.readUInt16LE(48),
    sectionNameIndex: buffer.readUInt16LE(50),
  };

  const rawSections = [];
  for (let index = 0; index < header.sectionHeaderCount; index += 1) {
    const offset =
      header.sectionHeaderOffset + index * header.sectionHeaderEntrySize;
    rawSections.push({
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      info: buffer.readUInt32LE(offset + 28),
      alignment: buffer.readUInt32LE(offset + 32),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNameTable = rawSections[header.sectionNameIndex];
  const sections = rawSections.map((section) => ({
    ...section,
    name: readCString(
      buffer,
      sectionNameTable.fileOffset + section.nameOffset,
    ).toString('latin1'),
  }));

  const programHeaders = [];
  for (let index = 0; index < header.programHeaderCount; index += 1) {
    const offset =
      header.programHeaderOffset + index * header.programHeaderEntrySize;
    programHeaders.push({
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      physicalAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }

  const textSection = sections.find((section) => section.name === '.text');
  function virtualToFileOffset(address) {
    if (
      textSection
      && address >= textSection.address
      && address < textSection.address + textSection.size
    ) {
      return textSection.fileOffset + address - textSection.address;
    }
    const segment = programHeaders.find(
      (candidate) =>
        candidate.type === 1
        && address >= candidate.virtualAddress
        && address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment
      ? segment.fileOffset + address - segment.virtualAddress
      : -1;
  }

  function readVirtual(address, size) {
    const fileOffset = virtualToFileOffset(address);
    if (fileOffset < 0 || fileOffset + size > buffer.length) {
      throw new RangeError(
        `virtual address outside file: ${hex(address)} + ${size}`,
      );
    }
    return buffer.subarray(fileOffset, fileOffset + size);
  }

  const dynsymSection = sections.find((section) => section.name === '.dynsym');
  const dynstrSection = sections.find((section) => section.name === '.dynstr');
  const dynstr = dynstrSection
    ? buffer.subarray(
        dynstrSection.fileOffset,
        dynstrSection.fileOffset + dynstrSection.size,
      )
    : Buffer.alloc(0);
  const dynamicSymbols = [];
  if (dynsymSection) {
    for (
      let offset = dynsymSection.fileOffset;
      offset < dynsymSection.fileOffset + dynsymSection.size;
      offset += dynsymSection.entrySize
    ) {
      const nameOffset = buffer.readUInt32LE(offset);
      const nameEnd = dynstr.indexOf(0, nameOffset);
      dynamicSymbols.push(
        dynstr.subarray(nameOffset, nameEnd).toString('latin1'),
      );
    }
  }
  const relPlt = sections.find((section) => section.name === '.rel.plt');
  const plt = sections.find((section) => section.name === '.plt');
  const pltSymbolByAddress = new Map();
  if (relPlt && plt) {
    for (
      let offset = relPlt.fileOffset, index = 0;
      offset < relPlt.fileOffset + relPlt.size;
      offset += relPlt.entrySize, index += 1
    ) {
      const symbolIndex = buffer.readUInt32LE(offset + 4) >>> 8;
      const stubAddress = plt.address + (index + 1) * 16;
      pltSymbolByAddress.set(stubAddress, dynamicSymbols[symbolIndex] ?? null);
    }
  }

  const symtabSection = sections.find((section) => section.name === '.symtab');
  const strtabSection = sections.find((section) => section.name === '.strtab');
  const strtab = strtabSection
    ? buffer.subarray(
        strtabSection.fileOffset,
        strtabSection.fileOffset + strtabSection.size,
      )
    : Buffer.alloc(0);
  const symbolByName = new Map();
  if (symtabSection) {
    for (
      let offset = symtabSection.fileOffset;
      offset < symtabSection.fileOffset + symtabSection.size;
      offset += symtabSection.entrySize
    ) {
      const nameOffset = buffer.readUInt32LE(offset);
      const nameEnd = strtab.indexOf(0, nameOffset);
      const name = strtab.subarray(nameOffset, nameEnd).toString('latin1');
      if (!name) continue;
      symbolByName.set(name, {
        name,
        value: buffer.readUInt32LE(offset + 4),
        size: buffer.readUInt32LE(offset + 8),
        info: buffer.readUInt8(offset + 12),
        other: buffer.readUInt8(offset + 13),
        shndx: buffer.readUInt16LE(offset + 14),
      });
    }
  }

  return {
    buffer,
    header,
    segments: programHeaders,
    sections,
    textSection,
    pltSymbolByAddress,
    symbolByName,
    virtualToFileOffset,
    readVirtual,
  };
}

function cloneBuffer(buffer) {
  return Buffer.from(buffer);
}

function cloneMemory(memory) {
  return Buffer.from(memory);
}

function float32Bits(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeFloatLE(value, 0);
  return buffer;
}

function readFloat32Bits(buffer) {
  return buffer.readFloatLE(0);
}

export function shortcutEntryOffset(macro) {
  if (!Number.isInteger(macro) || macro < 0 || macro > 99) {
    throw new RangeError(`shortcut macro must be an integer in 0..99: ${macro}`);
  }
  return (
    LAYOUT_SPEC.shortcutArray.offset
    + macro * LAYOUT_SPEC.shortcutArray.stride
  );
}

export function shortcutFieldOffset(macro, fieldName) {
  const field = LAYOUT_SPEC.fields.find(
    (candidate) => candidate.name === fieldName,
  );
  if (!field) throw new RangeError(`unknown shortcut field: ${fieldName}`);
  return shortcutEntryOffset(macro) + field.relativeOffset;
}

export function e118BaseOffset(macro) {
  if (!Number.isInteger(macro) || macro < 0 || macro > 99) {
    throw new RangeError(`shortcut macro must be an integer in 0..99: ${macro}`);
  }
  return (
    LAYOUT_SPEC.itemsWeight.offset
    + macro * LAYOUT_SPEC.shortcutArray.stride
  );
}

export function buildShortcutEntryTable() {
  const entries = [];
  for (let macro = 0; macro < LAYOUT_SPEC.shortcutArray.count; macro += 1) {
    const base = shortcutEntryOffset(macro);
    entries.push({
      macro,
      base,
      endExclusive: base + LAYOUT_SPEC.shortcutArray.stride,
      e118Base: e118BaseOffset(macro),
      fields: LAYOUT_SPEC.fields.map((field) => ({
        name: field.name,
        type: field.type,
        offset: base + field.relativeOffset,
        endExclusive: base + field.relativeOffset + field.size,
        size: field.size,
      })),
    });
  }
  return entries;
}

export function auditShortcutLayout() {
  const entries = buildShortcutEntryTable();
  const leafRegions = [
    {
      owner: 'itemsWeight',
      field: 'itemsWeight',
      offset: LAYOUT_SPEC.itemsWeight.offset,
      size: LAYOUT_SPEC.itemsWeight.size,
      endExclusive:
        LAYOUT_SPEC.itemsWeight.offset + LAYOUT_SPEC.itemsWeight.size,
    },
    {
      owner: 'preShortcutPadding',
      field: 'preShortcutPadding',
      offset: LAYOUT_SPEC.preShortcutPadding.offset,
      size: LAYOUT_SPEC.preShortcutPadding.size,
      endExclusive:
        LAYOUT_SPEC.preShortcutPadding.offset
        + LAYOUT_SPEC.preShortcutPadding.size,
    },
    ...entries.flatMap((entry) =>
      entry.fields.map((field) => ({
        owner: `shortcut[${entry.macro}]`,
        macro: entry.macro,
        field: field.name,
        offset: field.offset,
        size: field.size,
        endExclusive: field.endExclusive,
      })),
    ),
    {
      owner: 'shortcutTailPadding',
      field: 'shortcutTailPadding',
      offset: LAYOUT_SPEC.shortcutTailPadding.offset,
      size: LAYOUT_SPEC.shortcutTailPadding.size,
      endExclusive:
        LAYOUT_SPEC.shortcutTailPadding.offset
        + LAYOUT_SPEC.shortcutTailPadding.size,
    },
    {
      owner: 'craftSkillLevels',
      field: 'craftSkillLevels',
      offset: LAYOUT_SPEC.craftSkillLevels.offset,
      size: LAYOUT_SPEC.craftSkillLevels.size,
      endExclusive:
        LAYOUT_SPEC.craftSkillLevels.offset + LAYOUT_SPEC.craftSkillLevels.size,
    },
    {
      owner: 'craftSkillExp',
      field: 'craftSkillExp',
      offset: LAYOUT_SPEC.craftSkillExp.offset,
      size: LAYOUT_SPEC.craftSkillExp.size,
      endExclusive:
        LAYOUT_SPEC.craftSkillExp.offset + LAYOUT_SPEC.craftSkillExp.size,
    },
  ];

  const sorted = [...leafRegions].sort(
    (left, right) => left.offset - right.offset || left.endExclusive - right.endExclusive,
  );
  const overlaps = [];
  const gaps = [];
  for (let index = 1; index < sorted.length; index += 1) {
    const previous = sorted[index - 1];
    const current = sorted[index];
    if (previous.endExclusive > current.offset) {
      overlaps.push({ previous, current });
    }
    if (previous.endExclusive < current.offset) {
      gaps.push({
        start: previous.endExclusive,
        end: current.offset,
        size: current.offset - previous.endExclusive,
      });
    }
  }

  const crossSlotOverlaps = [];
  for (let macro = 0; macro < 99; macro += 1) {
    const current = entries[macro];
    const next = entries[macro + 1];
    for (const left of current.fields) {
      for (const right of next.fields) {
        if (
          left.offset < right.endExclusive
          && right.offset < left.endExclusive
        ) {
          crossSlotOverlaps.push({
            macro,
            left: left.name,
            right: right.name,
          });
        }
      }
    }
  }

  const craftRegions = leafRegions.filter((region) =>
    region.owner.startsWith('craftSkill'),
  );
  const craftOverlaps = [];
  for (const entry of entries) {
    for (const field of entry.fields) {
      for (const craft of craftRegions) {
        if (
          field.offset < craft.endExclusive
          && craft.offset < field.endExclusive
        ) {
          craftOverlaps.push({
            macro: entry.macro,
            field: field.name,
            craft: craft.owner,
          });
        }
      }
    }
  }

  const outOfBounds = leafRegions.filter(
    (region) =>
      region.offset < LAYOUT_SPEC.windowStart
      || region.endExclusive > LAYOUT_SPEC.windowEndExclusive,
  );
  const totalLeafBytes = leafRegions.reduce(
    (total, region) => total + region.size,
    0,
  );
  const windowBytes =
    LAYOUT_SPEC.windowEndExclusive - LAYOUT_SPEC.windowStart;

  const e118Cases = [0, 1, 98, 99].map((macro) => {
    const entry = entries[macro];
    const fields = Object.fromEntries(
      entry.fields.map((field) => [field.name, field.offset]),
    );
    const e118Addresses = {
      mainId: e118BaseOffset(macro) + 8,
      mainText: e118BaseOffset(macro) + 10,
      itemId: e118BaseOffset(macro) + 0x8c,
      itemType: e118BaseOffset(macro) + 0x90,
      itemIndex: e118BaseOffset(macro) + 0x91,
    };
    const numericParity = {
      mainId: e118Addresses.mainId === fields.mainId,
      mainText: e118Addresses.mainText === fields.mainText,
      itemId: e118Addresses.itemId === fields.itemId,
      itemType: e118Addresses.itemType === fields.itemType,
      itemIndex: e118Addresses.itemIndex === fields.itemIndex,
    };
    return {
      macro,
      e118Base: e118BaseOffset(macro),
      trueBase: entry.base,
      baseDeltaBytes: entry.base - e118BaseOffset(macro),
      trueFieldAddresses: fields,
      e118Addresses,
      numericParity,
      nextEntryBase: macro < 99 ? entries[macro + 1].base : null,
      nextE118Base: macro < 99 ? e118BaseOffset(macro + 1) : null,
      itemIdToNextTrueBase: macro < 99
        ? entries[macro + 1].base - fields.itemId
        : null,
      itemIdToNextE118Base: macro < 99
        ? e118BaseOffset(macro + 1) - fields.itemId
        : null,
    };
  });

  return {
    entries,
    leafRegions,
    leafRegionCount: leafRegions.length,
    totalLeafBytes,
    windowBytes,
    overlapCount: overlaps.length,
    overlaps,
    gapCount: gaps.length,
    gaps,
    outOfBoundsCount: outOfBounds.length,
    crossSlotOverlapCount: crossSlotOverlaps.length,
    crossSlotOverlaps,
    craftOverlapCount: craftOverlaps.length,
    craftOverlaps,
    e118Cases,
    boundaryFacts: {
      itemsWeightRange: [0x0000_b9d0, 0x0000_b9d4],
      preShortcutPaddingRange: [0x0000_b9d4, 0x0000_b9d8],
      shortcutArrayRange: [0x0000_b9d8, 0x0000_f088],
      shortcutTailPaddingRange: [0x0000_f088, 0x0000_f08c],
      craftSkillLevelsRange: [0x0000_f08c, 0x0000_f0a0],
      craftSkillExpRange: [0x0000_f0a0, 0x0000_f0f0],
      macro99: {
        base: 0x0000_effc,
        mainId: [0x0000_effc, 0x0000_effe],
        mainText: [0x0000_effe, 0x0000_f07e],
        padding82: [0x0000_f07e, 0x0000_f080],
        itemId: [0x0000_f080, 0x0000_f084],
        itemType: [0x0000_f084, 0x0000_f085],
        itemIndex: [0x0000_f085, 0x0000_f086],
        padding8a: [0x0000_f086, 0x0000_f088],
      },
      hypotheticalMacro100Base: 0x0000_f088,
      hypotheticalMacro100EndExclusive:
        0x0000_f088 + LAYOUT_SPEC.shortcutArray.stride,
    },
  };
}

export function createPlayerMemory(seed = 0) {
  return Buffer.alloc(
    LAYOUT_SPEC.windowEndExclusive - LAYOUT_SPEC.windowStart,
    seed & 0xff,
  );
}

function windowOffset(offset) {
  return offset - LAYOUT_SPEC.windowStart;
}

function assertWindowRange(offset, size) {
  if (
    !Number.isInteger(offset)
    || !Number.isInteger(size)
    || offset < LAYOUT_SPEC.windowStart
    || offset + size > LAYOUT_SPEC.windowEndExclusive
  ) {
    throw new RangeError(
      `player-memory range outside window: ${hex(offset)} + ${size}`,
    );
  }
}

export function memoryWriteU8(memory, offset, value) {
  assertWindowRange(offset, 1);
  memory.writeUInt8(value & 0xff, windowOffset(offset));
}

export function memoryWriteU16(memory, offset, value) {
  assertWindowRange(offset, 2);
  memory.writeUInt16LE(value & 0xffff, windowOffset(offset));
}

export function memoryWriteU32(memory, offset, value) {
  assertWindowRange(offset, 4);
  memory.writeUInt32LE(value >>> 0, windowOffset(offset));
}

export function memoryWriteBytes(memory, offset, bytes) {
  assertWindowRange(offset, bytes.length);
  Buffer.from(bytes).copy(memory, windowOffset(offset));
}

export function memoryFill(memory, offset, size, value) {
  assertWindowRange(offset, size);
  memory.fill(value & 0xff, windowOffset(offset), windowOffset(offset) + size);
}

export function memoryReadU8(memory, offset) {
  assertWindowRange(offset, 1);
  return memory.readUInt8(windowOffset(offset));
}

export function memoryReadU16(memory, offset) {
  assertWindowRange(offset, 2);
  return memory.readUInt16LE(windowOffset(offset));
}

export function memoryReadU32(memory, offset) {
  assertWindowRange(offset, 4);
  return memory.readUInt32LE(windowOffset(offset));
}

export function memoryReadBytes(memory, offset, size) {
  assertWindowRange(offset, size);
  return Buffer.from(
    memory.subarray(windowOffset(offset), windowOffset(offset) + size),
  );
}

export function readShortcutEntryState(memory, macro) {
  return {
    macro,
    base: shortcutEntryOffset(macro),
    mainId: memoryReadU16(memory, shortcutFieldOffset(macro, 'mainId')),
    mainText: memoryReadBytes(
      memory,
      shortcutFieldOffset(macro, 'mainText'),
      128,
    ),
    itemId: memoryReadU32(memory, shortcutFieldOffset(macro, 'itemId')),
    itemType: memoryReadU8(memory, shortcutFieldOffset(macro, 'itemType')),
    itemIndex: memoryReadU8(memory, shortcutFieldOffset(macro, 'itemIndex')),
    padding82: memoryReadBytes(
      memory,
      shortcutFieldOffset(macro, 'padding82'),
      2,
    ),
    padding8a: memoryReadBytes(
      memory,
      shortcutFieldOffset(macro, 'padding8a'),
      2,
    ),
  };
}

export function serializableEntryState(memory, macro) {
  const state = readShortcutEntryState(memory, macro);
  return {
    ...state,
    mainTextHex: state.mainText.toString('hex'),
    padding82Hex: state.padding82.toString('hex'),
    padding8aHex: state.padding8a.toString('hex'),
    mainText: undefined,
    padding82: undefined,
    padding8a: undefined,
  };
}

export function writeCanonicalShortcutEntry(memory, macro, state = {}) {
  const base = shortcutEntryOffset(macro);
  memoryFill(memory, base, LAYOUT_SPEC.shortcutArray.stride, 0);
  memoryWriteU16(memory, base, state.mainId ?? 0);
  const text = normalizeText128(state.mainText ?? Buffer.alloc(128));
  memoryWriteBytes(memory, base + 0x02, text);
  memoryWriteU32(memory, base + 0x84, state.itemId ?? 0);
  memoryWriteU8(memory, base + 0x88, state.itemType ?? 0);
  memoryWriteU8(memory, base + 0x89, state.itemIndex ?? 0);
  return readShortcutEntryState(memory, macro);
}

function normalizeText128(value) {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value);
  if (bytes.length === 128) return Buffer.from(bytes);
  if (bytes.length < 128) {
    return Buffer.concat([bytes, Buffer.alloc(128 - bytes.length)]);
  }
  return Buffer.from(bytes.subarray(0, 128));
}

function copystrnc128(value) {
  const source = Buffer.isBuffer(value) ? value : Buffer.from(value);
  const destination = Buffer.alloc(128);
  for (let index = 0; index < 128 && index < source.length; index += 1) {
    if (source[index] === 0) break;
    destination[index] = source[index];
  }
  return destination;
}

function uint32FromAtoiLike(value) {
  if (typeof value === 'number') return value >>> 0;
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    return Number.parseInt(Buffer.from(value).toString('latin1'), 10) >>> 0;
  }
  if (typeof value === 'string') return Number.parseInt(value, 10) >>> 0;
  throw new TypeError(`expected numeric string, number or bytes: ${value}`);
}

function signedIntFromAtoiLike(value) {
  if (typeof value === 'number') return value | 0;
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    return Number.parseInt(Buffer.from(value).toString('latin1'), 10) | 0;
  }
  if (typeof value === 'string') return Number.parseInt(value, 10) | 0;
  throw new TypeError(`expected numeric string, number or bytes: ${value}`);
}

export function modelDoUpPlayerShortcut(options = {}) {
  const {
    sessionExists = true,
    spawnExists = true,
    playerExists = true,
    macroId = 0,
    mainId = 0,
    text = Buffer.alloc(128),
    initialMemory = createPlayerMemory(),
  } = options;
  const memory = cloneMemory(initialMemory);
  const initial = {
    memoryHex: memory.toString('hex'),
  };
  if (!sessionExists) {
    return { accepted: false, reason: 'session-missing', memory, initial, sent: false, saveRequested: false, writes: [] };
  }
  if (!spawnExists) {
    return { accepted: false, reason: 'spawn-missing', memory, initial, sent: false, saveRequested: false, writes: [] };
  }
  const macro = Number(macroId) & 0xffff;
  if (macro > 99) {
    return { accepted: false, reason: 'macro-out-of-range', macro, memory, initial, sent: false, saveRequested: false, writes: [] };
  }
  if (!playerExists) {
    return { accepted: false, reason: 'player-missing', macro, memory, initial, sent: false, saveRequested: false, writes: [] };
  }
  const base = shortcutEntryOffset(macro);
  const previousMainId = memoryReadU16(memory, base);
  const copiedText = copystrnc128(text);
  memoryWriteU16(memory, base, mainId);
  memoryWriteBytes(memory, base + 0x02, copiedText);
  return {
    accepted: true,
    reason: null,
    macro,
    previousMainId,
    mainId: mainId & 0xffff,
    text: copiedText,
    memory,
    initial,
    entryAfter: serializableEntryState(memory, macro),
    sent: true,
    sendPayload: {
      macro,
      previousMainId,
      mainId: mainId & 0xffff,
      text: copiedText.toString('hex'),
    },
    saveRequested: true,
    writes: [
      { field: 'mainId', offset: base, size: 2 },
      { field: 'mainText', offset: base + 0x02, size: 128 },
    ],
  };
}

export function modelDoUpPlayerShortcutItem(options = {}) {
  const {
    sessionExists = true,
    spawnExists = true,
    playerExists = true,
    macroId = 0,
    mainId = 0,
    itemType = 0,
    itemIndex = 0,
    lookupIndex = -1,
    itemInstance = null,
    initialMemory = createPlayerMemory(),
  } = options;
  const memory = cloneMemory(initialMemory);
  if (!sessionExists) {
    return { accepted: false, reason: 'session-missing', memory, sent: false, saveRequested: false, writes: [] };
  }
  if (!spawnExists) {
    return { accepted: false, reason: 'spawn-missing', memory, sent: false, saveRequested: false, writes: [] };
  }
  const macro = Number(macroId) & 0xffff;
  if (macro > 99) {
    return { accepted: false, reason: 'macro-out-of-range', macro, memory, sent: false, saveRequested: false, writes: [] };
  }
  if (!playerExists) {
    return { accepted: false, reason: 'player-missing', macro, memory, sent: false, saveRequested: false, writes: [] };
  }
  const base = shortcutEntryOffset(macro);
  const previousMainId = memoryReadU16(memory, base);
  memoryWriteU16(memory, base, mainId);
  memoryWriteU8(memory, base + 0x88, itemType);
  memoryWriteU8(memory, base + 0x89, itemIndex);
  memoryFill(memory, base + 0x02, 128, 0);
  const writes = [
    { field: 'mainId', offset: base, size: 2 },
    { field: 'itemType', offset: base + 0x88, size: 1 },
    { field: 'itemIndex', offset: base + 0x89, size: 1 },
    { field: 'mainText', offset: base + 0x02, size: 128, operation: 'zero' },
  ];
  const baseResult = {
    macro,
    previousMainId,
    mainId: mainId & 0xffff,
    lookupQuery: { itemType: 6, itemIndex: 8 },
    lookupIndex,
  };
  if (lookupIndex < 0) {
    return {
      ...baseResult,
      accepted: true,
      lookupMatched: false,
      partialWrite: true,
      memory,
      entryAfter: serializableEntryState(memory, macro),
      itemInstanceAfter: itemInstance ? { ...itemInstance } : null,
      sent: false,
      saveRequested: false,
      writes,
    };
  }
  if (!itemInstance) {
    throw new Error(
      'lookupIndex>=0 requires itemInstance; original dereferences itemins+8 and +0x14 without a null check',
    );
  }
  const beforeInstance = { ...itemInstance };
  const afterInstance = { ...itemInstance };
  const instanceId = itemInstance.instanceId >>> 0;
  memoryWriteU32(memory, base + 0x84, instanceId);
  afterInstance.boundMacroIndex = macro + 1;
  writes.push(
    { field: 'itemId', offset: base + 0x84, size: 4 },
    { field: 'itemInstance.boundMacroIndex', offset: 'itemins+0x14', size: 2 },
  );
  return {
    ...baseResult,
    accepted: true,
    lookupMatched: true,
    partialWrite: false,
    memory,
    entryAfter: serializableEntryState(memory, macro),
    itemInstanceBefore: beforeInstance,
    itemInstanceAfter: afterInstance,
    sent: true,
    sendPayload: {
      macro,
      mainId: mainId & 0xffff,
      itemId: instanceId,
      itemType: itemType & 0xff,
      itemIndex: itemIndex & 0xff,
    },
    saveRequested: true,
    writes,
  };
}

export function modelDoUpDeletePlayerShortcut(options = {}) {
  const {
    sessionExists = true,
    spawnExists = true,
    playerExists = true,
    macroId = 0,
    itemInstance = null,
    initialMemory = createPlayerMemory(),
  } = options;
  const memory = cloneMemory(initialMemory);
  if (!sessionExists) {
    return { accepted: false, reason: 'session-missing', memory, sent: false, saveRequested: false, writes: [] };
  }
  if (!spawnExists) {
    return { accepted: false, reason: 'spawn-missing', memory, sent: false, saveRequested: false, writes: [] };
  }
  const macro = Number(macroId) & 0xffff;
  if (macro > 99) {
    return { accepted: false, reason: 'macro-out-of-range', macro, memory, sent: false, saveRequested: false, writes: [] };
  }
  if (!playerExists) {
    return { accepted: false, reason: 'player-missing', macro, memory, sent: false, saveRequested: false, writes: [] };
  }
  const base = shortcutEntryOffset(macro);
  const before = serializableEntryState(memory, macro);
  const instanceBefore = itemInstance ? { ...itemInstance } : null;
  const instanceAfter = itemInstance ? { ...itemInstance } : null;
  const itemLookup = { itemType: before.itemType, itemIndex: before.itemIndex };
  let itemMismatch = false;
  if (itemInstance) {
    itemMismatch = (itemInstance.instanceId >>> 0) !== before.itemId;
    instanceAfter.boundMacroIndex = 0;
  }
  memoryWriteU16(memory, base, 0);
  memoryWriteU32(memory, base + 0x84, 0);
  memoryWriteU8(memory, base + 0x88, 0);
  memoryWriteU8(memory, base + 0x89, 0);
  memoryFill(memory, base + 0x02, 128, 0);
  return {
    accepted: true,
    macro,
    previousMainId: before.mainId,
    previousItemId: before.itemId,
    itemLookup,
    itemFound: Boolean(itemInstance),
    itemMismatch,
    itemInstanceBefore: instanceBefore,
    itemInstanceAfter: instanceAfter,
    memory,
    entryBefore: before,
    entryAfter: serializableEntryState(memory, macro),
    sent: true,
    sendPayload: {
      macro,
      previousMainId: before.mainId,
      mainId: 0,
      text: null,
    },
    saveRequested: true,
    writes: [
      { field: 'mainId', offset: base, size: 2, operation: 'zero' },
      { field: 'itemId', offset: base + 0x84, size: 4, operation: 'zero' },
      { field: 'itemType', offset: base + 0x88, size: 1, operation: 'zero' },
      { field: 'itemIndex', offset: base + 0x89, size: 1, operation: 'zero' },
      { field: 'mainText', offset: base + 0x02, size: 128, operation: 'zero' },
    ],
  };
}

export function modelSendPlayerShortcut(memory, options = {}) {
  const variant = options.variant === '97' ? '97' : 'standard';
  const frames = [];
  for (let macro = 0; macro < 100; macro += 1) {
    const state = readShortcutEntryState(memory, macro);
    if (state.mainId === 0) continue;
    const frame = {
      macro,
      sourceBase: state.base,
      mainId: state.mainId,
      textSource: state.base + 0x02,
      text: state.mainText,
    };
    if (variant === '97') {
      frame.itemIdSource = state.base + 0x84;
      frame.itemTypeSource = state.base + 0x88;
      frame.itemIndexSource = state.base + 0x89;
      frame.itemId = state.itemId;
      frame.itemType = state.itemType;
      frame.itemIndex = state.itemIndex;
    }
    frames.push(frame);
  }
  return {
    variant,
    loopRange: [0, 99],
    sourcePacketZeroBytes: variant === '97' ? 0x9c : 0x94,
    frames,
  };
}

export function readPlayerShortcutModel(rows, options = {}) {
  const memory = cloneMemory(options.initialMemory ?? createPlayerMemory());
  const limitedRows = rows.slice(0, 100);
  const droppedRows = Math.max(0, rows.length - 100);
  const applied = [];
  const rejected = [];
  const writes = [];
  for (let rowIndex = 0; rowIndex < limitedRows.length; rowIndex += 1) {
    const row = limitedRows[rowIndex];
    const macro = signedIntFromAtoiLike(row.macroId);
    if (macro < 0 || macro > 99) {
      rejected.push({ rowIndex, macro, reason: 'macro-out-of-range' });
      continue;
    }
    const base = shortcutEntryOffset(macro);
    const mainId = signedIntFromAtoiLike(row.mainId) & 0xffff;
    memoryWriteU16(memory, base, mainId);
    writes.push({ macro, field: 'mainId', offset: base, size: 2 });
    if (mainId === 0xffff) {
      if (
        !(row.textBytes instanceof Uint8Array)
        || row.textBytes.length < 128
      ) {
        throw new Error(
          `shortcut row macro ${macro} with mainId 0xffff requires >=128 text bytes`,
        );
      }
      const bytes = Buffer.from(row.textBytes.subarray(0, 128));
      memoryWriteBytes(memory, base + 0x02, bytes);
      writes.push({ macro, field: 'mainText', offset: base + 0x02, size: 128 });
    } else {
      memoryWriteU8(memory, base + 0x02, 0);
      writes.push({ macro, field: 'mainText[0]', offset: base + 0x02, size: 1 });
    }
    if (mainId === 0xfffe) {
      memoryWriteU32(
        memory,
        base + 0x84,
        uint32FromAtoiLike(row.itemId),
      );
      memoryWriteU8(
        memory,
        base + 0x88,
        uint32FromAtoiLike(row.slotType),
      );
      memoryWriteU8(
        memory,
        base + 0x89,
        uint32FromAtoiLike(row.slotIndex),
      );
      writes.push(
        { macro, field: 'itemId', offset: base + 0x84, size: 4 },
        { macro, field: 'itemType', offset: base + 0x88, size: 1 },
        { macro, field: 'itemIndex', offset: base + 0x89, size: 1 },
      );
    }
    applied.push({ rowIndex, macro, mainId });
  }
  return {
    memory,
    queryLimit: 100,
    inputRowCount: rows.length,
    processedRowCount: limitedRows.length,
    droppedRows,
    applied,
    rejected,
    writes,
  };
}

export function serializeShortcutEntryForSave(
  memory,
  macro,
  { charId = 1, serverId = 1 } = {},
) {
  const state = readShortcutEntryState(memory, macro);
  if (state.mainId === 0) {
    return {
      macro,
      mainId: 0,
      skipped: true,
      row: null,
      statement: null,
    };
  }
  if (state.mainId === 0xffff) {
    const textHex = state.mainText.toString('hex');
    return {
      macro,
      mainId: state.mainId,
      skipped: false,
      row: {
        macroId: String(macro),
        mainId: '65535',
        textBytes: Buffer.from(state.mainText),
        itemId: null,
        slotType: null,
        slotIndex: null,
      },
      statement:
        `insert into ICharShortcut set ServerID=${serverId}, CharID=${charId}, `
        + `CharShortcutID=${macro}, SpellSkillID=65535, String=0x${textHex}`,
    };
  }
  if (state.mainId === 0xfffe) {
    return {
      macro,
      mainId: state.mainId,
      skipped: false,
      row: {
        macroId: String(macro),
        mainId: '65534',
        textBytes: null,
        itemId: String(state.itemId),
        slotType: String(state.itemType),
        slotIndex: String(state.itemIndex),
      },
      statement:
        `insert into ICharShortcut set ServerID=${serverId}, CharID=${charId}, `
        + `CharShortcutID=${macro}, SpellSkillID=65534, `
        + `ItemId = ${state.itemId}, SlotType = ${state.itemType}, `
        + `SlotIdx = ${state.itemIndex}`,
    };
  }
  return {
    macro,
    mainId: state.mainId,
    skipped: false,
    row: {
      macroId: String(macro),
      mainId: String(state.mainId),
      textBytes: null,
      itemId: null,
      slotType: null,
      slotIndex: null,
    },
    statement:
      `insert into ICharShortcut set ServerID=${serverId}, CharID=${charId}, `
      + `CharShortcutID=${macro}, SpellSkillID=${state.mainId}`,
  };
}

export function savePlayerShortcutModel(
  memory,
  { charId = 1, serverId = 1 } = {},
) {
  const rows = [];
  const insertStatements = [];
  const zeroMacros = [];
  for (let macro = 0; macro < 100; macro += 1) {
    const entry = serializeShortcutEntryForSave(memory, macro, {
      charId,
      serverId,
    });
    if (entry.skipped) {
      zeroMacros.push(macro);
      continue;
    }
    rows.push(entry.row);
    insertStatements.push(entry.statement);
  }
  const deleteStatement =
    `delete from ICharShortcut where CharID=${charId} and ServerID=${serverId}`;
  return {
    charId,
    serverId,
    deleteStatement,
    deleteFirst: true,
    transactionProtected: false,
    loopRange: [0, 99],
    nonZeroCount: rows.length,
    zeroCount: zeroMacros.length,
    zeroMacros,
    rows,
    insertStatements,
    statements: [deleteStatement, ...insertStatements],
  };
}

export function modelCraftSkillRead(rows, options = {}) {
  const memory = cloneMemory(options.initialMemory ?? createPlayerMemory());
  const levels = [];
  const exps = [];
  if (rows.length === 0) {
    memoryFill(memory, LAYOUT_SPEC.craftSkillLevels.offset, 20, 0);
    memoryFill(memory, LAYOUT_SPEC.craftSkillExp.offset, 80, 0);
    return {
      memory,
      rowCount: 0,
      initializedToZero: true,
      insertedDefaultRow: true,
      levels: Array(20).fill(0),
      exps: Array(20).fill(0),
    };
  }
  const row = rows[0];
  for (let index = 0; index < 20; index += 1) {
    const level =
      uint32FromAtoiLike(row[index * 2] ?? 0) & 0xff;
    const exp =
      uint32FromAtoiLike(row[index * 2 + 1] ?? 0) >>> 0;
    levels.push(level);
    exps.push(exp);
    memoryWriteU8(
      memory,
      LAYOUT_SPEC.craftSkillLevels.offset + index,
      level,
    );
    memoryWriteU32(
      memory,
      LAYOUT_SPEC.craftSkillExp.offset + index * 4,
      exp,
    );
  }
  return {
    memory,
    rowCount: rows.length,
    initializedToZero: false,
    insertedDefaultRow: false,
    levels,
    exps,
  };
}

export function savePlayerCraftskillModel(
  memory,
  { charId = 1, serverId = 1 } = {},
) {
  const assignments = [];
  for (let index = 0; index < 20; index += 1) {
    const skillNumber = String(index + 1).padStart(2, '0');
    const level = memoryReadU8(
      memory,
      LAYOUT_SPEC.craftSkillLevels.offset + index,
    );
    const exp = memoryReadU32(
      memory,
      LAYOUT_SPEC.craftSkillExp.offset + index * 4,
    );
    assignments.push(
      `cs${skillNumber}Level=${level},cs${skillNumber}Exp=${exp}`,
    );
  }
  return {
    loopRange: [0, 19],
    levelsOffset: LAYOUT_SPEC.craftSkillLevels.offset,
    expsOffset: LAYOUT_SPEC.craftSkillExp.offset,
    statement:
      `update ICharCraftSkill set ${assignments.join(',')} `
      + `where CharID=${charId} and ServerID=${serverId}`,
  };
}

export function readItemsWeight(memory) {
  return readFloat32Bits(
    memoryReadBytes(memory, LAYOUT_SPEC.itemsWeight.offset, 4),
  );
}

export function writeItemsWeight(memory, value) {
  memoryWriteBytes(
    memory,
    LAYOUT_SPEC.itemsWeight.offset,
    float32Bits(value),
  );
}

export function modelWeightDelta(memory, delta, direction = 'inc') {
  const updated = cloneMemory(memory);
  const before = readItemsWeight(updated);
  const after = Math.fround(
    direction === 'dec'
      ? Math.fround(before - Math.fround(delta))
      : Math.fround(before + Math.fround(delta)),
  );
  writeItemsWeight(updated, after);
  return {
    before,
    delta: Math.fround(delta),
    after: readItemsWeight(updated),
    offset: LAYOUT_SPEC.itemsWeight.offset,
    size: 4,
    memory: updated,
  };
}

function decodeAddress(address) {
  return typeof address === 'string' ? Number.parseInt(address, 0) >>> 0 : address >>> 0;
}

function decodeCallTarget(elf, address) {
  const bytes = elf.readVirtual(address, 5);
  if (bytes[0] !== 0xe8) {
    return { valid: false, bytes };
  }
  const relative = bytes.readInt32LE(1);
  return {
    valid: true,
    bytes,
    target: (address + 5 + relative) >>> 0,
    relative,
  };
}

function decodeBranchTarget(elf, anchor) {
  if (anchor.kind === 'short-jcc' || anchor.kind === 'short-jmp') {
    const bytes = elf.readVirtual(anchor.address, 2);
    const relative = bytes.readInt8(1);
    return {
      valid: bytes[0] === anchor.opcode,
      bytes,
      target: (anchor.address + 2 + relative) >>> 0,
      relative,
    };
  }
  const immediateOffset = anchor.kind === 'rel32-jmp' ? 1 : 2;
  const length = anchor.kind === 'rel32-jmp' ? 5 : 6;
  const bytes = elf.readVirtual(anchor.address, length);
  const relative = bytes.readInt32LE(immediateOffset);
  return {
    valid:
      (anchor.kind === 'rel32-jmp'
        && bytes[0] === (anchor.opcode & 0xff))
      || (
        anchor.kind === 'near-jcc'
        && bytes[0] === ((anchor.opcode >>> 8) & 0xff)
        && bytes[1] === (anchor.opcode & 0xff)
      ),
    bytes,
    target: (anchor.address + length + relative) >>> 0,
    relative,
  };
}

function symbolForAddress(elf, address) {
  const pltName = elf.pltSymbolByAddress.get(address);
  if (pltName) return pltName;
  const match = [...elf.symbolByName.values()].find(
    (symbol) => symbol.value === address,
  );
  return match?.name ?? null;
}

function inspectReport(reportPath) {
  const exists = fs.existsSync(reportPath);
  if (!exists) return { exists: false, path: reportPath };
  const stat = fs.lstatSync(reportPath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    return { exists: true, path: reportPath, regular: false };
  }
  const buffer = fs.readFileSync(reportPath);
  const text = buffer.toString('utf8');
  return {
    exists: true,
    regular: true,
    path: reportPath,
    buffer,
    text,
    identity: {
      path: REPORT_RELATIVE_PATH,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    },
  };
}

function inspectOutputDirectory(outputDirectory) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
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
      directoryError:
        `output directory is a symlink-or-junction: ${outputDirectory}`,
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: `output path is not a directory: ${outputDirectory}`,
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const dirents = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const entries = dirents.map((entry) => entry.name);
  const unexpectedEntries = dirents
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = dirents
    .filter(
      (entry) =>
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile()),
    )
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entries.includes(name),
  );
  return {
    exists: true,
    directoryError: null,
    entries,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

function manifestEntryFor(relativePath, text) {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
}

export function defaultZonedPath() {
  if (process.env.GAYAX_E158_ZONED_PATH) {
    return path.resolve(process.env.GAYAX_E158_ZONED_PATH);
  }
  const serverRoot = process.env.GAYAX_E158_SERVER_ROOT
    ? path.resolve(process.env.GAYAX_E158_SERVER_ROOT)
    : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
  return path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');
}

export function outputDirectoryForRun() {
  return process.env.GAYAX_E158_OUTPUT_DIR
    ? path.resolve(process.env.GAYAX_E158_OUTPUT_DIR)
    : defaultOutputDirectory;
}

function assertionSummary() {
  const areas = {};
  let passed = 0;
  let failed = 0;
  for (const assertion of assertions) {
    areas[assertion.area] = (areas[assertion.area] ?? 0) + 1;
    if (assertion.pass) passed += 1;
    else failed += 1;
  }
  return {
    total: assertions.length,
    passed,
    failed,
    uniqueIds: assertionIds.size,
    areas: Object.fromEntries(
      Object.entries(areas).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
  };
}

function readCheckedFile(absolutePath, spec, id) {
  let stat;
  try {
    stat = fs.lstatSync(absolutePath);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new Error(`${id} file is missing: ${absolutePath}`);
    }
    throw error;
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`${id} is not a regular file: ${absolutePath}`);
  }
  const buffer = fs.readFileSync(absolutePath);
  if (spec.bytes !== undefined && buffer.length !== spec.bytes) {
    throw new Error(
      `${id} byte mismatch: observed=${buffer.length} expected=${spec.bytes}`,
    );
  }
  const digest = sha256(buffer);
  if (spec.sha256 !== undefined && digest !== spec.sha256) {
    throw new Error(
      `${id} sha256 mismatch: observed=${digest} expected=${spec.sha256}`,
    );
  }
  return {
    path: absolutePath,
    buffer,
    bytes: buffer.length,
    sha256: digest,
  };
}

function summarizeEntry(memory, macro) {
  const state = readShortcutEntryState(memory, macro);
  return {
    macro,
    base: state.base,
    mainId: state.mainId,
    mainTextHex: state.mainText.toString('hex'),
    mainTextFirstByte: state.mainText[0],
    mainTextTailAll: state.mainText.subarray(1).every((byte) => byte === state.mainText[1])
      ? state.mainText[1]
      : null,
    itemId: state.itemId,
    itemType: state.itemType,
    itemIndex: state.itemIndex,
    padding82Hex: state.padding82.toString('hex'),
    padding8aHex: state.padding8a.toString('hex'),
  };
}

function changedRanges(before, after) {
  if (before.length !== after.length) {
    throw new RangeError('memory snapshots differ in length');
  }
  const ranges = [];
  let start = -1;
  for (let index = 0; index <= before.length; index += 1) {
    const changed = index < before.length && before[index] !== after[index];
    if (changed && start < 0) start = index;
    if (!changed && start >= 0) {
      ranges.push({
        start: LAYOUT_SPEC.windowStart + start,
        endExclusive: LAYOUT_SPEC.windowStart + index,
        size: index - start,
      });
      start = -1;
    }
  }
  return ranges;
}

function rangeTuple(ranges) {
  return ranges.map((range) => [range.start, range.endExclusive]);
}

function changedOnlyWithin(before, after, allowedRanges) {
  return changedRanges(before, after).every((range) =>
    allowedRanges.some(
      ([start, endExclusive]) =>
        range.start >= start && range.endExclusive <= endExclusive,
    ),
  );
}

function compactPayload(payload) {
  if (!payload) return payload;
  return Object.fromEntries(
    Object.entries(payload).map(([key, value]) => [
      key,
      Buffer.isBuffer(value)
        ? value.toString('hex')
        : value instanceof Uint8Array
          ? Buffer.from(value).toString('hex')
          : value,
    ]),
  );
}

function resolveDependencyPath(spec, { repositoryRoot = repoRoot } = {}) {
  return path.join(repositoryRoot, ...spec.logicalPath.split('/'));
}

function assertInFunctionSpan(id, address, size, spans) {
  const match = spans.find(
    (span) => address >= span.address && address + size <= span.address + span.size,
  );
  assertTrue(
    `binary.anchor.${id}.span`,
    `anchor ${id} lies inside one declared function span`,
    Boolean(match),
    { address: hex(address), size, matchedSpan: match?.id ?? null },
  );
}

function assertLayoutAudit(layout) {
  assertEqual(
    'layout.entries.count',
    'shortcut entry table contains exactly 100 entries',
    layout.entries.length,
    100,
  );
  assertEqual(
    'layout.leafRegionCount',
    'layout has 705 non-overlapping leaf regions',
    layout.leafRegionCount,
    705,
  );
  assertEqual(
    'layout.totalLeafBytes',
    'leaf regions cover the complete 0x3720 B player window',
    layout.totalLeafBytes,
    LAYOUT_SPEC.windowEndExclusive - LAYOUT_SPEC.windowStart,
  );
  assertEqual(
    'layout.windowBytes',
    'player window length is 0x3720 B',
    layout.windowBytes,
    0x3720,
  );
  assertEqual(
    'layout.overlapCount',
    'leaf regions have no overlap',
    layout.overlapCount,
    0,
  );
  assertEqual(
    'layout.gapCount',
    'leaf regions have no gap',
    layout.gapCount,
    0,
  );
  assertEqual(
    'layout.outOfBoundsCount',
    'all leaf regions stay inside 0xb9d0..0xf0f0',
    layout.outOfBoundsCount,
    0,
  );
  assertEqual(
    'layout.crossSlotOverlapCount',
    'no shortcut field overlaps the next entry',
    layout.crossSlotOverlapCount,
    0,
  );
  assertEqual(
    'layout.craftOverlapCount',
    'no shortcut field overlaps craftskill regions',
    layout.craftOverlapCount,
    0,
  );
  for (const entry of layout.entries) {
    const expectedBase =
      LAYOUT_SPEC.shortcutArray.offset
      + entry.macro * LAYOUT_SPEC.shortcutArray.stride;
    const fieldChecks = LAYOUT_SPEC.fields.every((field) => {
      const actual = entry.fields.find((candidate) =>
        candidate.name === field.name,
      );
      return (
        actual
        && actual.offset === expectedBase + field.relativeOffset
        && actual.endExclusive
          === expectedBase + field.relativeOffset + field.size
        && actual.size === field.size
      );
    });
    assertTrue(
      `layout.entry.${String(entry.macro).padStart(2, '0')}`,
      `shortcut entry ${entry.macro} uses independent 0x8c B layout at ${hex(expectedBase)}`,
      (
        entry.base === expectedBase
        && entry.endExclusive === expectedBase + 0x8c
        && fieldChecks
      ),
      {
        macro: entry.macro,
        base: hex(entry.base),
        endExclusive: hex(entry.endExclusive),
        fieldChecks,
      },
    );
  }
  assertDeepEqual(
    'layout.boundaryRanges',
    'boundary ranges pin weight, paddings, shortcut array and craftskill',
    layout.boundaryFacts,
    {
      itemsWeightRange: [0x0000_b9d0, 0x0000_b9d4],
      preShortcutPaddingRange: [0x0000_b9d4, 0x0000_b9d8],
      shortcutArrayRange: [0x0000_b9d8, 0x0000_f088],
      shortcutTailPaddingRange: [0x0000_f088, 0x0000_f08c],
      craftSkillLevelsRange: [0x0000_f08c, 0x0000_f0a0],
      craftSkillExpRange: [0x0000_f0a0, 0x0000_f0f0],
      macro99: {
        base: 0x0000_effc,
        mainId: [0x0000_effc, 0x0000_effe],
        mainText: [0x0000_effe, 0x0000_f07e],
        padding82: [0x0000_f07e, 0x0000_f080],
        itemId: [0x0000_f080, 0x0000_f084],
        itemType: [0x0000_f084, 0x0000_f085],
        itemIndex: [0x0000_f085, 0x0000_f086],
        padding8a: [0x0000_f086, 0x0000_f088],
      },
      hypotheticalMacro100Base: 0x0000_f088,
      hypotheticalMacro100EndExclusive: 0x0000_f088 + 0x8c,
    },
  );
  for (const entry of layout.e118Cases) {
    assertTrue(
      `layout.e118Parity.${entry.macro}`,
      `E118 numeric addresses equal true fields at macro ${entry.macro} while the named base is 8 B early`,
      (
        entry.baseDeltaBytes === 8
        && Object.values(entry.numericParity).every(Boolean)
        && (entry.macro === 99
          || (
            entry.itemIdToNextTrueBase === 8
            && entry.itemIdToNextE118Base === 0
          ))
      ),
      entry,
    );
  }
  assertEqual(
    'layout.macro100.overlapTailPadding',
    'hypothetical macro 100 begins at shortcut tail padding 0xf088',
    layout.boundaryFacts.hypotheticalMacro100Base,
    LAYOUT_SPEC.shortcutTailPadding.offset,
  );
  assertTrue(
    'layout.macro100.overlapsCraft',
    'hypothetical macro 100 would cross into craftSkillLevels, justifying strict macro<=99 guards',
    (
      layout.boundaryFacts.hypotheticalMacro100Base < 0xf08c
      && layout.boundaryFacts.hypotheticalMacro100EndExclusive > 0xf08c
    ),
    layout.boundaryFacts,
  );
}

export function verifyE158Evidence({
  zonedPath = defaultZonedPath(),
  repositoryRoot = repoRoot,
  reportPath = path.join(repositoryRoot, ...REPORT_RELATIVE_PATH.split('/')),
  dependencyOverrides = {},
} = {}) {
  assertions.length = 0;
  assertionIds.clear();

  const zonedSpec = INPUT_SPECS[0];
  const zonedRead = readCheckedFile(zonedPath, zonedSpec, 'zoned');
  assertTrue(
    'input.zoned.identity',
    'zoned matches frozen 3380823 B / SHA-256 identity',
    (
      zonedRead.bytes === zonedSpec.bytes
      && zonedRead.sha256 === zonedSpec.sha256
    ),
    {
      logicalPath: zonedSpec.logicalPath,
      bytes: zonedRead.bytes,
      sha256: zonedRead.sha256,
    },
  );

  const dependencyDocuments = {};
  for (const spec of DEPENDENCY_SPECS) {
    const override = dependencyOverrides[spec.id];
    const absolutePath = override
      ? path.resolve(override)
      : resolveDependencyPath(spec, { repositoryRoot });
    const checked = readCheckedFile(absolutePath, spec, spec.id);
    let document = null;
    let parseError = null;
    try {
      document = JSON.parse(checked.buffer.toString('utf8'));
    } catch (error) {
      parseError = error?.message ?? String(error);
    }
    const observedAssertions =
      document?.summary?.assertionCount
      ?? document?.verification?.assertionsCount
      ?? null;
    assertTrue(
      `dependency.${spec.id}.identity`,
      `${spec.id} matches frozen bytes/SHA-256/schema/assertion identity`,
      (
        !parseError
        && document?.schema === spec.schema
        && observedAssertions === spec.assertions
        && document?.staticOnly === true
        && document?.runtimeClaim === false
      ),
      {
        logicalPath: spec.logicalPath,
        bytes: checked.bytes,
        sha256: checked.sha256,
        schema: document?.schema ?? null,
        assertions: observedAssertions,
        parseError,
      },
    );
    dependencyDocuments[spec.id] = {
      ...(document ?? {}),
      __rawText: checked.buffer.toString('utf8'),
      __identity: {
        id: spec.id,
        role: spec.role,
        logicalPath: spec.logicalPath,
        bytes: checked.bytes,
        sha256: checked.sha256,
        schema: document?.schema ?? null,
        assertions: observedAssertions,
        staticOnly: document?.staticOnly ?? null,
        runtimeClaim: document?.runtimeClaim ?? null,
      },
    };
  }

  const e118RawText = dependencyDocuments.e118_evidence.__rawText;
  const e118PriorClaims = [
    'B=player+macroId*0x8c+0xb9d0',
    'itemId 起点等于下一 macro 基址',
    '跨槽别名',
  ];
  assertTrue(
    'correction.e118.frozenClaimsLocated',
    'frozen E118 evidence contains the three claims corrected by E158',
    e118PriorClaims.every((claim) => e118RawText.includes(claim)),
    {
      claims: e118PriorClaims.map((claim) => ({
        claim,
        found: e118RawText.includes(claim),
      })),
    },
  );

  const report = inspectReport(reportPath);
  const reportMarkers = [
    'E158',
    'E118-R04',
    '0xb9d8',
    '0xf088',
    '0xf08c',
    '静态',
  ];
  assertTrue(
    'report.identity.regular',
    'E158 report exists as a regular non-symlink file',
    Boolean(report.exists && report.regular),
    report.identity ?? { exists: report.exists, regular: report.regular ?? false },
  );
  assertTrue(
    'report.identity.markers',
    'E158 report contains evidence, layout correction, boundary and static-only markers',
    Boolean(report.regular && reportMarkers.every((marker) => report.text.includes(marker))),
    {
      missingMarkers: report.regular
        ? reportMarkers.filter((marker) => !report.text.includes(marker))
        : reportMarkers,
    },
  );

  const elf = parseElf32(zonedRead.buffer);
  const header = elf.header;
  assertTrue(
    'elf.header',
    'zoned is ELF32 little-endian i386 ET_EXEC with six program headers and 29 section headers',
    (
      header.magic === '7f454c46'
      && header.class === 1
      && header.data === 1
      && header.version === 1
      && header.type === 2
      && header.machine === 3
      && header.programHeaderCount === 6
      && header.sectionHeaderCount === 29
    ),
    header,
  );
  const textSection = elf.textSection;
  assertTrue(
    'elf.textSection',
    '.text section matches frozen address/file offset/size',
    (
      textSection?.name === TEXT_SECTION_SPEC.name
      && textSection.address === TEXT_SECTION_SPEC.address
      && textSection.fileOffset === TEXT_SECTION_SPEC.fileOffset
      && textSection.size === TEXT_SECTION_SPEC.size
    ),
    textSection ?? null,
  );

  const spanEvidence = SERVER_FUNCTION_SPANS.map((spec) => {
    const fileOffset = elf.virtualToFileOffset(spec.address);
    const bytes = elf.readVirtual(spec.address, spec.size);
    const digest = sha256(bytes);
    const symbol = elf.symbolByName.get(spec.id) ?? null;
    const exactSymbol = (
      symbol
      && symbol.value === spec.address
      && symbol.size === spec.size
    );
    assertTrue(
      `span.${spec.id}`,
      `${spec.id} matches exact ${spec.size} B ELF symbol boundary and SHA-256`,
      (
        bytes.length === spec.size
        && digest === spec.sha256
        && fileOffset >= 0
        && exactSymbol
      ),
      {
        address: hex(spec.address),
        size: spec.size,
        fileOffset,
        sha256: digest,
        symbol: symbol
          ? { value: hex(symbol.value), size: symbol.size }
          : null,
        exactSymbol: Boolean(exactSymbol),
      },
    );
    return {
      id: spec.id,
      role: spec.role,
      address: hex(spec.address),
      size: spec.size,
      fileOffset,
      sha256: digest,
      symbol: symbol
        ? { name: symbol.name, value: hex(symbol.value), size: symbol.size }
        : null,
      exactSymbol: Boolean(exactSymbol),
    };
  });

  const rawAnchorEvidence = RAW_ANCHORS.map((anchor) => {
    const bytes = elf.readVirtual(anchor.address, anchor.size);
    const observedHex = bytes.toString('hex');
    const span = SERVER_FUNCTION_SPANS.find(
      (candidate) => candidate.id === anchor.functionId,
    );
    assertTrue(
      `raw.${anchor.id}`,
      `raw anchor ${anchor.id} matches exact bytes inside ${anchor.functionId}`,
      (
        observedHex === anchor.hex
        && Boolean(span)
        && anchor.address >= span.address
        && anchor.address + anchor.size <= span.address + span.size
      ),
      {
        address: hex(anchor.address),
        size: anchor.size,
        observedHex,
        expectedHex: anchor.hex,
      },
    );
    return {
      ...anchor,
      address: hex(anchor.address),
      observedHex,
      matched: observedHex === anchor.hex,
    };
  });

  const sqlAnchorEvidence = SQL_STRING_ANCHORS.map((anchor) => {
    const fileOffset = elf.virtualToFileOffset(anchor.address);
    const observed = fileOffset >= 0
      ? readCString(zonedRead.buffer, fileOffset).toString('latin1')
      : null;
    assertTrue(
      `sql.${anchor.id}`,
      `SQL string anchor ${anchor.id} matches exact NUL-terminated bytes`,
      observed === anchor.text,
      {
        address: hex(anchor.address),
        fileOffset,
        observed,
        expected: anchor.text,
      },
    );
    return {
      id: anchor.id,
      address: hex(anchor.address),
      fileOffset,
      bytes: observed === null ? null : Buffer.byteLength(observed, 'latin1'),
      text: observed,
      matched: observed === anchor.text,
    };
  });

  const branchEvidence = CONTROL_FLOW_ANCHORS.map((anchor) => {
    const decoded = decodeBranchTarget(elf, anchor);
    const fn = SERVER_FUNCTION_SPANS.find(
      (candidate) => candidate.id === anchor.functionId,
    );
    const matched = (
      decoded.valid
      && decoded.target === anchor.target
      && Boolean(fn)
      && anchor.address >= fn.address
      && anchor.address + decoded.bytes.length <= fn.address + fn.size
      && anchor.target >= fn.address
      && anchor.target <= fn.address + fn.size
    );
    assertTrue(
      `branch.${anchor.id}`,
      `branch ${anchor.id} decodes to ${hex(anchor.target)} inside ${anchor.functionId}`,
      matched,
      {
        address: hex(anchor.address),
        opcode: hex(anchor.opcode, anchor.kind === 'near-jcc' ? 4 : 2),
        bytesHex: decoded.bytes.toString('hex'),
        target: hex(decoded.target),
        expectedTarget: hex(anchor.target),
        matched,
      },
    );
    return {
      ...anchor,
      address: hex(anchor.address),
      opcode: hex(anchor.opcode, anchor.kind === 'near-jcc' ? 4 : 2),
      target: hex(anchor.target),
      bytesHex: decoded.bytes.toString('hex'),
      decodedTarget: hex(decoded.target),
      matched,
    };
  });

  const callEvidence = CALL_ANCHORS.map((anchor) => {
    const decoded = decodeCallTarget(elf, anchor.address);
    const symbol = decoded.valid ? symbolForAddress(elf, decoded.target) : null;
    const fn = SERVER_FUNCTION_SPANS.find(
      (candidate) => candidate.id === anchor.functionId,
    );
    const matched = (
      decoded.valid
      && decoded.target === anchor.target
      && symbol === anchor.expectedName
      && Boolean(fn)
      && anchor.address >= fn.address
      && anchor.address + 5 <= fn.address + fn.size
    );
    assertTrue(
      `call.${anchor.id}`,
      `direct CALL ${anchor.id} targets ${hex(anchor.target)} (${anchor.expectedName})`,
      matched,
      {
        address: hex(anchor.address),
        bytesHex: decoded.bytes.toString('hex'),
        target: decoded.valid ? hex(decoded.target) : null,
        symbol,
        expectedTarget: hex(anchor.target),
        expectedName: anchor.expectedName,
        matched,
      },
    );
    return {
      ...anchor,
      address: hex(anchor.address),
      target: hex(anchor.target),
      bytesHex: decoded.bytes.toString('hex'),
      decodedTarget: decoded.valid ? hex(decoded.target) : null,
      observedSymbol: symbol,
      matched,
    };
  });

  const layout = auditShortcutLayout();
  assertLayoutAudit(layout);

  const modelFixtures = verifyModelFixtures();

  const summary = assertionSummary();
  const modelAssertions = assertions.filter(
    (assertion) => assertion.area === 'model',
  ).length;
  const staticAssertions = summary.total - modelAssertions;
  if (summary.failed !== 0 || summary.uniqueIds !== summary.total) {
    throw new Error(
      `E158 assertion failure: ${JSON.stringify(
        assertions.filter((assertion) => !assertion.pass),
        null,
        2,
      )}`,
    );
  }

  const {
    buffer: _zonedBuffer,
    path: _zonedPath,
    ...zonedIdentity
  } = zonedRead;
  return {
    schema: DOCUMENT_SCHEMAS.evidence,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    generatedAt: FIXED_TIMESTAMP,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.primaryRoutes, ...ROUND.relatedRoutes],
    status: EVIDENCE_STATUS,
    routeStatus: ROUND.status,
    title:
      'E158 快捷栏独立结构边界与跨槽别名纠偏静态闭环',
    staticOnly: true,
    runtimeClaim: false,
    scope: {
      lockedSlice:
        'E118-R04 快捷栏布局、B+0x8c..+0x91 跨槽别名纠偏与 macro99/craftskill 邻接边界',
      included: [
        '0x8033 / 0x8384 / 0x8108 服务端 guard、写入顺序与发送/保存合同',
        'read_player_shortcut / save_player_shortcut 的 100 行、0..99 与三类哨兵模型',
        'send_player_shortcut / send_player_shortcut97 的 0..99 投影模型',
        'read_player_craftskill / save_player_craftskill 与 itemsWeight 邻接边界',
        'ELF 15 函数跨度、61 raw anchors、11 SQL anchors、17 分支、18 直接 CALL',
      ],
      excluded: [
        '在线 MySQL / SSH / 抓包 / 服务启停',
        '真实客户端 UI 0..99 操作、并发保存与端到端回放',
        '共享路线图、记分卡、Issue 与版本文件写操作',
      ],
    },
    inputs: {
      zoned: {
        ...zonedIdentity,
        id: zonedSpec.id,
        role: zonedSpec.role,
        logicalPath: zonedSpec.logicalPath,
      },
      dependencies: DEPENDENCY_SPECS.map((spec) => ({
        ...dependencyDocuments[spec.id].__identity,
        expected: spec,
      })),
    },
    report: report.identity,
    binaryEvidence: {
      elfHeader: header,
      textSection: {
        name: textSection.name,
        address: hex(textSection.address),
        fileOffset: hex(textSection.fileOffset),
        size: textSection.size,
      },
      programHeaders: elf.segments,
      sectionCount: elf.sections.length,
      spans: spanEvidence,
      rawAnchors: rawAnchorEvidence,
      sqlAnchors: sqlAnchorEvidence,
      branches: branchEvidence,
      calls: callEvidence,
    },
    layoutAudit: {
      fieldLayout: LAYOUT_SPEC.fields,
      itemsWeight: LAYOUT_SPEC.itemsWeight,
      preShortcutPadding: LAYOUT_SPEC.preShortcutPadding,
      shortcutArray: LAYOUT_SPEC.shortcutArray,
      shortcutTailPadding: LAYOUT_SPEC.shortcutTailPadding,
      craftSkillLevels: LAYOUT_SPEC.craftSkillLevels,
      craftSkillExp: LAYOUT_SPEC.craftSkillExp,
      leafRegionCount: layout.leafRegionCount,
      totalLeafBytes: layout.totalLeafBytes,
      windowBytes: layout.windowBytes,
      overlapCount: layout.overlapCount,
      gapCount: layout.gapCount,
      outOfBoundsCount: layout.outOfBoundsCount,
      crossSlotOverlapCount: layout.crossSlotOverlapCount,
      craftOverlapCount: layout.craftOverlapCount,
      boundaryFacts: layout.boundaryFacts,
      e118Cases: layout.e118Cases,
      sampledEntries: [0, 1, 98, 99].map((macro) => layout.entries[macro]),
    },
    modelEvidence: modelFixtures,
    findings: FINDINGS,
    corrections: CORRECTIONS,
    implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
    residuals: E158_RESIDUALS,
    routeStatusProposal: ROUTE_STATUS_PROPOSAL,
    readonlyBoundary: READONLY_BOUNDARY,
    assertions: assertions.map((entry) => ({ ...entry })),
    verification: {
      assertionsCount: summary.total,
      staticAssertions,
      modelAssertions,
      passedAssertions: summary.passed,
      failedAssertions: summary.failed,
      uniqueAssertionIds: summary.uniqueIds,
      areas: summary.areas,
      staticOnly: true,
      runtimeClaim: false,
    },
  };
}

function verifyModelFixtures() {
  const macro100Seed = createPlayerMemory(0x6b);
  const playerShortcut100 = modelDoUpPlayerShortcut({
    macroId: 100,
    mainId: 0x1234,
    text: Buffer.from('must-not-write'),
    initialMemory: macro100Seed,
  });
  const itemShortcut100 = modelDoUpPlayerShortcutItem({
    macroId: 100,
    mainId: 0x1234,
    itemType: 6,
    itemIndex: 8,
    lookupIndex: 3,
    itemInstance: { instanceId: 99, boundMacroIndex: 0 },
    initialMemory: macro100Seed,
  });
  const deleteShortcut100 = modelDoUpDeletePlayerShortcut({
    macroId: 100,
    initialMemory: macro100Seed,
  });
  assertTrue(
    'model.guard.macro100',
    'all three shortcut mutators reject macro 100 without changing memory or sending/saving',
    (
      playerShortcut100.reason === 'macro-out-of-range'
      && itemShortcut100.reason === 'macro-out-of-range'
      && deleteShortcut100.reason === 'macro-out-of-range'
      && [playerShortcut100, itemShortcut100, deleteShortcut100]
        .every((result) =>
          result.accepted === false
          && result.sent === false
          && result.saveRequested === false
          && result.memory.equals(macro100Seed)
        )
    ),
    {
      playerShortcut100: {
        reason: playerShortcut100.reason,
        sent: playerShortcut100.sent,
        saveRequested: playerShortcut100.saveRequested,
      },
      itemShortcut100: {
        reason: itemShortcut100.reason,
        sent: itemShortcut100.sent,
        saveRequested: itemShortcut100.saveRequested,
      },
      deleteShortcut100: {
        reason: deleteShortcut100.reason,
        sent: deleteShortcut100.sent,
        saveRequested: deleteShortcut100.saveRequested,
      },
    },
  );
  const u16MaxShortcut = modelDoUpPlayerShortcut({
    macroId: 0xffff,
    initialMemory: macro100Seed,
  });
  assertTrue(
    'model.guard.u16max',
    'u16 max macro 65535 is rejected by the same >99 guard',
    (
      u16MaxShortcut.accepted === false
      && u16MaxShortcut.reason === 'macro-out-of-range'
      && u16MaxShortcut.memory.equals(macro100Seed)
    ),
    {
      macro: u16MaxShortcut.macro,
      reason: u16MaxShortcut.reason,
      accepted: u16MaxShortcut.accepted,
    },
  );

  const macro0Seed = createPlayerMemory(0x7c);
  writeCanonicalShortcutEntry(macro0Seed, 0, {
    mainId: 0x1111,
    mainText: Buffer.alloc(128, 0x41),
    itemId: 0x4433_2211,
    itemType: 0x55,
    itemIndex: 0x66,
  });
  const macro0Before = Buffer.from(macro0Seed);
  const macro0Update = modelDoUpPlayerShortcut({
    macroId: 0,
    mainId: 0x2222,
    text: Buffer.from('HI\0TAIL'),
    initialMemory: macro0Seed,
  });
  const macro0Entry = readShortcutEntryState(macro0Update.memory, 0);
  const macro0Ranges = changedRanges(macro0Before, macro0Update.memory);
  assertTrue(
    'model.doUpShortcut.macro0',
    'macro 0 update writes mainId and 128 B NUL-padded text while preserving item binding bytes',
    (
      macro0Update.accepted === true
      && macro0Update.previousMainId === 0x1111
      && macro0Update.sent === true
      && macro0Update.saveRequested === true
      && macro0Entry.mainId === 0x2222
      && macro0Entry.mainText[0] === 0x48
      && macro0Entry.mainText[1] === 0x49
      && macro0Entry.mainText.subarray(2).every((byte) => byte === 0)
      && macro0Entry.itemId === 0x4433_2211
      && macro0Entry.itemType === 0x55
      && macro0Entry.itemIndex === 0x66
      && isDeepStrictEqual(rangeTuple(macro0Ranges), [
        [0x0000_b9d8, 0x0000_ba5a],
      ])
    ),
    {
      accepted: macro0Update.accepted,
      previousMainId: macro0Update.previousMainId,
      sent: macro0Update.sent,
      saveRequested: macro0Update.saveRequested,
      changedRanges: rangeTuple(macro0Ranges),
      entryAfter: summarizeEntry(macro0Update.memory, 0),
    },
  );

  const macro99Seed = createPlayerMemory(0x7c);
  writeCanonicalShortcutEntry(macro99Seed, 98, {
    mainId: 0x9898,
    mainText: Buffer.alloc(128, 0x39),
    itemId: 0x9897_9695,
    itemType: 0x94,
    itemIndex: 0x93,
  });
  writeCanonicalShortcutEntry(macro99Seed, 99, {
    mainId: 0x1111,
    mainText: Buffer.alloc(128, 0x41),
    itemId: 0x4433_2211,
    itemType: 0x55,
    itemIndex: 0x66,
  });
  const macro99Before = Buffer.from(macro99Seed);
  const macro99Update = modelDoUpPlayerShortcut({
    macroId: 99,
    mainId: 0x2222,
    text: Buffer.from('MACRO-99'),
    initialMemory: macro99Seed,
  });
  const macro99Ranges = changedRanges(macro99Before, macro99Update.memory);
  const macro98After = readShortcutEntryState(macro99Update.memory, 98);
  const macro99EntryAfter = readShortcutEntryState(macro99Update.memory, 99);
  assertTrue(
    'model.doUpShortcut.macro99',
    'macro 99 update stays inside 0xeffc..0xf07e and leaves macro 98, tail padding, craftskill and weight untouched',
    (
      macro99Update.accepted === true
      && macro99Update.macro === 99
      && macro99EntryAfter.mainId === 0x2222
      && macro99EntryAfter.mainText.toString('latin1').startsWith('MACRO-99')
      && macro98After.mainId === 0x9898
      && macro98After.mainText.equals(Buffer.alloc(128, 0x39))
      && macro98After.itemId === 0x9897_9695
      && macro99Ranges.length > 0
      && changedOnlyWithin(macro99Before, macro99Update.memory, [
        [0x0000_effc, 0x0000_f07e],
      ])
      && memoryReadBytes(macro99Update.memory, 0xf07e, 0xa)
        .equals(macro99Before.subarray(0xf07e - 0xb9d0, 0xf088 - 0xb9d0))
      && memoryReadBytes(macro99Update.memory, 0xf08c, 0x64)
        .equals(macro99Before.subarray(0xf08c - 0xb9d0, 0xf0f0 - 0xb9d0))
      && memoryReadBytes(macro99Update.memory, 0xb9d0, 8)
        .equals(macro99Before.subarray(0, 8))
    ),
    {
      accepted: macro99Update.accepted,
      macro: macro99Update.macro,
      changedRanges: rangeTuple(macro99Ranges),
      entryAfter: summarizeEntry(macro99Update.memory, 99),
      macro98After: summarizeEntry(macro99Update.memory, 98),
    },
  );

  const itemSeed = createPlayerMemory(0x7c);
  writeCanonicalShortcutEntry(itemSeed, 98, {
    mainId: 0x9898,
    mainText: Buffer.alloc(128, 0x39),
    itemId: 0x9897_9695,
    itemType: 0x94,
    itemIndex: 0x93,
  });
  writeCanonicalShortcutEntry(itemSeed, 99, {
    mainId: 0x1234,
    mainText: Buffer.alloc(128, 0x33),
    itemId: 0x0000_0000,
    itemType: 0x10,
    itemIndex: 0x20,
  });
  const itemBefore = Buffer.from(itemSeed);
  const itemInstance = {
    instanceId: 0xdead_beef,
    boundMacroIndex: 0,
  };
  const itemSuccess = modelDoUpPlayerShortcutItem({
    macroId: 99,
    mainId: 0x1234,
    itemType: 0x10,
    itemIndex: 0x20,
    lookupIndex: 17,
    itemInstance,
    initialMemory: itemSeed,
  });
  const itemRanges = changedRanges(itemBefore, itemSuccess.memory);
  const itemEntryAfter = readShortcutEntryState(itemSuccess.memory, 99);
  assertTrue(
    'model.doUpShortcutItem.successMacro99',
    'item shortcut macro 99 writes zero text and itemId at +0x84, binds held item to macro+1=100 and leaves neighbors untouched',
    (
      itemSuccess.accepted === true
      && itemSuccess.lookupMatched === true
      && itemSuccess.partialWrite === false
      && itemSuccess.sent === true
      && itemSuccess.saveRequested === true
      && itemEntryAfter.itemId === 0xdead_beef
      && itemEntryAfter.mainText.every((byte) => byte === 0)
      && itemSuccess.itemInstanceAfter.boundMacroIndex === 100
      && itemSuccess.sendPayload.macro === 99
      && itemSuccess.sendPayload.itemId === 0xdead_beef
      && isDeepStrictEqual(rangeTuple(itemRanges), [
        [0x0000_effe, 0x0000_f07e],
        [0x0000_f080, 0x0000_f084],
      ])
      && memoryReadBytes(itemSuccess.memory, 0xf07e, 2)
        .equals(itemBefore.subarray(0xf07e - 0xb9d0, 0xf080 - 0xb9d0))
      && memoryReadBytes(itemSuccess.memory, 0xf084, 4)
        .equals(itemBefore.subarray(0xf084 - 0xb9d0, 0xf088 - 0xb9d0))
    ),
    {
      accepted: itemSuccess.accepted,
      lookupMatched: itemSuccess.lookupMatched,
      partialWrite: itemSuccess.partialWrite,
      sent: itemSuccess.sent,
      saveRequested: itemSuccess.saveRequested,
      changedRanges: rangeTuple(itemRanges),
      entryAfter: summarizeEntry(itemSuccess.memory, 99),
      itemInstanceAfter: itemSuccess.itemInstanceAfter,
    },
  );

  const negativeSeed = createPlayerMemory(0x7c);
  writeCanonicalShortcutEntry(negativeSeed, 99, {
    mainId: 0x7777,
    mainText: Buffer.alloc(128, 0xaa),
    itemId: 0x4433_2211,
    itemType: 0x55,
    itemIndex: 0x66,
  });
  const negativeBefore = Buffer.from(negativeSeed);
  const negativeResult = modelDoUpPlayerShortcutItem({
    macroId: 99,
    mainId: 0x1111,
    itemType: 0x10,
    itemIndex: 0x20,
    lookupIndex: -2,
    initialMemory: negativeSeed,
  });
  const negativeRanges = changedRanges(negativeBefore, negativeResult.memory);
  const negativeEntryAfter = readShortcutEntryState(negativeResult.memory, 99);
  assertTrue(
    'model.doUpShortcutItem.negativePartial',
    'negative held lookup (-2) preserves pre-lookup mainId/type/index/text writes, leaves old itemId stale, and skips send/save',
    (
      negativeResult.accepted === true
      && negativeResult.lookupMatched === false
      && negativeResult.partialWrite === true
      && negativeResult.sent === false
      && negativeResult.saveRequested === false
      && negativeEntryAfter.mainId === 0x1111
      && negativeEntryAfter.mainText.every((byte) => byte === 0)
      && negativeEntryAfter.itemId === 0x4433_2211
      && negativeEntryAfter.itemType === 0x10
      && negativeEntryAfter.itemIndex === 0x20
      && isDeepStrictEqual(rangeTuple(negativeRanges), [
        [0x0000_effc, 0x0000_f07e],
        [0x0000_f084, 0x0000_f086],
      ])
    ),
    {
      accepted: negativeResult.accepted,
      lookupMatched: negativeResult.lookupMatched,
      partialWrite: negativeResult.partialWrite,
      sent: negativeResult.sent,
      saveRequested: negativeResult.saveRequested,
      changedRanges: rangeTuple(negativeRanges),
      entryAfter: summarizeEntry(negativeResult.memory, 99),
    },
  );

  let nullInstanceError = null;
  try {
    modelDoUpPlayerShortcutItem({
      macroId: 0,
      mainId: 0x1234,
      lookupIndex: 0,
      itemInstance: null,
      initialMemory: createPlayerMemory(),
    });
  } catch (error) {
    nullInstanceError = error?.message ?? String(error);
  }
  assertTrue(
    'model.doUpShortcutItem.nullPositiveLookup',
    'positive held lookup with null itemInstance throws explicitly at the unchecked original dereference boundary',
    Boolean(nullInstanceError && nullInstanceError.includes('without a null check')),
    { error: nullInstanceError },
  );

  const deleteSeed = createPlayerMemory(0x7c);
  writeCanonicalShortcutEntry(deleteSeed, 99, {
    mainId: 0x7777,
    mainText: Buffer.alloc(128, 0xaa),
    itemId: 0xdead_beef,
    itemType: 0x12,
    itemIndex: 0x34,
  });
  const deleteBefore = Buffer.from(deleteSeed);
  const mismatchInstance = {
    instanceId: 0x1111_2222,
    boundMacroIndex: 99,
  };
  const deleteResult = modelDoUpDeletePlayerShortcut({
    macroId: 99,
    itemInstance: mismatchInstance,
    initialMemory: deleteSeed,
  });
  const deleteRanges = changedRanges(deleteBefore, deleteResult.memory);
  const deleteEntryAfter = readShortcutEntryState(deleteResult.memory, 99);
  assertTrue(
    'model.deleteShortcut.macro99',
    'delete macro 99 clears mainId/text/itemId/type/index, clears held binding even on id mismatch, and keeps padding/craft/weight intact',
    (
      deleteResult.accepted === true
      && deleteResult.itemMismatch === true
      && deleteResult.sent === true
      && deleteResult.saveRequested === true
      && deleteResult.sendPayload.text === null
      && deleteEntryAfter.mainId === 0
      && deleteEntryAfter.mainText.every((byte) => byte === 0)
      && deleteEntryAfter.itemId === 0
      && deleteEntryAfter.itemType === 0
      && deleteEntryAfter.itemIndex === 0
      && deleteResult.itemInstanceAfter.boundMacroIndex === 0
      && isDeepStrictEqual(rangeTuple(deleteRanges), [
        [0x0000_effc, 0x0000_f07e],
        [0x0000_f080, 0x0000_f086],
      ])
      && memoryReadBytes(deleteResult.memory, 0xf07e, 2)
        .equals(deleteBefore.subarray(0xf07e - 0xb9d0, 0xf080 - 0xb9d0))
      && memoryReadBytes(deleteResult.memory, 0xf086, 2)
        .equals(deleteBefore.subarray(0xf086 - 0xb9d0, 0xf088 - 0xb9d0))
    ),
    {
      accepted: deleteResult.accepted,
      itemFound: deleteResult.itemFound,
      itemMismatch: deleteResult.itemMismatch,
      sent: deleteResult.sent,
      saveRequested: deleteResult.saveRequested,
      changedRanges: rangeTuple(deleteRanges),
      entryBefore: summarizeEntry(deleteBefore, 99),
      entryAfter: summarizeEntry(deleteResult.memory, 99),
      itemInstanceAfter: deleteResult.itemInstanceAfter,
    },
  );
  const deleteNoInstance = modelDoUpDeletePlayerShortcut({
    macroId: 0,
    initialMemory: macro0Before,
  });
  assertTrue(
    'model.deleteShortcut.missingItemStillClears',
    'delete without a held lookup still clears the selected shortcut entry',
    (
      deleteNoInstance.accepted === true
      && deleteNoInstance.itemFound === false
      && readShortcutEntryState(deleteNoInstance.memory, 0).mainId === 0
      && readShortcutEntryState(deleteNoInstance.memory, 0).itemId === 0
    ),
    {
      accepted: deleteNoInstance.accepted,
      itemFound: deleteNoInstance.itemFound,
      entryAfter: summarizeEntry(deleteNoInstance.memory, 0),
    },
  );

  const sendMemory = createPlayerMemory();
  writeCanonicalShortcutEntry(sendMemory, 0, {
    mainId: 0x101,
    mainText: Buffer.from('SLOT-00'),
    itemId: 0x0102_0304,
    itemType: 0x05,
    itemIndex: 0x06,
  });
  writeCanonicalShortcutEntry(sendMemory, 50, {
    mainId: 0x202,
    mainText: Buffer.from('SLOT-50'),
    itemId: 0x1112_1314,
    itemType: 0x15,
    itemIndex: 0x16,
  });
  writeCanonicalShortcutEntry(sendMemory, 99, {
    mainId: 0x303,
    mainText: Buffer.from('SLOT-99'),
    itemId: 0xaabb_ccdd,
    itemType: 0xee,
    itemIndex: 0xff,
  });
  const sendStandard = modelSendPlayerShortcut(sendMemory);
  const send97 = modelSendPlayerShortcut(sendMemory, { variant: '97' });
  assertTrue(
    'model.send.standard',
    'standard sender loops 0..99, skips mainId=0, zero-fills 0x94 B and emits macro 0/50/99 from true entry bases without item fields',
    (
      sendStandard.sourcePacketZeroBytes === 0x94
      && isDeepStrictEqual(sendStandard.frames.map((frame) => frame.macro), [0, 50, 99])
      && sendStandard.frames[0].sourceBase === 0xb9d8
      && sendStandard.frames[0].textSource === 0xb9da
      && sendStandard.frames[2].sourceBase === 0xeffc
      && sendStandard.frames[2].textSource === 0xeffe
      && sendStandard.frames[2].mainId === 0x303
      && sendStandard.frames[2].text.toString('latin1').startsWith('SLOT-99')
      && sendStandard.frames.every((frame) => !Object.hasOwn(frame, 'itemId'))
    ),
    {
      sourcePacketZeroBytes: sendStandard.sourcePacketZeroBytes,
      loopRange: sendStandard.loopRange,
      frames: sendStandard.frames.map((frame) => ({
        ...frame,
        text: frame.text.toString('hex'),
      })),
    },
  );
  assertTrue(
    'model.send.variant97',
    '97 sender zero-fills 0x9c B and reads itemId/type/index from entry +0x84/+0x88/+0x89 including macro 99',
    (
      send97.sourcePacketZeroBytes === 0x9c
      && isDeepStrictEqual(send97.frames.map((frame) => frame.macro), [0, 50, 99])
      && send97.frames[2].itemIdSource === 0xf080
      && send97.frames[2].itemTypeSource === 0xf084
      && send97.frames[2].itemIndexSource === 0xf085
      && send97.frames[2].itemId === 0xaabb_ccdd
      && send97.frames[2].itemType === 0xee
      && send97.frames[2].itemIndex === 0xff
    ),
    {
      sourcePacketZeroBytes: send97.sourcePacketZeroBytes,
      loopRange: send97.loopRange,
      frames: send97.frames.map((frame) => ({
        ...frame,
        text: frame.text.toString('hex'),
      })),
    },
  );

  const dbSeed = createPlayerMemory();
  memoryFill(
    dbSeed,
    shortcutFieldOffset(0, 'mainText') + 1,
    127,
    0xcc,
  );
  memoryWriteU32(
    dbSeed,
    shortcutFieldOffset(0, 'itemId'),
    0xcccc_cccc,
  );
  memoryWriteU8(dbSeed, shortcutFieldOffset(0, 'itemType'), 0xcc);
  memoryWriteU8(dbSeed, shortcutFieldOffset(0, 'itemIndex'), 0xcc);
  const sentinelBytes = Uint8Array.from({ length: 128 }, (_, index) => index);
  const dbRows = [
    {
      macroId: '0',
      mainId: '4369',
      textBytes: null,
      itemId: '305419896',
      slotType: '85',
      slotIndex: '102',
    },
    {
      macroId: '1',
      mainId: '65535',
      textBytes: sentinelBytes,
      itemId: null,
      slotType: null,
      slotIndex: null,
    },
    {
      macroId: '2',
      mainId: '65534',
      textBytes: null,
      itemId: '3735928559',
      slotType: '18',
      slotIndex: '52',
    },
    {
      macroId: '99',
      mainId: '65534',
      textBytes: null,
      itemId: '4294967295',
      slotType: '254',
      slotIndex: '253',
    },
  ];
  const dbRead = readPlayerShortcutModel(dbRows, {
    initialMemory: dbSeed,
  });
  const dbEntry0 = readShortcutEntryState(dbRead.memory, 0);
  const dbEntry1 = readShortcutEntryState(dbRead.memory, 1);
  const dbEntry2 = readShortcutEntryState(dbRead.memory, 2);
  const dbEntry99 = readShortcutEntryState(dbRead.memory, 99);
  assertTrue(
    'model.db.readSentinels',
    'DB read applies 0xffff 128 B text and 0xfffe item fields, while ordinary rows clear only mainText[0] and leave stale tail/item/lookup fields',
    (
      dbRead.queryLimit === 100
      && dbRead.inputRowCount === 4
      && dbRead.processedRowCount === 4
      && dbRead.droppedRows === 0
      && isDeepStrictEqual(dbRead.applied.map((row) => row.macro), [0, 1, 2, 99])
      && dbEntry0.mainId === 0x1111
      && dbEntry0.mainText[0] === 0
      && dbEntry0.mainText.subarray(1).every((byte) => byte === 0xcc)
      && dbEntry0.itemId === 0xcccc_cccc
      && dbEntry0.itemType === 0xcc
      && dbEntry0.itemIndex === 0xcc
      && dbEntry1.mainId === 0xffff
      && dbEntry1.mainText.equals(Buffer.from(sentinelBytes))
      && dbEntry2.mainId === 0xfffe
      && dbEntry2.mainText[0] === 0
      && dbEntry2.itemId === 0xdead_beef
      && dbEntry2.itemType === 18
      && dbEntry2.itemIndex === 52
      && dbEntry99.mainId === 0xfffe
      && dbEntry99.itemId === 0xffff_ffff
      && dbEntry99.itemType === 254
      && dbEntry99.itemIndex === 253
      && readItemsWeight(dbRead.memory) === readItemsWeight(dbSeed)
      && memoryReadBytes(dbRead.memory, 0xf08c, 0x64)
        .equals(memoryReadBytes(dbSeed, 0xf08c, 0x64))
    ),
    {
      queryLimit: dbRead.queryLimit,
      processedRowCount: dbRead.processedRowCount,
      applied: dbRead.applied,
      entry0: summarizeEntry(dbRead.memory, 0),
      entry1: summarizeEntry(dbRead.memory, 1),
      entry2: summarizeEntry(dbRead.memory, 2),
      entry99: summarizeEntry(dbRead.memory, 99),
    },
  );

  const dbSave = savePlayerShortcutModel(dbRead.memory, {
    charId: 4242,
    serverId: 7,
  });
  const expectedStringHex = Buffer.from(sentinelBytes).toString('hex');
  assertTrue(
    'model.db.saveOrderAndStatements',
    'DB save deletes first then emits ascending macro rows, skips zero entries, encodes 128 B string as full hex and emits item columns only for 0xfffe',
    (
      dbSave.deleteFirst === true
      && dbSave.transactionProtected === false
      && dbSave.nonZeroCount === 4
      && dbSave.zeroCount === 96
      && !dbSave.zeroMacros.includes(0)
      && !dbSave.zeroMacros.includes(1)
      && !dbSave.zeroMacros.includes(2)
      && !dbSave.zeroMacros.includes(99)
      && dbSave.zeroMacros.includes(3)
      && dbSave.zeroMacros.includes(98)
      && isDeepStrictEqual(dbSave.rows.map((row) => row.macroId), ['0', '1', '2', '99'])
      && dbSave.deleteStatement
        === 'delete from ICharShortcut where CharID=4242 and ServerID=7'
      && dbSave.statements[0] === dbSave.deleteStatement
      && dbSave.statements.length === 5
      && dbSave.rows[0].textBytes === null
      && dbSave.rows[0].itemId === null
      && dbSave.insertStatements[0]
        === 'insert into ICharShortcut set ServerID=7, CharID=4242, CharShortcutID=0, SpellSkillID=4369'
      && dbSave.rows[1].textBytes.length === 128
      && dbSave.insertStatements[1].includes(`String=0x${expectedStringHex}`)
      && dbSave.insertStatements[2]
        === 'insert into ICharShortcut set ServerID=7, CharID=4242, CharShortcutID=2, SpellSkillID=65534, ItemId = 3735928559, SlotType = 18, SlotIdx = 52'
      && dbSave.insertStatements[3].includes('CharShortcutID=99')
      && dbSave.insertStatements[3].includes('ItemId = 4294967295')
      && dbSave.insertStatements[3].includes('SlotType = 254')
      && dbSave.insertStatements[3].includes('SlotIdx = 253')
    ),
    {
      deleteStatement: dbSave.deleteStatement,
      deleteFirst: dbSave.deleteFirst,
      transactionProtected: dbSave.transactionProtected,
      nonZeroCount: dbSave.nonZeroCount,
      zeroCount: dbSave.zeroCount,
      rowMacros: dbSave.rows.map((row) => row.macroId),
      statements: dbSave.statements,
    },
  );

  const dbRoundtrip = readPlayerShortcutModel(dbSave.rows, {
    initialMemory: createPlayerMemory(),
  });
  const round0 = readShortcutEntryState(dbRoundtrip.memory, 0);
  const round1 = readShortcutEntryState(dbRoundtrip.memory, 1);
  const round2 = readShortcutEntryState(dbRoundtrip.memory, 2);
  const round99 = readShortcutEntryState(dbRoundtrip.memory, 99);
  assertTrue(
    'model.db.roundtrip',
    'DB static read→save→read roundtrip preserves active records and proves normal-row stale garbage tail is intentionally not persisted',
    (
      round0.mainId === 0x1111
      && round0.mainText.every((byte) => byte === 0)
      && round0.itemId === 0
      && round1.mainId === 0xffff
      && round1.mainText.equals(Buffer.from(sentinelBytes))
      && round2.mainId === 0xfffe
      && round2.itemId === 0xdead_beef
      && round2.itemType === 18
      && round2.itemIndex === 52
      && round99.mainId === 0xfffe
      && round99.itemId === 0xffff_ffff
      && round99.itemType === 254
      && round99.itemIndex === 253
    ),
    {
      entry0: summarizeEntry(dbRoundtrip.memory, 0),
      entry1: summarizeEntry(dbRoundtrip.memory, 1),
      entry2: summarizeEntry(dbRoundtrip.memory, 2),
      entry99: summarizeEntry(dbRoundtrip.memory, 99),
    },
  );

  const invalidRowsRead = readPlayerShortcutModel([
    { macroId: -2, mainId: '1' },
    { macroId: '100', mainId: '2' },
    {
      macroId: '99',
      mainId: '65534',
      itemId: '305419896',
      slotType: '1',
      slotIndex: '2',
    },
  ]);
  const limitedRows = Array.from({ length: 101 }, (_, index) => ({
    macroId: index < 100 ? String(index) : '42',
    mainId: index === 0 ? '1' : '0',
  }));
  const limitedRead = readPlayerShortcutModel(limitedRows);
  const emptySeed = createPlayerMemory(0x33);
  const emptyRead = readPlayerShortcutModel([], {
    initialMemory: emptySeed,
  });
  assertTrue(
    'model.db.rowLimitsAndRejections',
    'DB row model rejects macro -2/100, accepts 99, drops row 101, and preserves memory for an empty result set',
    (
      isDeepStrictEqual(invalidRowsRead.rejected, [
        { rowIndex: 0, macro: -2, reason: 'macro-out-of-range' },
        { rowIndex: 1, macro: 100, reason: 'macro-out-of-range' },
      ])
      && isDeepStrictEqual(invalidRowsRead.applied.map((row) => row.macro), [99])
      && invalidRowsRead.processedRowCount === 3
      && limitedRead.inputRowCount === 101
      && limitedRead.processedRowCount === 100
      && limitedRead.droppedRows === 1
      && limitedRead.applied.length === 100
      && memoryReadU16(
        limitedRead.memory,
        shortcutFieldOffset(0, 'mainId'),
      ) === 1
      && memoryReadU16(
        limitedRead.memory,
        shortcutFieldOffset(99, 'mainId'),
      ) === 0
      && emptyRead.processedRowCount === 0
      && emptyRead.memory.equals(emptySeed)
    ),
    {
      invalid: {
        rejected: invalidRowsRead.rejected,
        applied: invalidRowsRead.applied,
        processedRowCount: invalidRowsRead.processedRowCount,
      },
      limited: {
        inputRowCount: limitedRead.inputRowCount,
        processedRowCount: limitedRead.processedRowCount,
        droppedRows: limitedRead.droppedRows,
        appliedCount: limitedRead.applied.length,
      },
      emptyPreserved: emptyRead.memory.equals(emptySeed),
    },
  );

  const craftSeed = createPlayerMemory(0xa5);
  const craftBefore = Buffer.from(craftSeed);
  const craftZero = modelCraftSkillRead([], {
    initialMemory: craftSeed,
  });
  const craftZeroRanges = changedRanges(craftBefore, craftZero.memory);
  const craftRows = [
    Array.from({ length: 40 }, (_, index) =>
      index % 2 === 0 ? index / 2 : 1000 + Math.floor(index / 2) * 11,
    ),
  ];
  const craftRead = modelCraftSkillRead(craftRows, {
    initialMemory: craftSeed,
  });
  const craftReadRanges = changedRanges(craftBefore, craftRead.memory);
  assertTrue(
    'model.craftskill.readBoundary',
    'craftskill empty-row and populated reads touch exactly 0xf08c..0xf0f0 (20 u8 levels + 20 u32 exp) without shortcut or weight overlap',
    (
      craftZero.initializedToZero === true
      && craftZero.insertedDefaultRow === true
      && craftZero.levels.length === 20
      && craftZero.exps.length === 20
      && craftZero.levels.every((value) => value === 0)
      && craftZero.exps.every((value) => value === 0)
      && isDeepStrictEqual(rangeTuple(craftZeroRanges), [
        [0x0000_f08c, 0x0000_f0f0],
      ])
      && craftRead.initializedToZero === false
      && isDeepStrictEqual(craftRead.levels, craftRows[0].filter((_, index) => index % 2 === 0))
      && isDeepStrictEqual(craftRead.exps, craftRows[0].filter((_, index) => index % 2 === 1))
      && isDeepStrictEqual(rangeTuple(craftReadRanges), [
        [0x0000_f08c, 0x0000_f0f0],
      ])
      && memoryReadBytes(craftRead.memory, LAYOUT_SPEC.craftSkillLevels.offset, 20)
        .equals(Buffer.from(craftRead.levels))
      && Array.from({ length: 20 }, (_, index) =>
        memoryReadU32(craftRead.memory, LAYOUT_SPEC.craftSkillExp.offset + index * 4),
      ).every((value, index) => value === craftRead.exps[index])
      && memoryReadBytes(craftRead.memory, 0xb9d0, 8)
        .equals(craftBefore.subarray(0, 8))
      && memoryReadBytes(craftRead.memory, 0xb9d8, 0x36b0)
        .equals(craftBefore.subarray(0xb9d8 - 0xb9d0, 0xf088 - 0xb9d0))
    ),
    {
      zeroRow: {
        initializedToZero: craftZero.initializedToZero,
        insertedDefaultRow: craftZero.insertedDefaultRow,
        levels: craftZero.levels,
        exps: craftZero.exps,
        changedRanges: rangeTuple(craftZeroRanges),
      },
      populated: {
        levels: craftRead.levels,
        exps: craftRead.exps,
        changedRanges: rangeTuple(craftReadRanges),
      },
    },
  );

  const craftSaveBefore = Buffer.from(craftRead.memory);
  const craftSave = savePlayerCraftskillModel(craftRead.memory, {
    charId: 31337,
    serverId: 4,
  });
  const expectedAssignments = craftRead.levels.map((level, index) => {
    const skillNumber = String(index + 1).padStart(2, '0');
    return `cs${skillNumber}Level=${level},cs${skillNumber}Exp=${craftRead.exps[index]}`;
  });
  assertTrue(
    'model.craftskill.saveOrder',
    'craftskill save emits cs01..cs20 Level/Exp assignments in order, uses exact boundaries, and does not mutate memory',
    (
      isDeepStrictEqual(craftSave.loopRange, [0, 19])
      && craftSave.levelsOffset === 0xf08c
      && craftSave.expsOffset === 0xf0a0
      && craftSave.statement
        === `update ICharCraftSkill set ${expectedAssignments.join(',')} where CharID=31337 and ServerID=4`
      && craftRead.memory.equals(craftSaveBefore)
    ),
    {
      loopRange: craftSave.loopRange,
      levelsOffset: hex(craftSave.levelsOffset),
      expsOffset: hex(craftSave.expsOffset),
      statementBytes: byteLength(craftSave.statement),
      statementSha256: sha256(craftSave.statement),
      memoryUnchanged: craftRead.memory.equals(craftSaveBefore),
    },
  );

  const weightSeed = createPlayerMemory(0x5a);
  const weightBefore = Buffer.from(weightSeed);
  writeItemsWeight(weightSeed, 12.5);
  const weightRanges = changedRanges(weightBefore, weightSeed);
  const weightAfterWrite = readItemsWeight(weightSeed);
  const weightInc = modelWeightDelta(weightSeed, 0.25, 'inc');
  const weightDec = modelWeightDelta(weightInc.memory, 0.5, 'dec');
  assertTrue(
    'model.weight.float32Boundary',
    'itemsWeight reads/writes exactly b9d0..b9d4 as float32; inc/dec affect only that dword and leave pre-shortcut padding intact',
    (
      weightAfterWrite === 12.5
      && isDeepStrictEqual(rangeTuple(weightRanges), [
        [0x0000_b9d0, 0x0000_b9d4],
      ])
      && weightInc.offset === 0xb9d0
      && weightInc.size === 4
      && weightInc.after === 12.75
      && weightDec.after === 12.25
      && weightInc.before === 12.5
      && !weightInc.memory.equals(weightSeed)
      && readItemsWeight(weightSeed) === 12.5
      && memoryReadBytes(weightInc.memory, 0xb9d4, 4)
        .equals(Buffer.from([0x5a, 0x5a, 0x5a, 0x5a]))
      && memoryReadBytes(weightDec.memory, 0xb9d4, 4)
        .equals(Buffer.from([0x5a, 0x5a, 0x5a, 0x5a]))
      && changedOnlyWithin(weightSeed, weightInc.memory, [
        [0x0000_b9d0, 0x0000_b9d4],
      ])
      && changedRanges(weightSeed, weightInc.memory).length > 0
      && changedOnlyWithin(weightInc.memory, weightDec.memory, [
        [0x0000_b9d0, 0x0000_b9d4],
      ])
      && changedRanges(weightInc.memory, weightDec.memory).length > 0
    ),
    {
      afterWrite: weightAfterWrite,
      writeChangedRanges: rangeTuple(weightRanges),
      afterInc: weightInc.after,
      afterDec: weightDec.after,
      paddingHex: memoryReadBytes(weightDec.memory, 0xb9d4, 4).toString('hex'),
    },
  );

  return {
    guards: {
      macro100RejectedByAllMutators: true,
      u16MaxMacro: u16MaxShortcut.macro,
      u16MaxRejected: u16MaxShortcut.accepted === false,
    },
    doUpPlayerShortcut: {
      macro0: {
        accepted: macro0Update.accepted,
        previousMainId: macro0Update.previousMainId,
        sent: macro0Update.sent,
        saveRequested: macro0Update.saveRequested,
        changedRanges: rangeTuple(macro0Ranges),
        entryAfter: summarizeEntry(macro0Update.memory, 0),
        sendPayload: compactPayload(macro0Update.sendPayload),
      },
      macro99: {
        accepted: macro99Update.accepted,
        previousMainId: macro99Update.previousMainId,
        sent: macro99Update.sent,
        saveRequested: macro99Update.saveRequested,
        changedRanges: rangeTuple(macro99Ranges),
        entryAfter: summarizeEntry(macro99Update.memory, 99),
        macro98After: summarizeEntry(macro99Update.memory, 98),
      },
      macro100: {
        reason: playerShortcut100.reason,
        accepted: playerShortcut100.accepted,
        memoryUnchanged: playerShortcut100.memory.equals(macro100Seed),
      },
    },
    doUpPlayerShortcutItem: {
      successMacro99: {
        accepted: itemSuccess.accepted,
        lookupMatched: itemSuccess.lookupMatched,
        partialWrite: itemSuccess.partialWrite,
        sent: itemSuccess.sent,
        saveRequested: itemSuccess.saveRequested,
        changedRanges: rangeTuple(itemRanges),
        entryAfter: summarizeEntry(itemSuccess.memory, 99),
        itemInstanceAfter: itemSuccess.itemInstanceAfter,
        sendPayload: compactPayload(itemSuccess.sendPayload),
      },
      negativeLookup: {
        lookupIndex: -2,
        accepted: negativeResult.accepted,
        lookupMatched: negativeResult.lookupMatched,
        partialWrite: negativeResult.partialWrite,
        sent: negativeResult.sent,
        saveRequested: negativeResult.saveRequested,
        changedRanges: rangeTuple(negativeRanges),
        entryAfter: summarizeEntry(negativeResult.memory, 99),
      },
      positiveNullInstanceBoundary: {
        throws: Boolean(nullInstanceError),
        error: nullInstanceError,
        productionRequirement:
          'return explicit failure before dereference instead of reproducing undefined behavior',
      },
    },
    deleteShortcut: {
      macro99: {
        accepted: deleteResult.accepted,
        itemFound: deleteResult.itemFound,
        itemMismatch: deleteResult.itemMismatch,
        sent: deleteResult.sent,
        saveRequested: deleteResult.saveRequested,
        changedRanges: rangeTuple(deleteRanges),
        entryBefore: summarizeEntry(deleteBefore, 99),
        entryAfter: summarizeEntry(deleteResult.memory, 99),
        itemInstanceAfter: deleteResult.itemInstanceAfter,
        sendPayload: compactPayload(deleteResult.sendPayload),
      },
      missingItemStillClears: true,
      macro100: {
        reason: deleteShortcut100.reason,
        accepted: deleteShortcut100.accepted,
        memoryUnchanged: deleteShortcut100.memory.equals(macro100Seed),
      },
    },
    sendPlayerShortcut: {
      standard: {
        loopRange: sendStandard.loopRange,
        sourcePacketZeroBytes: sendStandard.sourcePacketZeroBytes,
        frames: sendStandard.frames.map((frame) => ({
          ...frame,
          text: frame.text.toString('hex'),
        })),
      },
      variant97: {
        loopRange: send97.loopRange,
        sourcePacketZeroBytes: send97.sourcePacketZeroBytes,
        frames: send97.frames.map((frame) => ({
          ...frame,
          text: frame.text.toString('hex'),
        })),
      },
    },
    databaseShortcut: {
      read: {
        queryLimit: dbRead.queryLimit,
        inputRowCount: dbRead.inputRowCount,
        processedRowCount: dbRead.processedRowCount,
        droppedRows: dbRead.droppedRows,
        applied: dbRead.applied,
        rejected: dbRead.rejected,
        entries: Object.fromEntries(
          [0, 1, 2, 99].map((macro) => [
            macro,
            summarizeEntry(dbRead.memory, macro),
          ]),
        ),
      },
      save: {
        charId: dbSave.charId,
        serverId: dbSave.serverId,
        deleteStatement: dbSave.deleteStatement,
        deleteFirst: dbSave.deleteFirst,
        transactionProtected: dbSave.transactionProtected,
        loopRange: dbSave.loopRange,
        nonZeroCount: dbSave.nonZeroCount,
        zeroCount: dbSave.zeroCount,
        rows: dbSave.rows.map((row) => compactPayload(row)),
        statements: dbSave.statements,
      },
      roundtrip: {
        entries: Object.fromEntries(
          [0, 1, 2, 99].map((macro) => [
            macro,
            summarizeEntry(dbRoundtrip.memory, macro),
          ]),
        ),
      },
      limits: {
        invalidRejected: invalidRowsRead.rejected,
        invalidApplied: invalidRowsRead.applied,
        limitedDroppedRows: limitedRead.droppedRows,
        limitedAppliedCount: limitedRead.applied.length,
        emptyPreserved: emptyRead.memory.equals(emptySeed),
      },
    },
    craftSkill: {
      emptyReadChangedRanges: rangeTuple(craftZeroRanges),
      populatedReadChangedRanges: rangeTuple(craftReadRanges),
      levels: craftRead.levels,
      exps: craftRead.exps,
      saveLoopRange: craftSave.loopRange,
      levelsOffset: hex(craftSave.levelsOffset),
      expsOffset: hex(craftSave.expsOffset),
      statementSha256: sha256(craftSave.statement),
      memoryUnchangedBySave: craftRead.memory.equals(craftSaveBefore),
    },
    itemsWeight: {
      offset: hex(LAYOUT_SPEC.itemsWeight.offset),
      size: 4,
      writeChangedRanges: rangeTuple(weightRanges),
      afterWrite: weightAfterWrite,
      afterInc: weightInc.after,
      afterDec: weightDec.after,
      adjacentPaddingHex: memoryReadBytes(weightDec.memory, 0xb9d4, 4)
        .toString('hex'),
    },
  };
}

function jsonClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function inspectDeliverable(filePath, logicalPath, label) {
  let stat;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new Error(`${label} is missing: ${filePath}`);
    }
    throw error;
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`${label} is not a regular file: ${filePath}`);
  }
  const buffer = fs.readFileSync(filePath);
  const text = buffer.toString('utf8');
  return {
    logicalPath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function buildSchemaDocument() {
  const artifactIndex = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
    ]),
  );
  return {
    schema: DOCUMENT_SCHEMAS.schema,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    generatedAt: FIXED_TIMESTAMP,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    title: 'E158 快捷栏独立结构边界与跨槽别名纠偏静态闭环',
    description:
      'Static ELF/SQL/layout contract, deterministic shortcut/DB/craftskill models, evidence ledger, residuals, and self-excluding readback manifest for E158.',
    requiredTopLevelFiles: [...OUTPUT_NAMES],
    profiles: {
      'schema.json': [
        'schema',
        'schemaVersion',
        'evidenceId',
        'round',
        'generatedAt',
        'date',
        'issue',
        'routeKey',
        'title',
        'description',
        'requiredTopLevelFiles',
        'profiles',
        'constraints',
        'artifactIndex',
      ],
      'contract.json': [
        'schema',
        'schemaVersion',
        'evidenceId',
        'round',
        'generatedAt',
        'date',
        'issue',
        'routeKey',
        'routeIds',
        'status',
        'routeStatus',
        'title',
        'staticOnly',
        'runtimeClaim',
        'scope',
        'frozenInputs',
        'binaryContract',
        'layoutContract',
        'modelContract',
        'findings',
        'corrections',
        'implementationRequirements',
        'residuals',
        'routeStatusProposal',
        'failureFallbackRules',
        'readonlyBoundary',
      ],
      'evidence.json': [
        'schema',
        'schemaVersion',
        'evidenceId',
        'round',
        'generatedAt',
        'date',
        'issue',
        'routeKey',
        'routeIds',
        'status',
        'routeStatus',
        'title',
        'staticOnly',
        'runtimeClaim',
        'scope',
        'inputs',
        'report',
        'binaryEvidence',
        'layoutAudit',
        'modelEvidence',
        'findings',
        'corrections',
        'implementationRequirements',
        'residuals',
        'routeStatusProposal',
        'readonlyBoundary',
        'assertions',
        'verification',
      ],
      'residuals.json': [
        'schema',
        'schemaVersion',
        'evidenceId',
        'round',
        'generatedAt',
        'date',
        'status',
        'staticOnly',
        'runtimeClaim',
        'residuals',
        'counts',
        'routeStatusProposal',
        'failureFallbackRules',
        'readonlyBoundary',
      ],
      'manifest.json': [
        'schema',
        'schemaVersion',
        'artifact',
        'evidenceId',
        'round',
        'generatedAt',
        'date',
        'issue',
        'routeKey',
        'status',
        'routeStatus',
        'title',
        'staticOnly',
        'runtimeClaim',
        'script',
        'test',
        'report',
        'inputs',
        'outputs',
        'expectedFiles',
        'contentFiles',
        'selfExcluded',
        'readbackContract',
        'readonlyBoundary',
        'evidenceSummary',
        'assertionSummary',
        'residualSummary',
        'routeStatusProposal',
      ],
    },
    constraints: {
      uniqueAssertionIds: true,
      deterministicJson: true,
      fixedTimestamp: true,
      byteExactReadback: true,
      manifestExcludesSelf: true,
      manifestIncludesOnlyContentFiles: true,
      unexpectedTopLevelEntriesForbidden: true,
      directoriesAndNonRegularEntriesForbidden: true,
      symlinkOutputRootAndLeavesForbidden: true,
      runtimeClaimMustRemainFalse: true,
      staticOnlyMustRemainTrue: true,
      inputAndOutputTamperingFailClosed: true,
    },
    artifactIndex,
  };
}

function buildContractDocument(evidence) {
  const layout = auditShortcutLayout();
  const inputZoned = evidence.inputs.zoned;
  return {
    schema: DOCUMENT_SCHEMAS.contract,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: evidence.evidenceId,
    round: evidence.round,
    generatedAt: evidence.generatedAt,
    date: evidence.date,
    issue: evidence.issue,
    routeKey: evidence.routeKey,
    routeIds: evidence.routeIds,
    status: evidence.status,
    routeStatus: evidence.routeStatus,
    title: evidence.title,
    staticOnly: true,
    runtimeClaim: false,
    scope: jsonClone(evidence.scope),
    frozenInputs: {
      zoned: jsonClone(inputZoned),
      dependencies: jsonClone(evidence.inputs.dependencies),
    },
    binaryContract: {
      binary: 'zoned',
      logicalPath: inputZoned.logicalPath,
      sha256: inputZoned.sha256,
      bytes: inputZoned.bytes,
      textSection: jsonClone(evidence.binaryEvidence.textSection),
      spans: jsonClone(evidence.binaryEvidence.spans),
      rawAnchors: jsonClone(evidence.binaryEvidence.rawAnchors),
      sqlAnchors: jsonClone(evidence.binaryEvidence.sqlAnchors),
      branches: jsonClone(evidence.binaryEvidence.branches),
      calls: jsonClone(evidence.binaryEvidence.calls),
    },
    layoutContract: {
      playerBase: hex(LAYOUT_SPEC.playerBase),
      windowStart: hex(LAYOUT_SPEC.windowStart),
      windowEndExclusive: hex(LAYOUT_SPEC.windowEndExclusive),
      entries: jsonClone(layout.entries.map((entry) => ({
        macro: entry.macro,
        base: entry.base,
        endExclusive: entry.endExclusive,
        e118Base: entry.e118Base,
        fields: entry.fields,
      }))),
      leafRegionCount: layout.leafRegionCount,
      totalLeafBytes: layout.totalLeafBytes,
      overlapCount: layout.overlapCount,
      gapCount: layout.gapCount,
      outOfBoundsCount: layout.outOfBoundsCount,
      crossSlotOverlapCount: layout.crossSlotOverlapCount,
      craftOverlapCount: layout.craftOverlapCount,
      boundaryFacts: jsonClone(layout.boundaryFacts),
      e118Cases: jsonClone(layout.e118Cases),
    },
    modelContract: {
      guard: 'macro is u16 and accepted only when macro <= 99',
      mutationOrder: {
        DoUpPlayerShortcut:
          'write mainId and strncpy 128 B text at entry+0x02; send and request save',
        DoUpPlayerShortcutItem:
          'prewrite mainId/type/index and zero 128 B text; negative lookup partial-returns without send/save; positive lookup writes itemId at +0x84 and held binding=macro+1, then send/save; null positive instance has no original guard',
        DoUpDeletePlayerShortcut:
          'clear mainId/text/itemId/type/index; if lookup exists clear held binding even when id mismatches; send null-text change and request save',
      },
      database: {
        readLimit: 100,
        macroRange: [0, 99],
        sentinels: {
          '0xffff':
            'copy 128 B String exactly; other mainId values write only mainText[0]=0',
          '0xfffe':
            'u32 ItemId, u8 SlotType, u8 SlotIdx from ItemId/slotType/slotIdx columns',
        },
        save:
          'delete all rows for (CharID,ServerID), then insert ascending macro 0..99 skipping mainId=0; no BEGIN/COMMIT inside function span',
      },
      senders: {
        loopRange: [0, 99],
        skipMainIdZero: true,
        standardSourcePacketZeroBytes: 0x94,
        variant97SourcePacketZeroBytes: 0x9c,
        variant97Adds: ['itemId entry+0x84', 'itemType entry+0x88', 'itemIndex entry+0x89'],
      },
      neighborRegions: {
        itemsWeight: 'float32 at 0xb9d0..0xb9d4',
        preShortcutPadding: '0xb9d4..0xb9d8',
        shortcutTailPadding: '0xf088..0xf08c',
        craftSkillLevels: 'u8[20] at 0xf08c..0xf0a0',
        craftSkillExp: 'u32[20] at 0xf0a0..0xf0f0',
      },
    },
    findings: jsonClone(evidence.findings),
    corrections: jsonClone(evidence.corrections),
    implementationRequirements: jsonClone(
      evidence.implementationRequirements,
    ),
    residuals: jsonClone(evidence.residuals),
    routeStatusProposal: jsonClone(evidence.routeStatusProposal),
    failureFallbackRules: jsonClone(FAILURE_FALLBACK_RULES),
    readonlyBoundary: jsonClone(evidence.readonlyBoundary),
  };
}

function buildEvidenceDocument(evidence) {
  return jsonClone(evidence);
}

function buildResidualsDocument(evidence) {
  return {
    schema: DOCUMENT_SCHEMAS.residuals,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: evidence.evidenceId,
    round: evidence.round,
    generatedAt: evidence.generatedAt,
    date: evidence.date,
    status: 'blocked-runtime-residuals-open',
    staticOnly: true,
    runtimeClaim: false,
    residuals: jsonClone(E158_RESIDUALS),
    counts: {
      total: E158_RESIDUALS.length,
      blocked: E158_RESIDUALS.filter((entry) => entry.status === 'blocked').length,
      closed: 0,
      staticOnlyTrue: E158_RESIDUALS.filter(
        (entry) => entry.staticOnly === true && entry.runtimeClaim === false,
      ).length,
    },
    routeStatusProposal: jsonClone(ROUTE_STATUS_PROPOSAL),
    failureFallbackRules: jsonClone(FAILURE_FALLBACK_RULES),
    readonlyBoundary: jsonClone(READONLY_BOUNDARY),
  };
}

function fileIdentityFromText(text, relativePath = null) {
  const identity = identityForText(text);
  return relativePath === null
    ? identity
    : { path: relativePath, ...identity };
}

function buildManifestDocument(
  evidence,
  {
    contentFiles,
    scriptIdentity,
    testIdentity,
    reportIdentity,
  },
) {
  const outputs = Object.fromEntries(
    [...contentFiles.entries()].map(([name, text]) => [
      name,
      manifestEntryFor(`${OUTPUT_DIRECTORY_RELATIVE}/${name}`, text),
    ]),
  );
  const spans = evidence.binaryEvidence.spans.length;
  const rawAnchors = evidence.binaryEvidence.rawAnchors.length;
  const sqlAnchors = evidence.binaryEvidence.sqlAnchors.length;
  const branches = evidence.binaryEvidence.branches.length;
  const calls = evidence.binaryEvidence.calls.length;
  const residualBlocked = E158_RESIDUALS.filter(
    (entry) => entry.status === 'blocked',
  ).length;
  return {
    schema: DOCUMENT_SCHEMAS.manifest,
    schemaVersion: SCHEMA_VERSION,
    artifact: 'E158-five-file-readback-manifest-v1',
    evidenceId: evidence.evidenceId,
    round: evidence.round,
    generatedAt: evidence.generatedAt,
    date: evidence.date,
    issue: evidence.issue,
    routeKey: evidence.routeKey,
    status: evidence.status,
    routeStatus: evidence.routeStatus,
    title: evidence.title,
    staticOnly: true,
    runtimeClaim: false,
    script: jsonClone(scriptIdentity),
    test: jsonClone(testIdentity),
    report: jsonClone(reportIdentity),
    inputs: {
      count: 1 + evidence.inputs.dependencies.length,
      zoned: jsonClone(evidence.inputs.zoned),
      dependencies: jsonClone(evidence.inputs.dependencies),
    },
    outputs,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...contentFiles.keys()],
    selfExcluded: true,
    readbackContract: {
      deterministic: true,
      fixedTimestamp: FIXED_TIMESTAMP,
      jsonIndent: 2,
      trailingLf: true,
      exactSet: [...OUTPUT_NAMES],
      manifestIncludesSelfHash: false,
      manifestIncludesOnlyContentFiles: true,
      sameRunDoubleWrite: true,
      readbackPasses: 2,
      liveByteReadback: true,
      rejectsMissingEntries: true,
      rejectsExtraEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
    },
    readonlyBoundary: jsonClone(READONLY_BOUNDARY),
    evidenceSummary: {
      inputs: 1 + evidence.inputs.dependencies.length,
      serverSpans: spans,
      rawAnchors,
      sqlAnchors,
      branches,
      calls,
      layoutEntries: 100,
      leafRegions: evidence.layoutAudit.leafRegionCount,
      assertionsPassed: evidence.verification.passedAssertions,
      assertionsFailed: evidence.verification.failedAssertions,
      assertionsTotal: evidence.verification.assertionsCount,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      residualsBlocked: residualBlocked,
      residualsTotal: E158_RESIDUALS.length,
      staticOnly: true,
      runtimeClaim: false,
    },
    assertionSummary: jsonClone(evidence.verification),
    residualSummary: {
      total: E158_RESIDUALS.length,
      blocked: residualBlocked,
      closed: 0,
      ids: E158_RESIDUALS.map((entry) => entry.id),
    },
    routeStatusProposal: jsonClone(ROUTE_STATUS_PROPOSAL),
  };
}

export function createE158Bundle(
  evidence,
  {
    testPath = defaultTestPath,
    reportIdentity = evidence.report,
  } = {},
) {
  if (!reportIdentity) {
    throw new Error('E158 report identity is required');
  }
  const scriptIdentity = inspectDeliverable(
    scriptPath,
    SCRIPT_RELATIVE_PATH,
    'script',
  );
  const testIdentity = inspectDeliverable(
    testPath,
    TEST_RELATIVE_PATH,
    'test',
  );
  const contentDocs = new Map([
    ['schema.json', buildSchemaDocument()],
    ['contract.json', buildContractDocument(evidence)],
    ['evidence.json', buildEvidenceDocument(evidence)],
    ['residuals.json', buildResidualsDocument(evidence)],
  ]);
  const contentFiles = new Map(
    [...contentDocs.entries()].map(([name, document]) => [
      name,
      stableJson(document),
    ]),
  );
  const manifestDocument = buildManifestDocument(evidence, {
    contentFiles,
    scriptIdentity,
    testIdentity,
    reportIdentity,
  });
  const files = new Map([
    ...contentFiles.entries(),
    ['manifest.json', stableJson(manifestDocument)],
  ]);
  return {
    files,
    contentFiles,
    manifestDocument,
    scriptIdentity,
    testIdentity,
  };
}

function assertExactOutputShape(shape, { label = 'output' } = {}) {
  if (!shape.exists) {
    throw new Error(`${label} directory is missing`);
  }
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.expectedNonRegularEntries.length > 0) {
    throw new Error(
      `non-regular ${label} entries: ${shape.expectedNonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected ${label} entries: ${shape.unexpectedEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.missingExpectedEntries.length > 0) {
    throw new Error(
      `missing ${label} entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  const expected = [...OUTPUT_NAMES].sort((left, right) =>
    left.localeCompare(right),
  );
  if (!isDeepStrictEqual(shape.entries, expected)) {
    throw new Error(
      `output entry set mismatch: observed=${shape.entries.join(', ')} expected=${expected.join(', ')}`,
    );
  }
}

function assertWritableOutputShape(shape) {
  if (!shape.exists) return;
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.expectedNonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${shape.expectedNonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected output entries: ${shape.unexpectedEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
}

function writeBundleToDirectory(outputDirectory, bundle) {
  const before = inspectOutputDirectory(outputDirectory);
  assertWritableOutputShape(before);
  if (!before.exists) {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }
  for (const name of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, name),
      bundle.files.get(name),
      'utf8',
    );
  }
  const after = inspectOutputDirectory(outputDirectory);
  assertExactOutputShape(after);
  return after;
}

function readbackBundle(outputDirectory, bundle) {
  const shape = inspectOutputDirectory(outputDirectory);
  assertExactOutputShape(shape);
  const actualBuffers = new Map();
  const filePins = {};
  for (const name of OUTPUT_NAMES) {
    const actual = fs.readFileSync(path.join(outputDirectory, name));
    const expected = Buffer.from(bundle.files.get(name), 'utf8');
    if (!actual.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(actual)}/${actual.length}B `
          + `expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    actualBuffers.set(name, actual);
    filePins[name] = {
      path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
      bytes: actual.length,
      lines: lineCount(actual.toString('utf8')),
      sha256: sha256(actual),
    };
  }
  const manifestBuffer = actualBuffers.get('manifest.json');
  const manifest = JSON.parse(manifestBuffer.toString('utf8'));
  const expectedContentFiles = OUTPUT_NAMES.filter(
    (name) => name !== 'manifest.json',
  );
  if (
    manifest.selfExcluded !== true
    || Object.hasOwn(manifest, 'selfSha256')
    || Object.hasOwn(manifest, 'manifestHash')
    || !isDeepStrictEqual(
      Object.keys(manifest.outputs).sort(),
      [...expectedContentFiles].sort(),
    )
  ) {
    throw new Error('manifest self-exclusion invariant mismatch');
  }
  for (const name of expectedContentFiles) {
    const pin = filePins[name];
    const output = manifest.outputs[name];
    if (
      output.path !== pin.path
      || output.bytes !== pin.bytes
      || output.lines !== pin.lines
      || output.sha256 !== pin.sha256
    ) {
      throw new Error(`manifest output pin mismatch: ${name}`);
    }
  }
  const manifestHash = sha256(manifestBuffer);
  for (const name of expectedContentFiles) {
    if (actualBuffers.get(name).toString('utf8').includes(manifestHash)) {
      throw new Error(`manifest hash leaked into ${name}`);
    }
  }
  return {
    shape,
    actualBuffers,
    filePins,
    manifest,
  };
}

function publicResult(mode, readback, evidence, outputDirectory, extra = {}) {
  return {
    mode,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeStatus: ROUND.status,
    status: mode === 'write'
      ? 'written-double-write-readback-verified'
      : 'verified',
    evidenceStatus: evidence.status,
    staticOnly: true,
    runtimeClaim: false,
    exactFileCount: OUTPUT_NAMES.length,
    exactFiles: [...OUTPUT_NAMES],
    outputDirectory,
    filePins: readback.filePins,
    manifest: readback.manifest,
    verification: {
      assertions: evidence.verification.assertionsCount,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      areas: evidence.verification.areas,
    },
    report: evidence.report,
    residuals: evidence.residuals.map((entry) => ({
      id: entry.id,
      status: entry.status,
      route: entry.route,
    })),
    routeStatusProposal: evidence.routeStatusProposal,
    ...extra,
  };
}

export function verifyE158OutputArtifacts({
  outputDirectory = outputDirectoryForRun(),
  zonedPath = defaultZonedPath(),
  repositoryRoot = repoRoot,
  reportPath = path.join(repositoryRoot, ...REPORT_RELATIVE_PATH.split('/')),
  testPath = defaultTestPath,
  dependencyOverrides = {},
} = {}) {
  const initialShape = inspectOutputDirectory(outputDirectory);
  assertExactOutputShape(initialShape);

  const firstEvidence = verifyE158Evidence({
    zonedPath,
    repositoryRoot,
    reportPath,
    dependencyOverrides,
  });
  const firstBundle = createE158Bundle(firstEvidence, { testPath });
  const firstReadback = readbackBundle(outputDirectory, firstBundle);

  const secondEvidence = verifyE158Evidence({
    zonedPath,
    repositoryRoot,
    reportPath,
    dependencyOverrides,
  });
  const secondBundle = createE158Bundle(secondEvidence, { testPath });
  for (const name of OUTPUT_NAMES) {
    if (
      !Buffer.from(firstBundle.files.get(name), 'utf8')
        .equals(Buffer.from(secondBundle.files.get(name), 'utf8'))
    ) {
      throw new Error(`deterministic rebuild drift: ${name}`);
    }
  }
  const secondReadback = readbackBundle(outputDirectory, secondBundle);
  if (!isDeepStrictEqual(firstReadback.filePins, secondReadback.filePins)) {
    throw new Error('readback pin stability check failed');
  }
  return publicResult(
    'verify',
    secondReadback,
    secondEvidence,
    outputDirectory,
    {
      readbackPasses: 2,
      readbackStable: true,
    },
  );
}

export function writeE158Artifacts({
  outputDirectory = outputDirectoryForRun(),
  zonedPath = defaultZonedPath(),
  repositoryRoot = repoRoot,
  reportPath = path.join(repositoryRoot, ...REPORT_RELATIVE_PATH.split('/')),
  testPath = defaultTestPath,
  dependencyOverrides = {},
} = {}) {
  const before = inspectOutputDirectory(outputDirectory);
  assertWritableOutputShape(before);

  const firstEvidence = verifyE158Evidence({
    zonedPath,
    repositoryRoot,
    reportPath,
    dependencyOverrides,
  });
  const firstBundle = createE158Bundle(firstEvidence, { testPath });
  writeBundleToDirectory(outputDirectory, firstBundle);
  const firstReadback = readbackBundle(outputDirectory, firstBundle);

  const secondEvidence = verifyE158Evidence({
    zonedPath,
    repositoryRoot,
    reportPath,
    dependencyOverrides,
  });
  const secondBundle = createE158Bundle(secondEvidence, { testPath });
  for (const name of OUTPUT_NAMES) {
    if (
      !Buffer.from(firstBundle.files.get(name), 'utf8')
        .equals(Buffer.from(secondBundle.files.get(name), 'utf8'))
    ) {
      throw new Error(`double-write bundle drift: ${name}`);
    }
  }
  writeBundleToDirectory(outputDirectory, secondBundle);
  const secondReadback = readbackBundle(outputDirectory, secondBundle);
  const doubleWriteStable = isDeepStrictEqual(
    firstReadback.filePins,
    secondReadback.filePins,
  );
  if (!doubleWriteStable) {
    throw new Error('double-write stable pin check failed');
  }
  return publicResult(
    'write',
    secondReadback,
    secondEvidence,
    outputDirectory,
    {
      doubleWriteStable,
      readbackPasses: 2,
    },
  );
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set(['--help', '--verify', '--write']);
  const seen = new Set();
  for (const argument of argv) {
    if (!allowed.has(argument)) {
      throw new Error(`unknown or positional argument: ${argument}`);
    }
    if (seen.has(argument)) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
  }
  if (seen.has('--help') && seen.size !== 1) {
    throw new Error('--help cannot be combined with other arguments');
  }
  if (seen.has('--verify') && seen.has('--write')) {
    throw new Error('--verify cannot be combined with --write');
  }
  if (seen.has('--help')) {
    return {
      mode: 'help',
      noArg: false,
      verify: false,
      write: false,
      help: true,
    };
  }
  if (seen.has('--write')) {
    return {
      mode: 'write',
      noArg: false,
      verify: false,
      write: true,
      help: false,
    };
  }
  return {
    mode: 'verify',
    noArg: seen.size === 0,
    verify: true,
    write: false,
    help: false,
  };
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE_PATH} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, ELF/layout/model assertions, and exact five-file output',
    '  --write        double-write the exact five-file E158 set, then byte-read back both passes',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    '',
    'Environment overrides: GAYAX_E158_OUTPUT_DIR, GAYAX_E158_SERVER_ROOT, GAYAX_E158_ZONED_PATH.',
    '',
  ].join('\n');
}

export async function runCli(
  argv = [],
  {
    outputDirectory = outputDirectoryForRun(),
    zonedPath = defaultZonedPath(),
    repositoryRoot = repoRoot,
    reportPath = path.join(repositoryRoot, ...REPORT_RELATIVE_PATH.split('/')),
    testPath = defaultTestPath,
    dependencyOverrides = {},
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const result = options.write
      ? writeE158Artifacts({
          outputDirectory,
          zonedPath,
          repositoryRoot,
          reportPath,
          testPath,
          dependencyOverrides,
        })
      : verifyE158OutputArtifacts({
          outputDirectory,
          zonedPath,
          repositoryRoot,
          reportPath,
          testPath,
          dependencyOverrides,
        });
    const output = {
      ...result,
      mode: options.mode,
      exitCode: 0,
      noArg: options.noArg,
    };
    stdout(stableJson(output));
    return output;
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(scriptPath);
    const resolvedEntryPath = fs.realpathSync.native(
      path.resolve(entryPath),
    );
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const result = await runCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
