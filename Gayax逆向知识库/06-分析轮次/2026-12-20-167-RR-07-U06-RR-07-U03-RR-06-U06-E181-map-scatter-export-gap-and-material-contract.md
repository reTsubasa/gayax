# RR-07-U06/RR-07-U03/RR-06-U06-E181：Map scatter 导出缺口与 NIF 材质契约

- 证据编号：`E181`；父证据：`E179`、`E148`、`E145`、`E135`；轮次：`167`；Issue：`#177`；路线：`RR-07-U06 / RR-07-U03 / RR-06-U06`
- 日期：`2026-12-20`；状态：`static-export-gap-closed-runtime-material-residuals-open`
- 覆盖范围：新增 E181 只读 verifier、专项测试、`gayax-web/output/reverse-e181-map-scatter-export-gap/` 的 5 份内容 JSON + 自排除 `manifest.json`，以及本报告；未修改产品代码、共享台账、版本、Obsidian 主索引、上游产物或 Git/GitHub。
- 验证结果：`100/100` 项不变量通过（`failed=0`、`uniqueIds=100`）；`checked=6 / matched=6`；双次 `--write` stdout 与 6 文件逐字节一致，`--verify` 与无参回读逐字节一致；专项测试 `12/12` 通过。
- 只读边界：verifier 仅读取固定本地字节并执行确定性解析；不联网、不连接数据库、不启停服务、不运行客户端/服务端/编译器/二进制、不调用 GUI/GPU，不修改输入或共享状态。`runtimeOpenCount=7`、`runtimeClosedCount=0`。

> [!summary]
> E181 把 E179 的 **8 条现代空槽 + 64 条 active-interior = 72 行**导出缺口追到根因：`MODERN_ZONE_COMPOSITIONS` 只包含 `199/299/399/410/499/599`，完全不含 `120/121/221/321`，因此这 64 行从未进入 `trackReferencedModel`；9 个导出模型 / 50 行存在，6 个模型 / 14 行缺失，缺口不是 NIF 解码失败。全部 360 个目标 shape 的可见性、材质与控制器已冻结：339 个静态 `m_bAppCulled`、21 个 visible；26 个去重 DDS 引用精确分解为 12 个已导出 PNG + 11 个缺失模型槽 + 3 个可见 `ge_arock` dark 槽，并纠正 E179 把这三个 dark 槽写成 culled dummy 的表述（不是 culled / `not culled dummy-shape references`）。6 个缺失模型在内存中均可构建：709 顶点、947 三角形。全部 7 条运行态残余保持 open，未宣称运行态 1:1。

## 1. 输入身份与只读边界

- `INPUT_PINS` 固定 `52` 份输入：客户端 PE32 1、原始 TOB 5、原始 GRS 3、工作区 JSON/text 3、上游证据 7、源码/反编译 12、Web 资产导出 21；全部字节数与 SHA-256 匹配且 id/path 唯一。
- `RF-W069`（Issue `#191`）历史 pin supersession：`RF-W068` 已更新当前 `environment-mesh.js`、`import-gayax-environment.js` 等源码；本轮不把这些历史结论改写成 W068 结论，也不放宽 fail-closed。旧源码观察改由 `gayax-web/fixtures/e181-e182-source-observation-v1/` 的 `22787ee` 冻结快照复验，`snapshotScope=historical-frozen-for-E181-E182`、`supersededBy=RF-W068`、`currentSourceDriftDoesNotInvalidateHistory=true`。E181 的 exporter 行为也仅从冻结旧模块执行，6 个缺失模型的内存构建仍是旧口径的 `709/947`。
- 客户端 `Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin`：`4,337,664` B，SHA-256 `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a`；PE32 `machine=0x0000014c`、5 sections、`optionalMagic=0x0000010b`、`imageBase=0x00400000`、`entryPointVa=0x00595bd0`。
- 二进制固定锚点：`9` 个函数 span、`15` 个 raw anchor、`9` 个 direct-call anchor、`2` 个 table immediate 检查、`7` 份反编译文本锚点、`14` 个当前 Web 源码锚点、`7` 个 exporter 缺字段确认；全部逐字节命中。
- `READONLY_BOUNDARY`：`verifierStaticOnly=true`、`runtimeClaim=false`、`originalArchivesReadOnly=true`；网络、服务、数据库、GUI、客户端/服务端/编译器/二进制执行、产品/共享台账/Git/GitHub 写入均为 `false`。

