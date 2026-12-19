---
title: "RF-W040 Issue #123 portal_1 粒子与 GrowFade 原版语义首切片"
date: 2026-12-19
status: verified-shadow-contract
issue: 123
workItem: RF-W040
release: 0.4.14
changeId: V054-01
releaseStatus: governance-shadow-only
evidence:
  - E145
originalParityClaim: false
productIntegrationApplied: false
runtimeExecutionClaim: false
portal1StaticRenderablePrimitives: 0
portal1StaticRenderableTriangles: 0
portal1ParticleSlots: 8060
portal1ActiveParticles: 1279
growFadeTargetBlock: 17
growFadeValue: 0.3333333432674408
directGates: 4
heuristicGates: 6
noEvidenceGates: 26
unclosedDirectGates: 32
residuals:
  - RF-W040-R01
  - RF-W040-R02
  - RF-W040-R03
  - RF-W040-R04
  - RF-W040-R05
  - RF-W040-R06
  - RF-W040-R07
  - RF-W040-R08
  - RF-W040-R09
  - RF-W040-R10
  - RF-W040-R11
  - RF-W040-R12
  - RF-W040-R13
  - RF-W040-R14
tags:
  - gayax
  - rf-w040
  - portal
  - particles
  - growfade
  - nif
  - fail-closed
  - forward
---

# 2026-12-19-122：RF-W040 portal_1 粒子与 GrowFade 原版语义首切片

> [!summary]
> 本轮只读消费 E145、`portal_1.nif` / `portal_1_00.png` 原始归档字节与 4 条 canonical TOB 32 B 记录，交付独立 shadow contract；root 独立验收后映射为 **`v0.4.14 / V054-01`** 治理发布。`portal_1` 的静态网格转换仍为 **0 renderable primitive / 0 triangle / 0 vertex**：block 8 是无纹理碰撞平面候选，block 16 是 `NiRotatingParticles`（8060 slots / 1279 active / radius 13.5），由 block 17 `NiParticleSystemController` 与 block 18 `NiParticleGrowFade` 驱动。
>
> 本轮闭合了静态字节/引用/字段事实：controller payload 322,554 B、8060 条 40 B candidate records（1315 条非零连续 slot 前缀 + 6745 条零后缀）、111 B opaque pre-state、13 B trailing，以及 GrowFade 指向 controller 17 的 `grow=1/3`、`fade=1/3`。但字段运行态语义、发射/寿命/更新顺序、运动/RNG、GrowFade 单位与公式、axis/billboard/size、alpha/混合/排序、UV atlas、碰撞、逐门 Event 和在线落点仍全部 `open`。
>
> 4 direct 门（`G09/G15/G19/G24`）继续只允许静态 TOB→active ZoningPoint→`portal_1.NIF` 与 placement 候选对账；6 heuristic 与 26 no-evidence（合计 32 unclosed-direct）保持未闭合。当前 Web 仍 visible=`0`、renderData=`0`、4 direct 均误解析为 `ge_portal`。因此本切片 **不得接产品运行时、不得启用粒子播放或可见渲染、不得宣称 live 1:1**。
>
> 专项测试 **9/9 PASS**；确定性双跑一致；4 文件 exact-set、20/20 verifier assertions、无参/`--verify` 只读回读均 `0 mismatches`；manifest SHA-256 为 `d41f0bb7007fddb2a9fc1f26f5062f040b26fea7a4086e50a58f98ae1a1da9c0`。

## 1. 证据、边界与只读约束

| 输入 | 本轮采用口径 |
| --- | --- |
| E145 evidence | `gayax-web/output/reverse-e145-portal-runtime-evidence-closure/original-evidence.json`；873,040 B；SHA-256 `4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732`；470/470 assertions |
| `portal_1.nif` | 582,544 B；SHA-256 `1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a`；24 blocks；root 0；footer offset 582,536 / 8 B |
| `portal_1_00.png` | 6,368 B；64×64；8-bit RGBA；SHA-256 `cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f` |
| TOB raw | `z103:411`、`z203:28`、`z203:453`、`z303:75` 各 32 B；type 6 / typeId 3 / flags 0；4 个 raw SHA 与 E145 一致 |
| 槽位约束 | 只新增 RF-W040 独占模块、test、QA、verifier、ignored 输出与本报告；不改 E145 冻结输入、W038 文件、共享索引、版本、依赖、`data/`、数据库或 Git |
| 运行态声明 | `runtimeExecutionClaim=false`；`productIntegrationApplied=false`；`originalParityClaim=false` |

