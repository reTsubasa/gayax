---
title: "RF-W039 Issue #120 Portal 运行态准入 fail-closed 首切片"
date: 2026-12-19
status: verified-shadow-contract
issue: 120
workItem: RF-W039
release: 0.4.13
changeId: V053-01
releaseStatus: governance-shadow-only
evidence:
  - E138
  - E141
  - E145
originalParityClaim: false
productIntegrationApplied: false
runtimeVisibleGates: 0
directGates: 4
heuristicGates: 6
noEvidenceGates: 26
portal1StaticRenderablePrimitives: 0
portal1ParticleSlots: 8060
portal1ActiveParticles: 1279
residuals:
  - RF-W039-R01
  - RF-W039-R02
  - RF-W039-R03
  - RF-W039-R04
  - RF-W039-R05
  - RF-W039-R06
  - RF-W039-R07
  - RF-W039-R08
  - RF-W039-R09
  - RF-W039-R10
  - RF-W039-R11
tags:
  - gayax
  - rf-w039
  - portal
  - admission
  - fail-closed
  - forward
---

# 2026-12-19-121：RF-W039 Portal 运行态准入 fail-closed 首切片

> [!summary]
> 本轮消费 E138/E141/E145，在 Worker 阶段不修改产品运行时、冻结输入、共享索引、版本或 Git 的前提下，新增独立 shadow admission 模块；root 独立验收后映射为 **`v0.4.13 / V053-01`** 治理发布。36 门严格锁定为 **4 direct / 6 heuristic / 26 no-evidence**，其中 4 direct 是 `G09/G15/G19/G24`，6 heuristic 是 `G01/G06/G12/G16/G21/G25`，6+26 合计 **32 unclosed-direct**。
>
> 4 direct 门仅闭合 `TOB type6 flags=0 / noconvert id=3 → active ZoningPoint → portal_1.NIF` 的静态资源绑定，并输出 TOB 坐标/变换的 placement 候选；但 `portal_1` 静态导入只有 **0 个 renderable primitive / 0 triangle**，其实际视觉是 `NiRotatingParticles`（8060 slots / 1279 active）+ GrowFade。原版逐门运行态可见性、模型 origin/接地、动画/粒子播放、权威碰撞、逐门 Event 和在线落点仍为 open，因此 **36/36 保持 `admissionDecision=blocked`、`visible=false`、`modelFetchAllowed=false`，0 门请求模型、0 门可渲染**。
>
> 专项测试 **7/7 PASS**；确定性双跑一致；4 文件 exact-set、16/16 verifier assertions、无参/`--verify` 只读回读均 `0 mismatches`；缺失/额外/篡改/目录/junction 与缺失 direct/重复门/伪造模型或变换/伪造投影/伪造 E145/未知分类负例全部 fail-closed。当前只是 **shadow contract，不是 live 1:1**。

## 1. 证据与边界

| 输入 | 采用口径 |
| --- | --- |
| E138 / E141 / E145 | 36 门逐门资源绑定与运行态证据：4 direct、6 heuristic、26 no-evidence；当前 Web visible=`0/36`、renderData=`0/36`；4 direct 当前仍误解析为 `ge_portal` |
| E145 冻结证据 | `gayax-web/output/reverse-e145-portal-runtime-evidence-closure/original-evidence.json`；SHA-256 `4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732`；语义交叉校验 `matched` |
| canonical TOB | `z103:411`、`z203:28`、`z203:453`、`z303:75` 四条 type6 原始 32 B 记录；client/20 投影落入 active ZoningPoint 触发盒 |
| portal_1 资产 | `portal_1.nif` 582,544 B / SHA-256 `1ec96900…3d00a`；`portal_1_00.png` 6,368 B / 64×64 / SHA-256 `cb4aa0a9…6d7f` |
| 槽位约束 | 只新增 RF-W039 专属模块、test、QA、verifier、output 与本报告；不改 `worlds.js`、`world-renderer.js`、`portal-assets.js`、`server.js`、`import-gayax-portal-assets.js` 等 E145 冻结监控输入，不碰 W038 文件 |

### 1.1 为什么本轮不把 4 direct 门设为可见

1. **静态资源不可直接画**：`portal_1` 只有两个 shape。block 8 是无纹理碰撞平面（4 vertices / 2 triangles），block 16 是 `NiRotatingParticles`（8060 vertices / 0 triangles，纹理 `portal_1_00.png`）。现有静态网格导入规则会跳过无纹理块与 0 triangle 粒子块，结果 `renderablePrimitiveCount=0`。此时置 `visible=true` 只会触发 Web procedural fallback，属于自制视觉，不是原版 1:1。
2. **粒子运行态未闭合**：block 16 由 block 17 `NiParticleSystemController`（322,584 B，未解析负载）与 block 18 `NiParticleGrowFade` 驱动，当前只有静态槽位/active 数与候选负载证据，浏览器粒子模拟与播放时序未实现。
3. **placement 只是候选**：TOB 的 `client/20`、`transformA`、`abs(transformB)`、`boundExtent/20` 给出了候选 modern-local 坐标和变换，但未证明 NIF origin、归一化、模型朝向、垂直接地与原版运行态一致。4 门候选与 ZP 触发盒中心的坐标分量相差约 `0.45–4.79` 世界单位，也说明不能直接用触发盒中心替代模型位置。
4. **原版运行态可见性未观测**：E145 对 36 门均保留 runtime visibility `null/open`。用静态 shape flags 或当前 Web `visible=false` 反推原版可见性都越界。
5. **冻结基线冲突**：E145 verifier 会 live 重算并校验源码快照；修改 `worlds.js`、`world-renderer.js`、`portal-assets.js`、`server.js` 等会破坏冻结 exact-set。W038 同时独占移动相关文件。因此本槽只能先交付独立 shadow admission 合同，待 root 决定重冻基线或下一槽接线。