## 2. 72 行矩阵、根因与 E135 所有权

### 2.1 导出缺口根因

`8` 条现代空槽 + `64` 条 active-interior = `72` 行。`MODERN_ZONE_COMPOSITIONS` 实测值为 `199:[100..104]`、`299:[200..204]`、`399:[300..304]`、`410:[410]`、`499:[400..409]`、`599:[500..503]`，`120/121/221/321` 全部缺席。

根因链固定为：64 条 type4 存在 active-interior → `MODERN_ZONE_COMPOSITIONS` 不含这四区 → `buildScatterLayout` 只遍历该对象，行永远不调用 `trackReferencedModel` → `importEnvironment` 仅导出 `layout.models + vegetationLayout.models` → 6 个缺失 NIF 在内存中全部可解码构建，排除解码/shape culling 失败。

14 行缺口对应 `6` 个模型：`21 ge_bearskin02.NIF`（4 行）、`69 el_dg_obj01.NIF`（2 行）、`70 el_dg_obj02.NIF`（1 行）、`72 el_dg_obj04.NIF`（1 行）、`73 el_dg_obj05.NIF`（1 行）、`74 el_dg_obj06.NIF`（5 行）。`9` 个模型 / `50` 行存在，`6` 个模型 / `14` 行缺失。

- 缺口口径同时记录：9 个模型存在、6 个模型缺失；50 行存在、14 行缺失。

### 2.2 E135 所有权与四区 census

| source zone | host zone | 原始 resolver | 当前 Web resolver | 行数 | id 分布 | flags 分布 |
|---:|---:|---:|---:|---:|---|---|
| `120` | `199` | `100` | `120` | `17` | `20:1, 21:4, 22:10, 23:2` | `0:17` |
| `121` | `199` | `101` | `121` | `24` | `17:14, 18:10` | `0:1, 32770:13, 32771:10` |
| `221` | `299` | `203` | `221` | `13` | `24:5, 25:2, 26:4, 33:2` | `0:12, 32769:1` |
| `321` | `399` | `303` | `321` | `10` | `69:2, 70:1, 72:1, 73:1, 74:5` | `0:8, 2:2` |

- 四区均为 E135 `active-interior` / `active-playable-interior` / `independentPlayable=true`，原始与当前 split resolver 分歧保持 `active-only-selects-active-candidate`。`z100` 保持 `legacy-split`、host `199`、`independentPlayable=false`。
- 64 条 active-interior 行全部 `modernLocal=null`、`modernScatterMember=false`，不折入现代 scatter、不生成 landing point；现代 scatter 总计 raw `6,136`、mapped `6,126`、unresolved `8`、OOB `2`，type4 为 raw `1,083 = mapped 1,075 + unresolved 8 + OOB 0`。
- `z321` record `0` / id `69` 为唯一 source-bounds outlier：X `-5066319872`、Y `4480509952`、elevation `-2032.0999755859375`、transformA `0`、transformB `0.32499998807907104`、boundExtent `1145.676513671875`；原样保留，未裁剪/搬移。

## 3. NIF shape、材质、控制器与纹理账本

### 3.1 360 shapes 聚合