`portal_1.nif` 的顶层静态事实：

| 项目 | 结果 |
| --- | --- |
| block 8 / data 10 | `NiTriShape` / `NiTriShapeData`，name `Plane`，flags 132，4 vertices / 2 triangles，有 normals，0 UV sets，无 base texture |
| block 16 / data 23 | `NiRotatingParticles` / `NiRotatingParticlesData`，name `Blizzard`，flags 148，8060 vertices / 0 triangles，无 normals，0 UV sets，base texture `portal_1_00.png` |
| 静态转换投影 | 2/2 shapes 被跳过；`renderablePrimitiveCount=0`、`renderableTriangleCount=0`、`renderableVertexCount=0`；`models/portal_1.json` 不存在 |
| 粒子数据数组 | sizes 8060 项（266 项非 1）；rotations 32,240 floats = 8060 组 quaternion，全部 identity `[1,0,0,0]`；positions/sizes/rotations 均 finite |
| bounding sphere | center `[0.12529802322387695, -0.05941799655556679, -481.944580078125]`；radius `1225.5916748046875` |

block 8 只属碰撞候选诊断，不得因有 2 triangles 就当作可见模型；block 16 有纹理但 0 triangle，不得用 procedural fallback 或静态碰撞平面冒充原版 `portal_1`。

## 2. Controller block 17：原始结构事实

- block 17 `NiParticleSystemController`：offset 1,663，raw block 322,584 B；token length 26 B；payload offset 1,693，payload 322,554 B，SHA-256 `f7ac57fc88a35f55de89855c448d48c69b0a229747800be570b896da8f52df4d`。
- 26 B header：

| 字段 | 原始值 | 语义边界 |
| --- | ---: | --- |
| `nextControllerRef` | -1 | 静态链尾 |
| `flags` | 8 | 位语义未闭合 |
| `frequency` | 1 | 运行态时间聚合 open |
| `phase` | 0 | 运行态相位公式 open |
| `startTime` | 0 | 启动时序 open |
| `endTime` | 16.666667938232422 | 周期/循环行为 open |
| `targetRef` | 16 | 指向 `NiRotatingParticles` shape 16 |

- pre-state：payload offset 26，111 B，SHA-256 `6ff3718cedc0d6faa389cd32fd510442ecb7965207bd95c2c3b49890f6eda57c`；保留为 opaque candidate，未凭猜测拆字段。
- state header：payload offset 137，4 B；`slotCount=8060`、`activeCount=1279`，`active<=slot`。
- records region：offset 141，8,060 × 40 B = 322,400 B；region SHA-256 `3877e04f5826a36aa8cf8120f885bdae433af46edbd66cec2e9a9c3894d1196a`。
- trailing：offset 322,541，13 B，hex `ffffffff12000000ffffffff01`，SHA-256 `ec8f9299c91bdd0f38c397ddf4ac7cf95b4dbc06ffb954c7443abdac57666264`。

### 2.1 40 B candidate record 候选布局

当前只把以下 40 B 布局作为可回读候选；字段真实语义、padding、对齐、字节序或不同类型集合均未由原版运行态闭合：

| 偏移 | 宽度 | 候选解释 |
| ---: | ---: | --- |
| 0 | f32×3 | `positionCandidate` |
| 12 | f32×3 | `vectorCandidate` |
| 24 | f32 | `scalarCandidateA` |
| 28 | f32 | `scalarCandidateB` |
| 32 | u32 | `flagsU32` |
| 36 | u16 | `reservedU16` |
| 38 | u16 | `slotIndex` |

首条记录 raw hex：

`29d994b7c4919e1f05f84ac30000803f0000000000000000535a634049018f400000000000000000`

SHA-256：`30829aa7640af3152ed6b9f232713f8dbb42482d402259b7e2c23c4be8e95d8d`。

### 2.2 记录统计与“active flag”边界

- 非零记录 1,315 条（slot prefix 0…1314），全零记录 6,745 条；`zeroSuffixStartIndex=1315`，零后缀连续。
- `slotIndex === recordIndex` 计数 1,315；连续前缀 1,315；全 8060 条中唯一 slotIndex 计数 1,315（零后缀重复 slot 0）。
- 1,315 条非零记录的 `vectorCandidate` 长度均约为 1（单位向量候选）。
- 前 1,279 条 `flagsU32=0`，其后 36 条非零；`reservedU16` 非零计数 0。
- 这一 1,279 边界虽与 `activeCount=1279` 数值相关，但**没有证据证明 `flagsU32@32` 是 active mask**；它只记录为静态前缀相关候选，`relation=prefix-count-correlation-candidate-not-proven-active-mask`。