## 2. 36 门三层准入结果

| 层级 | 数量 | 门 | Web 模型/准入 | 结论 |
| --- | ---: | --- | --- | --- |
| direct | 4 | `G09/G15/G19/G24` | shadow 绑定 `portal_1`；当前旧解析器仍为 `ge_portal`；禁止模型请求 | `blocked` |
| heuristic | 6 | `G01/G06/G12/G16/G21/G25` | 仅 exact-anchor `es_portal` 启发式；不请求 `portal_1` | `blocked` |
| no-evidence | 26 | 其余 26 门 | 无直接绑定；不请求 `portal_1` | `blocked` |

- unclosed-direct：`6 + 26 = 32`。
- 全部 36 门：`admissionDecision=blocked`、`visible=false`、`visibleInWorld=false`、`modelFetchAllowed=false`。
- 当前 Web 观察：visible=`0`、visibleInWorld=`0`、`resolvePortalRenderData`=`0`；旧模型分布为 `es_portal=6`、`ge_portal=30`。
- type6 原始证据共 10 条：4 条命中 active ZoningPoint，6 条未命中；模型分布 `portal_1=4`、`es_portal=2`、`ge_portal=2`、`el_portal=2`。

## 3. 4 direct 门静态定位对账

| Gate | 路由 | ZPID | TOB 记录 | raw SHA-256 | modern local x/y | scale / yaw | footprint world | trigger center Δ | 结论 |
| --- | --- | ---: | --- | --- | --- | --- | ---: | --- | --- |
| G09 | 199→299 | 43 | `z103:411` | `ea90a170…84f14` | `9668.055005, 8040.85` | `0.65 / 0.0625` | `40.199146` | `-0.944995, 0.452` | `blocked` |
| G15 | 299→199 | 44 | `z203:28` | `ea7e5731…6f3cd` | `13757.45, 968.940039` | `0.655 / 0` | `40.508371` | `1.45, 2.190039` | `blocked` |
| G19 | 299→399 | 49 | `z203:453` | `ebdf4e10…29050` | `13718.3, 1293.709961` | `0.595 / 0` | `36.797684` | `1.8, -4.790039` | `blocked` |
| G24 | 399→299 | 50 | `z303:75` | `0a4d2dd8…71b7e4` | `11626.85, 2032.2` | `0.64 / 0` | `39.580698` | `1.35, -1.8` | `blocked` |

- 坐标计算：`modernLocal = (clientWorld / 20) - modernZoneBounds.min`；`scale = |transformB|`；`footprint = |boundExtent| / 20`；`elevation/20` 仅保存为候选，不写作权威地面高度。
- 4 门 `placementCandidate.status` 均为 `static-candidate-only-not-admitted`；`elevationCandidate.authoritativeGrounding=false`。
- 4 门的 TOB raw SHA 与归档 NIF/PNG 摘要均固定校验；任何 transform 或投影篡改都会触发 fail-closed。

## 4. portal_1 静态资产审计

| 项目 | 结果 |
| --- | --- |
| NIF | 582,544 B；24 blocks；SHA-256 `1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a` |
| block 8 | `NiTriShape` / `NiTriShapeData`；4 vertices / 2 triangles；无 base texture；仅碰撞候选/诊断 |
| block 16 | `NiRotatingParticles` / `NiRotatingParticlesData`；8060 vertices / 0 triangles；base texture `portal_1_00.png` |
| 静态转换投影 | `renderablePrimitiveCount=0`、`renderableTriangleCount=0`、`renderableVertexCount=0`；2/2 shapes 跳过；无 `models/portal_1.json` |
| 粒子 | controller block 17（322,584 B，未 parsed）；GrowFade block 18；8060 slots / 1279 active；radius 13.5；有 sizes/rotations；runtime open |
| 纹理 | `portal_1_00.png` 6,368 B；64×64；8-bit RGBA；SHA-256 `cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f` |

## 5. 实现与交付

### 5.1 新增文件

- 独立模块：`gayax-web/src/portal-runtime-admission.js`
  - 读取 live `WORLDS` 36 门与 `buildEnvironmentLayout()` 的 10 条 type6；
  - 自行从原始 TOB 32 B 重算 record SHA，并校验 raw 字段；
  - 按 `client/20` → active `triggerBoxWorld` 包含关系建立 direct 绑定；
  - 锁定 4 direct / 6 heuristic / 26 no-evidence、placement pins、portal_1 静态资产 pins；
  - 与 E145 36 门语义交叉校验；
  - 暴露 `admissionDecision=blocked` 与 `RF-W039-R01..R11` residual。