- `360` shapes 中 `339` 个静态 `NiAVObject` `m_bAppCulled`、`21` 个 visible；collision-branch-name skip 为 `0`。flags 分布：`132:16`、`133:339`、`148:4`、`180:1`；raw propagate 全为 `2`（360/360），effective propagate 为 `2:346`、`4:14`。
- 纹理分组：`base+dark:8`、`base-only:13`、`culled-or-untextured:339`；既有导出 shape 之外没有额外 untextured skip。
- z-buffer：flags `1:1`（仅 `es_firecol` particle，test=true/write=false）、`3:359`；vertex color：`vertexMode=2` 8 个、`0` 352 个，`lightingMode=1` 360 个；applyMode：`0:4`、`2:17`、`null:339`；无目标 shape 带 `NiStencilProperty`。
- 几何总数：source `360 shapes / 4,251 vertices / 3,466 triangles`；visible `21 / 2,619 / 2,629`；culled `339 / 1,632 / 837`。

### 3.2 Alpha、材质与控制器

- `ge_bearskin` / `ge_bearskin02` 的 2 个 bear shape 使用 alpha flags `13036`、threshold `128`、test=true、blend=false、sourceBlend `6`、destinationBlend `7`、testFunction `4`、noSorter=true。
- `es_firecol` particle shape 使用 alpha flags `4109`、threshold `128`、test=false、blend=true、sourceBlend `6`、destinationBlend `0`、testFunction `4`、noSorter=false；material alpha 约 `0.4`、emissive `[1,1,1]`，z-buffer flags `1`。
- 控制器总 `6` 处，但当前 exporter 序列化为 `0`：
  - 4 个 parsed `NiUVController`：`el_dg_obj01` shape block 6 / ref 7 → data 8；`el_dg_obj04/05/06` 各 shape block 4 / ref 5 → data 6。四组 `NiUVData` 均为 keyGroup 4、1 个非空组、2 个 quadratic key，值 `[[0,0,0,1.0000001192092896],[6.6666669845581055,1,1.0000001192092896,0]]`。
  - 1 个 raw-only `NiParticleSystemController`：`es_firecol` `SuperSpray` block 16 / ref 17。
  - 1 个 raw-only ancestor `NiKeyframeController`：`el_dg_obj01` ancestor `Loft02` block 3 / ref 4。
- 当前 exporter 仅保留 alpha 子集 `flags/threshold/thresholdNormalized/test/blend/sourceBlend/destinationBlend`，丢弃 `testFunction/noSorter`，且 hardcode `doubleSided=true`；同时不序列化 dark slot、`applyMode`、`zBuffer`、`vertexColor`、controller，不证明运行态材质/动画。

### 3.3 纹理 26 → 12 → 14 与缺失模型内存构建

- 15 个目标共 `26` 个去重 DDS 引用，原版 DDS GRS（618 项）与 PNG GRS（626 项）全部命中；当前 Web 导出 `12` 个 PNG，遗漏 `14` 个 = 缺失模型 `11` 个槽 + 已存在模型 `3` 个 dark 槽。
- `ge_arock_1_01.dds`、`ge_arock_2_01.dds`、`ge_arock_3_01.dds` 是 `ge_arock_1/2/3` **visible shape** 自身的 dark slot，不是 culled dummy-shape 引用；E179 旧表述已纠正为 `not culled dummy-shape references`。
- 现有 9 个 Web 导出：`354 source shapes / 15 output shapes / 339 skipped / 1,963 vertices / 1,736 triangles / 9 meshes / 12 textures`。6 个缺失模型内存构建：`6 / 6 / 0 / 709 / 947 / 6 meshes / 6 base textures`；全目标投影：`360 / 21 / 339 / 2,672 / 2,683 / 15 meshes / 18 exporter textures`。

| 缺失 id | NIF | 内存构建 V/T | exporter 采用的 base 纹理 | dark DDS（未导出） |
|---:|---|---:|---|---|
| `21` | `ge_bearskin02.NIF` | `18/16` | `ge_bearskin02_00.png` | — |
| `69` | `el_dg_obj01.NIF` | `169/272` | `el_dg_obj01_00.png` | `el_dg_obj01_01.dds` |
| `70` | `el_dg_obj02.NIF` | `184/149` | `el_dg_obj02_00.png` | `el_dg_obj02_01.dds` |
| `72` | `el_dg_obj04.NIF` | `124/190` | `el_dg_obj04_00.png` | `el_dg_obj04_01.dds` |
| `73` | `el_dg_obj05.NIF` | `107/158` | `el_dg_obj05_00.png` | `el_dg_obj05_01.dds` |
| `74` | `el_dg_obj06.NIF` | `107/162` | `el_dg_obj06_00.png` | `el_dg_obj06_01.dds` |