### 2.3 E145 `initialPositionCorrelation` 的真实含义

E145 的字段名容易误读。复算显示它取的是 active 槽内“三个分量绝对差最大值”的**最小值**：

- `metric = minimum-over-active-slots-of-max-component-abs-difference`
- 最近候选：`slotIndex=1100`
- `maxAbsDifference=68.73531341552734`（E145 rounded `68.735313`）

slot 1100 的候选 position 约为 `[0, 0, -213.0524]`，而 block 23 初始位置为 `[-66.3549, 68.7353, -213.0530]`；距离仍显著非零。因此它不是“最大误差”、不是“初始位置一致”，更不能用来证明 40 B 候选布局正确；合同以 `matchingSemanticsEstablished=false` fail-closed。

## 3. GrowFade block 18：静态事实与开放语义

- block 18 `NiParticleGrowFade`：offset 324,247，raw block 38 B；token length 18 B；payload offset 324,269，payload 16 B，SHA-256 `baf065e33702fd71e5c0f7a7d63dc5c35bb8474b88c6ff243a2de6640d032561`。
- payload 16 B：

| 字段 | 原始值 | 结论 |
| --- | ---: | --- |
| `nextControllerRef` | -1 | 静态链尾 |
| `targetRef` | 17 | 指向 controller block 17 |
| `grow` | 0.3333333432674408 | 恰好是 float32 `1/3`；单位与公式 open |
| `fade` | 0.3333333432674408 | 恰好是 float32 `1/3`；单位与公式 open |
| trailing | 0 B | 无额外负载 |

- 静态引用闭合成 GrowFade(18) → controller(17) → shape(16)，且两 controller 的 `nextControllerRef=-1`。
- **仍 open**：`grow`/`fade` 是绝对秒还是生命周期比例；是否先归一化/夹取；与粒子 age/死亡的关系；多 controller 时的求值顺序；源引用采用 target/next 哪个字段的真实运行态语义。

## 4. 呈现、纹理与动画静态边界

| 项目 | 静态事实 | 运行态边界 |
| --- | --- | --- |
| 纹理绑定 | block 16 propertyRefs `[22,21,19]`；block 19 base slot → sourceRef 20；block 20 source `portal_1_00.dds`、`pixelDataRef=-1`；归档 PNG `portal_1_00.png` 64×64 | DDS→PNG 的像素语义、UV atlas/子帧、粒子 quad 采样与旋转原点 open |
| Alpha | block 21 `NiAlphaProperty`：flags 4109，blend=true，source=6，dest=0，test=false，noSorter=false | 混合方程、预乘/排序、depth write 与逐粒子 draw 顺序 open |
| Material | block 22 `NiMaterialProperty`：name `1 - Default`，flags 1，alpha=0.800000011920929，emissive `[1,1,1]`，glossiness 10 | material alpha 如何参与粒子合成 open |
| ZBuffer | `NiZBufferProperty` ×2 | 运行态深度测试/写回未观测 |
| 其他动画 | keyframes=0、flip controllers=0、morph controllers=0、UV controllers=0、NiPixelData=0 | 当前静态动画种类只有 particles + GrowFade；不代表播放时序已闭合 |

## 5. 4 direct 门 raw TOB 与 E145 对账

| Gate | 路由 | ZPID | TOB raw | modern local x/y | elevation/20 候选 | scale / yaw | footprint world | trigger center Δ | 结论 |
| --- | --- | ---: | --- | --- | ---: | --- | ---: | --- | --- |
| G09 | 199→299 | 43 | `z103:411` | `9668.055005, 8040.85` | `-4.32009` | `0.65 / 0.0625` | `40.199146` | `-0.944995, 0.452` | `blocked` |
| G15 | 299→199 | 44 | `z203:28` | `13757.45, 968.940039` | `-2.705275` | `0.655 / 0` | `40.508371` | `1.45, 2.190039` | `blocked` |
| G19 | 299→399 | 49 | `z203:453` | `13718.3, 1293.709961` | `-3.36` | `0.595 / 0` | `36.797684` | `1.8, -4.790039` | `blocked` |
| G24 | 399→299 | 50 | `z303:75` | `11626.85, 2032.2` | `284.49751` | `0.64 / 0` | `39.580698` | `1.35, -1.8` | `blocked` |