- 测试：`gayax-web/test/rf-w039-portal-runtime-admission.test.js`
- QA：`gayax-web/scripts/qa-rf-w039-portal-runtime-admission.mjs`
- Verifier：`gayax-web/scripts/verify-rf-w039-portal-runtime-admission.mjs`
- 运行输出：`gayax-web/output/rf-w039-portal-runtime-admission/`
  - `admission-matrix.json`
  - `blocker-register.json`
  - `report.md`
  - `manifest.json`

### 5.2 门禁与负例

- 4 文件 exact-set 固定；manifest 自身不内嵌自身哈希；内容文件按递归 key 排序确定性序列化。
- 专项测试覆盖：
  - 36 门 exact-set、4/6/26、32 unclosed、当前 Web 0 visible/0 renderData/4 mismatch；
  - 4 direct TOB 绑定与 placement 逐项对账；
  - portal_1 0 primitive 与 8060/1279 粒子审计；
  - 6 heuristic、26 no-evidence 不取得 `portal_1` 准入；
  - 缺失 direct record、重复门、伪造未知模型、伪造 transform、伪造投影、伪造 E145 mismatch、未知分类；
  - 确定性双跑；缺失文件、额外文件、篡改、目录替换、普通文件输出路径、输出目录 junction；
  - QA/verifier CLI 参数、只读 verify 与缺失文件失败路径。
- QA `--write` 连续两次运行与独立 verifier 回读：`manifest.sha256=85a6ad99c85058e4b48455cc9aebe2f3bd8675683a7d65aa168fa91815f6bde7`，`exactFiles=4`，`mismatches=0`。

## 6. Residual / Blocker 清单

| ID | Code | 范围 | 退出条件 |
| --- | --- | --- | --- |
| RF-W039-R01 | `portal-1-static-mesh-zero-renderable-primitives` | G09/G15/G19/G24 | 不能以 procedural fallback 充当 portal_1；需原版粒子/billboard 实现或明确视觉策略 |
| RF-W039-R02 | `portal-1-particle-runtime-unimplemented` | G09/G15/G19/G24 | 闭合 controller 状态布局、粒子仿真、GrowFade、合成与固定时间证据 |
| RF-W039-R03 | `original-runtime-visibility-unobserved` | 36 门 | 原版运行态逐门可见性/模型载入/显示时序实测 |
| RF-W039-R04 | `direct-placement-origin-grounding-unconfirmed` | G09/G15/G19/G24 | 证明模型 origin、scale/yaw 语义与权威地面高度；不得只凭 trigger center |
| RF-W039-R05 | `original-animation-runtime-unobserved` | 36 门 | 捕获或等价复算动画/粒子播放时序 |
| RF-W039-R06 | `original-authoritative-collision-open` | 36 门 | 闭合原版 world+0xffb4 空间树查询与接触语义；NIF shape flag 仅候选 |
| RF-W039-R07 | `original-per-gate-event-binding-open` | 36 门 | 闭合逐门 Event/skill 绑定与触发频率，不能由空 Event 表外推 |
| RF-W039-R08 | `original-online-landing-open` | 36 门 | 闭合在线落点/RNG 样本；静态偏移公式不等于运行态落点 |
| RF-W039-R09 | `heuristic-exact-anchor-not-direct-tob-binding` | G01/G06/G12/G16/G21/G25 | 获得 direct TOB→active ZP→模型证据后重新分层 |
| RF-W039-R10 | `no-direct-tob-active-zoningpoint-binding` | 26 门 | 补齐资源绑定证据；不得用最近 anchor 猜模型 |
| RF-W039-R11 | `frozen-baseline-runtime-wiring-deferred` | RF-W039 首切片 | Root 决定更新 E145 冻结快照或安排下一槽，将 admission 接入 `worlds.js`/renderer |

## 7. 复验命令

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node --check src/portal-runtime-admission.js
node --check scripts/qa-rf-w039-portal-runtime-admission.mjs
node --check scripts/verify-rf-w039-portal-runtime-admission.mjs
node --test test/rf-w039-portal-runtime-admission.test.js
node scripts/qa-rf-w039-portal-runtime-admission.mjs
node scripts/qa-rf-w039-portal-runtime-admission.mjs --verify
node scripts/verify-rf-w039-portal-runtime-admission.mjs --verify
```

## 8. 下一步建议

1. 独立逆向槽补 `portal_1` controller 负载、粒子运行态、可见性和接地证据；在此之前不启用 4 门可见渲染。
2. Root 决定基线接线窗口：若允许更新 E145 冻结快照，再由下一正向切片把 4 direct 门的 shadow admission 暴露到 `/api/worlds`，但仍保持 `visible=false` 直至粒子与 placement 闭合。
3. 6 heuristic 与 26 no-evidence 门继续保持无 `portal_1` 请求；不得以 4 direct 的进度覆盖其余 32 门边界。