全部 6 个模型在内存在原始 `specials.grs` 字节上成功构建；未写入产品，exporter 当前状态仍为 missing。

## 4. TOB、specials、PI/BSS 与静态可见性生命周期

- 5 份 TOB 共 `1,004` 条 32 字节记录、`32,128` B；各 zone 行数/type4 数：`z100 20/12`、`z120 436/17`、`z121 204/24`、`z221 127/13`、`z321 217/10`。
- 32 字节字段映射固定：`+0 type`（u32）、`+4 id`（u16）、`+6 flags`（u16）、`+8 clientWorldX`、`+12 clientWorldY`、`+16 elevation`、`+20 transformA`、`+24 transformB`、`+28 boundExtent`（均 float32 LE）。
- transform 规则：scale=`abs(transformB)`，零/非有限值回退 `1`；`flags=0` 为 transformA yaw；`flags!=0` 用 low byte quarter turns，bit15 clear 选 client-x、set 选 client-y，角度为 `(flags&0xff)*PI*0.5`，组合 `Ryaw * Raxis`；其余 flag bits 保持 unverified。WebGL 轴交换锚点序列 `[0,6,3,2,8,5,1,7,4]`。
- 启动 PI 初始化器 `FUN_005bbff0` 的 24 B 精确为 `dd05d0da6700d9e8d9f3d80dc8da6700d91d240d8c00c390`，写入 BSS `0x008c0d24`（非 file-backed），float32 结果 `3.1415927410125732` / 十六进制 `40490fdb`。
- 7 个关键调用锚点：`0x00582efa→0x005baf50`、`0x00582f35→0x005baed0`、`0x00582f45→0x005bae90`、`0x00582f55→0x005baf10`、`0x00582f68→0x005bb1f0`、`0x0056f2c5→0x00582ed0`、`0x0056f63b→0x00582ed0`。
- `specials.txt`：`150` 槽容量、`12` B stride、object offset `0x00007de4`、`100` 数据行、`50` 空槽；物理 `101` 行、CRLF、无末尾换行、第 101 行 `#`；`ani=8`、`noani=92`；exact `lang=22`、id `49` 为 `lnag`、缺第四 token `77` 行；全部 15 个目标缺第四 token，语言字段保持 `C-residual-stack-not-determined`。大小写精确命中 94、不敏感命中 100，差异 id `0,1,2,3,50,85`；压缩归档内文本与导入 2,706 B 逐字节一致。
- 静态 bit0 生命周期锚点表明：collector 测试 bit0，collision 路径置位，budgeted/all loader 在 transform 前后执行 clear/test/clear，world 清 bit0；这仅是静态控制流，per-frame 时序、运行态对象状态、碰撞与可见性结果仍 open。

## 5. 实现契约、残余与验收顺序

父证据交叉核验：E135 active-interior 四区及 z100 控制边界保持；E145 保持 17 active worlds、36 gates、4 direct / 6 heuristic / 32 unclosed-direct（26 no-evidence 子集）；E148 保持 `Ryaw * Raxis` 与 WebGL 轴交换、未授权产品更改；E179 72 行身份、9/6 模型与 7 条 open 残余全部对齐。

本轮闭合的是 6 个静态问题：导出遍历根因、6 模型内存构建、360 shape 外观/材质分布、26→12→14 纹理分解与 E179 归属纠正、TOB/PI/specials 解析边界、6 处控制器枚举。7 条残余 `E181-R01..E181-R07` 全部保持 `open`，`closedThisRound=0`：