- 4 条 raw record 均为 `type=6 / typeId=3 / flags=0`，通过 E145 active ZoningPoint 与 noconvert `3 → portal_1.NIF` 对账。
- `modernLocal = (clientWorld / 20) − activeZoneBounds.min`；`triggerCenterΔ = modernLocal − triggerBoxCenter`。
- `elevation/20`、scale/yaw、footprint 和 trigger center 偏差仅为静态 candidate；`authoritativeOriginGrounding=false`、`status=static-candidate-only-not-admitted`。
- 原始 record SHA 与 raw floats 任一改动都会失败；本轮也以伪造 raw buffer 验证了 G09 fail-closed。

## 6. 36 门分层、当前 Web 与 E145 对账

| 层级 | 数量 | 门 |
| --- | ---: | --- |
| direct | 4 | `G09/G15/G19/G24` |
| heuristic | 6 | `G01/G06/G12/G16/G21/G25` |
| no-evidence | 26 | 其余 26 门 |
| unclosed-direct | 32 | `heuristic 6 + no-evidence 26` |

- 当前 Web：visible=`0`、visibleInWorld=`0`、renderData=`0`；`es_portal=6`、`ge_portal=30`；4 direct 全部仍误解析为 `ge_portal`。
- E145 交叉校验 `matched`：9 个检查域、0 mismatch；E145 470/470 assertions。
- Event 静态侧：Event 表 0 行；content 16,629 行与 objects 32,069 行 EventID 全 0；SpawnGroup EventID 全 0；28 B eventmsg 链只闭合静态调用与队列结构，逐门 Event/skill 绑定、频率、真实泵出仍 open。
- 全部产物保持 fail-closed：允许 visible 门 `[]`、允许模型请求 `[]`、允许 portal_1 runtime load `[]`、粒子播放/权威碰撞/逐门 Event/在线落点均禁止。

## 7. 交付物与门禁

### 7.1 新增文件

- 模块：`gayax-web/src/portal1-particle-contract.js`
  - 独立解析 `portal_1.nif` block 17/18 原始 payload，并解析 40 B candidate records；
  - 校验 8060 slots、1279 active、322,554 B payload、1,315 非零前缀 + 6,745 零后缀、13 B trailing；
  - 独立读取 4 条 TOB raw record，并与 E145 active bounds / trigger box / 36 门分类对账；
  - 输出 `RF-W040-R01..R14` residual 与全 open runtime 状态，`portal1Asset.blockerCodes`、canonical residuals 与 blocker register 保持 14/14 逐项一致。
- 测试：`gayax-web/test/rf-w040-portal1-particle-growfade-semantics.test.js`
- QA：`gayax-web/scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs`
- Verifier：`gayax-web/scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs`
- Ignored 输出：`gayax-web/output/rf-w040-portal1-particle-growfade-semantics/`
  - `particle-contract.json`
  - `blocker-register.json`
  - `report.md`
  - `manifest.json`

### 7.2 验证结果

| 门禁 | 结果 |
| --- | --- |
| `node --check`（模块/QA/verifier/test） | PASS |
| 专项测试 | **9/9 PASS** |
| QA 确定性双跑 | 4/4 files byte-identical |
| QA `--write` → 立即回读 | `exactFiles=4`、`0 mismatches` |
| QA/verifier `--verify` | 20/20 assertions、`0 mismatches` |
| manifest | 自哈希排除；递归 key 排序；JSON indent 2；trailing newline；Markdown LF |
| Residual 对齐 | `portal1Asset.blockerCodes`、`contract.residuals`、`blocker-register.blockers` 均 14 项且逐项一致 |
| 负例 | 缺失/额外/篡改/目录/普通文件输出路径/junction/文件 symlink；本次 Windows 主机上普通文件 symlink 创建因 `EPERM` 按测试设计跳过，输出目录 junction 与命名为 `report.md` 的条目级目录 junction 已验证 `non-regular-entry` / `symbolicLink` 失败闭合；缺失/越界 slot、伪造 active/slotCount、NaN、重复 slot、错误 GrowFade target、伪造 visible/renderable/alpha/flip、错误 TOB/raw buffer、E145 伪造计数/bounds/model/gate/证据哈希全部 fail-closed |

## 8. Residual / Blocker 清单与退出条件

| ID | Code | 范围 | 退出条件 |
| --- | --- | --- | --- |
| RF-W040-R01 | `portal-1-controller-state-layout-candidate-not-decoded` | block 17 / 40 B records | 从原版客户端运行态或反编译格式读取器闭合 111 B pre-state、40 B record、13 B trailing 的字段与 padding/alignment；不能靠相关性猜 |
| RF-W040-R02 | `portal-1-particle-emission-lifecycle-open` | 8060 slots / 1279 active | 观测或等价复算 frequency/phase/时间累积、发射率、寿命、active 选择、slot 重用与更新顺序 |
| RF-W040-R03 | `portal-1-particle-motion-and-rng-open` | block 17 + 23 | 闭合候选 position/vector/scalar 到初始状态、速度/加速度/旋转/尺寸的映射与 RNG seed/采样；当前 closest 仍差 68.735313 |
| RF-W040-R04 | `portal-1-growfade-runtime-semantics-open` | block 18 → 17 | 证明 1/3 的单位、归一化/夹取、与 age/死亡及多 controller 求值顺序 |
| RF-W040-R05 | `portal-1-particle-axis-billboard-size-mapping-open` | block 16 + 23 | 闭合局部轴、初始 quaternion、billboard 朝向及 sizes（266 非 1）到 quad 尺寸/朝向的公式 |
| RF-W040-R06 | `portal-1-alpha-blend-depth-sorting-runtime-open` | blocks 19/21/22 | 闭合 blend 6/0、material alpha 0.8、ZBuffer 与逐粒子排序/深度写回语义 |
| RF-W040-R07 | `portal-1-particle-uv-atlas-mapping-open` | blocks 19/20 + PNG | 闭合 DDS→PNG atlas、帧/子区、UV 变换、尺寸/旋转原点与采样 |
| RF-W040-R08 | `original-runtime-visibility-unobserved` | 36 门 | 取得原版逐门运行态 m_bAppCulled、模型加载与显示时序；在此之前 36 门不得启可见 |
| RF-W040-R09 | `original-authoritative-collision-open` | 36 门 / block 8 | 闭合原版 world+0xffb4 空间树、DOP 与逐门接触命中；block 8 只属候选诊断 |
| RF-W040-R10 | `original-per-gate-event-binding-open` | 36 门 | 补齐逐门 Event/skill 绑定、频率与真实 pump 证据；0 行 Event 表与全 0 EventID 不等于无运行态事件 |
| RF-W040-R11 | `direct-placement-origin-grounding-unconfirmed` | G09/G15/G19/G24 | 证明模型 origin、归一化、轴向、scale/yaw 与权威接地；不得仅用 trigger center 或 elevation/20 |
| RF-W040-R12 | `original-online-landing-open` | 36 门 | 捕获 RNG seed/样本、在线落点与客户端一致性；静态 0.1f/10f 偏移公式不等于运行态 |
| RF-W040-R13 | `heuristic-and-no-evidence-model-resources-unclosed` | 6 heuristic + 26 no-evidence | 补 direct TOB→active ZP→模型绑定；不得用最近 anchor 或 4 direct 进度覆盖其余 32 门 |
| RF-W040-R14 | `static-zero-primitives-and-frozen-runtime-wiring-deferred` | RF-W040 首切片 | 完成 0 primitive 的粒子/billboard 转换并重冻 E145 基线后，再由 root 安排产品接线；本切片禁止改产品/Frozen/共享索引/版本/DB/Git |

## 9. 复验命令

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node --check src/portal1-particle-contract.js
node --check scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs
node --check scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs
node --test test/rf-w040-portal1-particle-growfade-semantics.test.js
node scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs
node scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs --verify
node scripts/verify-rf-w040-portal1-particle-growfade-semantics.mjs --verify
```

本轮 manifest SHA-256：`d41f0bb7007fddb2a9fc1f26f5062f040b26fea7a4086e50a58f98ae1a1da9c0`。

## 10. 下一步（证据优先）

1. **逆向侧**：把 block 17 的 111 B pre-state、40 B records、13 B trailing 与客户端读取器/反汇编调用点关联，先解释字段来源和结构，再推导仿真公式；同时为 GrowFade 找到单位/求值点与 target/next 链语义。
2. **证据侧**：取得至少一段原版运行态粒子截图/帧序列与可重复时间步，核对发射数量、寿命、尺寸/旋转、GrowFade、alpha/排序与 UV 采样；在此之前不得把 1,279 active 或 64×64 PNG 当作已验证视觉。
3. **正向接线前置**：只有静态 0 primitive 被粒子/billboard 转换替代、E145 冻结快照获得 root 批准更新后，才允许讨论在 renderer 中接入 shadow contract。
4. **保持边界**：4 direct 可保留 TOB/placement 候选对账；6 heuristic、26 no-evidence、32 unclosed-direct 与全部运行态 open 项不得被本轮静态事实覆盖。