| 残余 | 状态 | 未闭合边界 |
|---|---|---|
| `E181-R01` | open | active-interior 运行态放置与 split resolver 结果 |
| `E181-R02` | open | 6 模型/14 行产品接线及 3 个 arock dark slot 的最终渲染 |
| `E181-R03` | open | applyMode/z-buffer/vertex-color/controller/alpha 子字段/double-sided 材质 parity |
| `E181-R04` | open | bear alpha-test 与 `es_firecol` additive/emissive/z-write 运行态输出 |
| `E181-R05` | open | UV/keyframe/particle 控制器播放与导出策略 |
| `E181-R06` | open | 缺第四 token 的 C 栈残留、`lnag`/大小写与语言语义 |
| `E181-R07` | open | bit0 生命周期 per-frame 时序、collector skip、碰撞/可见性运行态 |

九条要求 `E181-I01..E181-I09` 均为 `required-before-runtime-closure`，依赖顺序为：活动区资源保真接入 → 26 槽材质与纹理完整导入 → TOB/控制器/parser golden fixtures → 静态可见性/碰撞与运行态边界分离 → 证据、变更、验收与 issue/version 绑定；`E181-I09` 要求残余只有在原版运行态证据或明确批准的 bounded fallback 之后才允许变更状态。

## 6. Exact-set 6 文件与源码指纹

目录：`gayax-web/output/reverse-e181-map-scatter-export-gap/`

| 产物 | 字节 | 行 | SHA-256 |
|---|---:|---:|---|
| `evidence.json` | 26,901 | 739 | `d8119662278f0bdd153cdee6a4df3414abca25d60418140d2eeba98275e5e195` |
| `export-gap-matrix.json` | 226,029 | 6,588 | `ff2cac5a8b555cfbe51a040d5139ee6f1150846a9e76e0fe1bb35a524a194fff` |
| `nif-visibility-material-contract.json` | 916,490 | 32,882 | `a2447faa87de1d91bf6bface572efe9d804b850aaf0872ce16c050ca4830cc10` |
| `tob-specials-parser-contract.json` | 51,903 | 1,765 | `c4740bd435bcf4727ee56f34cd19214067a7ef64c23d208436925390eb425a04` |
| `implementation-contract.json` | 22,975 | 600 | `8ea01d0a4d5a906d74f5622dba2d1ab8bfa50cdf3b2ec0cd9c2307c6f0f8fd95` |
| `manifest.json` | 3,709 | 124 | `44734ce0f5a85323d3a68da7e4efc2a5e1b415edb98b5549e462c07a08aa4daf` |

- `manifest.json` 仅绑定其余 5 份内容 JSON，`fileCount=6`、`selfExcluded=true`、`manifestSelfHashIncluded=false`；6 份输出均为 2 空格稳定 JSON，通过凭据样式扫描且不含绝对临时路径。报告为独立 Obsidian 交付物，`outputSetMember=false`。

| 源码 | 字节 | 行 | SHA-256 |
|---|---:|---:|---|
| `gayax-web/scripts/verify-e181-map-scatter-export-gap.mjs` | 260,505 | 6,794 | `690b61771d5a453a8ab832343d683fe0a1dc39dd691ffce8b1f72cc4f1ec9e73` |
| `gayax-web/test/e181-map-scatter-export-gap.test.js` | 52,793 | 1,493 | `915b2e80a1ce277e55acb0110340fe4b58a7a961919328bc3c9734a6f90d0069` |

### 复跑命令

```powershell
node --check gayax-web/scripts/verify-e181-map-scatter-export-gap.mjs
node --check gayax-web/test/e181-map-scatter-export-gap.test.js
node gayax-web/scripts/verify-e181-map-scatter-export-gap.mjs --write
node gayax-web/scripts/verify-e181-map-scatter-export-gap.mjs --verify
node gayax-web/scripts/verify-e181-map-scatter-export-gap.mjs
node --test gayax-web/test/e181-map-scatter-export-gap.test.js
```

建议标签：`reverse`、`E181`、`RR-07-U06`、`RR-07-U03`、`RR-06-U06`、`export-gap`、`nif-material`、`residuals-open`
