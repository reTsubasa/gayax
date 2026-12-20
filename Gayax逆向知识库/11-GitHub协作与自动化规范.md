---
title: Gayax GitHub 协作与自动化规范
date: 2026-12-20
version: 0.48
status: active
repository: https://github.com/reTsubasa/gayax
tags:
  - gayax
  - github
  - issues
  - projects
  - actions
---

# Gayax GitHub 协作与自动化规范（第一版）

> [!important] 2026-12-20 当前发布与 Issue 口径
> 在线版本 **`v0.5.8 / V081-01`**（PID `137800`，提交 `b352363`）关闭 RF-W062 / Issue `#179`：E180 实表战斗数值、距离、HP、XP 分账与技能经验对齐，W062 **7/7**、核心 **149/149**、广域 **189/189**、Chromium **10/10**；`E180-R01..R10` 保持 open。归档 E182（`22787ee`，Issue `#178`，**64/64**、**9/9**、六文件回读、`E182-R01..R08` open）；RF-W063（`b565c37`，Issue `#180`）保持 `FAIL / C`、产品零改动、Issue `status:blocked`。共享台账更新为 **167 证据 / 151 链路**，正式记分卡保持 **71.51% / 46.92% A-only**、118 单元 `52/54/12/0`。当前五槽固定为 3 逆向 + 2 正向：`#182→E184`、`#181→E183`、`#185→E185`、`#183→RF-W064`、`#184→RF-W065`；同一文件单所有者，Worker 不派生子 Agent；Projects 字段仍受 `read:project` scope 限制。

> [!important] 2026-12-20 当前 Issue 口径
> 记分卡现行 **71.51% / 46.92% A-only**、`A/B/C/D=52/54/12/0`、证据 **167** / 链路 **151**。`#179` 跟踪 RF-W062/v0.5.8，`#178` 跟踪 E182，`#180` 为 RF-W063 运行态阻塞；`#144` 为累积发布 PR，继续保留开放残余。地图基础保持最高优先级，其后依次为技能运行时、操作输入、伤害结算、HP/资源计算。当前五槽按 **3 逆向 + 2 正向**运行；共享索引、版本、Git、GitHub 与发布由 root 独占。

> [!info] 定位
> GitHub 是双轨路线图的可执行镜像：**Issue 承载任务契约，PR 承载实现与验收，Projects 展示进度，Actions 阻止不合规交付，Obsidian 与仓库文档保存可追溯证据。**
>
> 节点与波次编号固定来自 [08-原版全量实现路线图.md](08-原版全量实现路线图.md)；任务总控见 [10-双轨任务清单与当前对齐.md](10-双轨任务清单与当前对齐.md)。本规范不另造需求编号。

### 1.1 项目内怎么分配

| 工作 | 入口 | 默认归属 | 完成证据 |
| --- | --- | --- | --- |
| 路线图、编号、基线、协作者规则 | `路线图与治理任务` Issue | `track:docs` / `Ops`；根 Agent 集成 | `08/09/10/11`、校验命令、PR |
| 原客户端/服务端/资源/公式取证 | `逆向轮次（RR）` Issue | 逆向 A/B/C；按 RR 领域分轨 | 输入哈希、A/B/C/D、调用链、实现要求、路径、夹具 |
| 按证据实现 Web 切片 | `正向轮次（RF）` Issue | 正向轨；只消费对应 RR 的 `A-确认` Ready 切片 | 原版定位、固定输入对照、精确测试、浏览器/性能/重连证据、差距回填 |
| 可复现的视觉/玩法/性能差异 | `保真差距或缺陷（GAP）` Issue | 验证者建单，实现轨修复 | 原版期望、Web 实际、复现步骤、修后复验 |
| 正在交付的代码/文档 | PR | 一个 Issue 对应一个可回滚切片；带 RR/RF 标签与 Milestone | Issue 关联、模板证据、Actions、独立验证、Obsidian 回填 |

同一文件同一时间只允许一个实现 Agent 修改。Issue 正文必须列出“文件所有权 / 禁止改动”；跨模块工作拆成子 Issue，不用一个大 PR 串联。每个迭代按“根 Agent 集成 + 五个执行槽位”安排：固定三条逆向线（运行态/世界协议/战斗协议）与两条正向线（入口地图基础/玩法闭环）持续并行；每个切片由 root 独立复跑验收，共享索引、Git 与 Issue 状态由 root 独占，不自己批准自己的实现。

## 1. 分工与职责

| 角色 | 负责范围 | 不允许越界 |
| --- | --- | --- |
| 项目所有者 / 决策 | 确定优先级、批准 G0–G5 门禁、处理范围冲突、确认发布 | 不能跳过证据把临时实现标为原版 1:1 |
| 逆向轨 Agent / 维护者 | 原客户端/服务端/DB/资源/日志取证；输出 `RR` 结论、要求、路径、依赖与夹具 | 不修改原版资源/VMDK/旧服；不操作虚拟机 GUI；不写业务实现冒充结论 |
| 正向轨 Agent / 维护者 | 按 `RR` 的 A 级证据实现 Web 服务端/客户端/数据/迁移；维护临时规则清单 | 不猜公式；不把 B/C/D 写成实现依据；不在一个 PR 混入多个不相关波次 |
| 验证者 | 独立复跑定向/全量/浏览器/数据库/重连/性能；检查证据哈希和失败边界 | 不通过放宽阈值、删断言或隐藏 VMDK 失败来“通过” |
| 集成者 | 维护 Issue/PR 关联、Projects 字段、里程碑、文档回填和提交边界 | 不把未验收代码与路线图文档混成同一提交 |

子 Agent 可并行，但必须按 **文件所有权 + RR/RF 节点** 拆分。每个 Agent 开工前先认领 Issue；同一文件同一时间只允许一个实现 Agent 修改。

## 2. Issues：任务契约

### 2.1 何时建 Issue

| 场景 | 模板 | 标题格式 | 关闭条件 |
| --- | --- | --- | --- |
| 逆向轮或逆向缺口 | `逆向轮次` | `[RR-W###][RR-xx] 主题` | 输入/哈希、A/B/C/D、调用链、实现要求、技术路径、依赖、验收夹具与 Obsidian 链接齐全 |
| 正向实现或差距回填 | `正向轮次` | `[RF-W###][RF-xx] 主题` | 关联 RR、实现、精确测试、浏览器/性能/重连证据、差距、文档和 PR 齐全 |
| 可复现的保真缺陷 | `保真差距` | `[GAP][RR-xx/RF-xx] 现象` | 复现证据、原版期望、Web 实际、根因/修复 PR 与回归证据齐全 |
| 单个问题/疑问 | `保真差距` 或讨论 | `[GAP]` / `[QUESTION]` | 有明确结论或关闭原因 |

每个 Issue 只描述一个可独立验收的范围。大任务拆成 `RR-W###A/B/C` 或 `RF-W###A/B/C` 子 Issue，用任务列表关联父 Issue。

### 2.2 必填契约

所有逆向 Issue 必须回答：

1. **项目/模块**：`RR-xx` 与波次。
2. **输入与范围**：文件、表、符号、抓包、日志、工具、SHA-256、未执行操作。
3. **证据等级**：`A/B/C/D`，分开记录事实、推断、未知和缺口。
4. **实现要求**：正向必须实现什么，哪些浏览器/协议/UI 行为必须一致。
5. **技术实现路径**：反编译 → 数据模型/状态机 → 服务端 → 客户端 → 回放/对照测试。
6. **关联性**：依赖哪些 RR，影响哪些 RF/系统。
7. **验收夹具**：固定样本、来源哈希、重放脚本、截图/像素/协议对照。
8. **对正向的影响**：新增要求、需要替换的 `web-replica-temporary`、应拆出的 RF Issue。

所有正向 Issue 必须回答：

1. 关联的 `RR-*`、Issue、证据等级与当前 `Lx`。
2. 实现前/后状态与目标 DoD。
3. 服务端、客户端、数据/迁移的技术路径。
4. 仍保留的临时规则、影响面和替换条件。
5. 测试命令、精确 tests/pass/fail/skip、浏览器/像素/性能/重连产物。
6. 与原始资料逐项对比和未闭合项。
7. Obsidian/报告链接、PR 和 commit。

### 2.3 标签体系

标签是**多维筛选**，不要用一个标签叠加所有含义。

| 维度 | 标签 |
| --- | --- |
| 轨道 | `track:reverse`、`track:forward`、`track:docs` |
| 优先级 | `priority:P0`、`priority:P1`、`priority:P2` |
| 类型 | `kind:roadmap`、`kind:round`、`kind:gap`、`kind:bug`、`kind:decision` |
| 证据 | `evidence:A`、`evidence:B`、`evidence:C`、`evidence:D` |
| 流程状态 | `status:in-progress`、`status:blocked`、`status:needs-browser`、`status:needs-verification` |
| 领域 | `area:entry`、`area:resources-render`、`area:ui-input`、`area:character`、`area:world-map`、`area:movement`、`area:combat-skills`、`area:mobs-economy`、`area:items-growth`、`area:persistence-protocol` |
| 自动化 | `needs:triage`、`sync:project`、`dependencies` |

规则：

- 每个 Issue 至少有 1 个 `track:*`、1 个 `priority:*`、1 个 `kind:*`；实现类至少有 1 个 `area:*`。
- 逆向结论含多种证据时可加多个 `evidence:*`，但正文必须说明每条结论对应哪个等级。
- `status:blocked` 必须写清阻塞项和解除条件；解除后移除标签。
- `needs:triage` 只表示尚未完成分级，不能当作状态字段。

### 2.4 Milestones 与门禁

| Milestone | 收录范围 | 退出条件 |
| --- | --- | --- |
| `G0 · 证据底座` | 路线图、资源覆盖、编号/文档/基线治理 | 来源→资产→消费可审计；编号与提交边界一致 |
| `G1 · 协议与持久化内核` | RR-01/15/16、入口与旧协议、事务/恢复 | 握手/opcode/事务/迁移/恢复证据闭环 |
| `G2 · 客户端旅程 1:1` | RR-03/04、建角/外观/大厅/UI | 登录→名册→建角→3D 大厅→入世→删角→重连并排通过 |
| `G3 · 世界与地图 1:1` | RR-05/06/07/08 | Zone 199 标杆、全图/传送/碰撞/全景/性能达标 |
| `G4 · 战斗与成长 1:1` | RR-09/10/11/12/13 | 黄金公式、技能卡、AI 轨迹、装备/成长事务通过 |
| `G5 · 完整 MMO 与发布` | RR-14/15/16 与发布质量 | 任务/经济/社交/运维/跨平台/长时认证通过 |

Issue 的 Milestone 表示**目标门禁**；Project 的字段表示**当前状态**，二者不要混用。

## 3. Pull Requests：一个可回滚切片

### 3.1 分支与提交

| 类型 | 分支示例 | 标题示例 |
| --- | --- | --- |
| 逆向证据 | `rr/rr-w002c-input-ui-evidence` | `[RR-W002C][RR-03] 补齐键位与窗口调用侧证据` |
| 正向功能 | `rf/rf-w001c-dual-exp-persistence` | `[RF-W001C][RF-13] 收口双经验迁移与重连` |
| 保真修复 | `fix/zone199-collision-overlap` | `[FIX][RF-06] 修复 Zone 199 碰撞缺口` |
| 文档/路线图 | `docs/roadmap-v0-1` | `[DOC] 路线图第一版与 GitHub 协作规范` |

提交粒度：

1. 一个 PR 只对应一个 Issue 或一组必须一起验收的父子任务。
2. 先审 R-055 收口内容，再审 `RF-W001` 候选；两者不得混在同一 PR。
3. 文档、代码、迁移、测试、证据索引尽量在同一功能 PR；路线图更新可独立文档 PR。
4. 禁止把原始客户端/服务端/VMDK、完整未脱敏抓包、凭据、数据库/大型 output 提交到 Git。

### 3.2 PR 必须包含

- 关联 Issue：功能 PR 必须有 `Closes #N`；探索/文档 PR 用 `Refs #N`。
- 版本映射：必须写 `目标版本：vX.Y.Z`；功能/修复 PR 必须写 `变更编号：V###-##`，且编号已映射到该版本的 `release-map.json`。
- `RR/RF` 节点、`evidence:A` 标签与 `原版证据等级：A-确认`；B/C/D 只能列入未闭合差异。
- `原版证据定位`：函数地址/指令、原版文件路径、表行、资源节点、协议字节、抓包或带哈希日志。
- `对照断言`：原版值/Web 值；以及 `与原版对比` 的一致/近似/未确认结论和仍保留的临时规则。
- 实现前/后差距、风险与回滚方案。
- 精确验证命令与计数，包括失败项；外部 VMDK 失败必须保留。
- 浏览器/像素/性能/数据库/重连证据路径与哈希。
- Obsidian 回填清单：`01/03/05/07/08/09/10` 中哪些已更新、哪些不适用。

### 3.3 合并条件

- 至少通过必需检查 `Roadmap, syntax and hygiene`、`Core pure tests` 与 `PR title, issue link and evidence sections`；涉及文档的 PR 必须通过链接检查。
- 必需检查内执行 `verify-release-version.mjs` 与 `verify-pr-metadata.mjs`，确保目标版本、`V###-##`、`release-map.json`、`CHANGELOG.md` 与 Issue/RR/RF 关联一致。
- 非文档/治理 PR 必须通过 `verify-pr-metadata.mjs` 的 A 级证据门禁：缺少 `evidence:A`、精确原版定位、对照断言或差异清单即失败；规则见 [12-证据优先修复门禁.md](12-证据优先修复门禁.md)。
- 涉及 `RF-*` 功能时，关联 Issue 的 DoD 全部满足；未满足项已拆成新 Issue。
- 验证者确认测试与浏览器/性能报告为同一次或明确标注的候选版本。
- 分支保护启用后，不允许绕过必需检查；紧急例外也必须补 Issue 与复验记录。

## 4. Projects：唯一进度看板

### 4.1 看板结构

Project 名称：**Gayax 1:1 Roadmap**（[项目看板](https://github.com/users/reTsubasa/projects/1)，2026-12-17 初始化并关联仓库；当前为 Private）。

| 字段 | 类型 | 选项/说明 |
| --- | --- | --- |
| `Track` | 单选 | `Reverse` / `Forward` / `Ops` |
| `Node` | 单选 | `RR-01…RR-16` / `RF-01…RF-16`（多节点 Issue 以主节点归档，其余节点写入 Issue 标签与证据） |
| `Wave` | 文本 | `RR-W00x` / `RF-W00x`；治理与缺陷可用 `ROADMAP` / `GAP-*` |
| `Priority` | 单选 | `P0` / `P1` / `P2` |
| `Evidence` | 单选 | `A` / `B` / `C` / `D` |
| `Maturity` | 单选 | `L0` / `L1` / `L2` / `L3` / `L4` / `L5` |
| `Status`（内置） | 单选 | `Intake` / `Evidence` / `Ready` / `Implementing` / `Verifying` / `Blocked` / `Accepted` |
| `Target Gate` | 单选 | `G0` / `G1` / `G2` / `G3` / `G4` / `G5` |
| `Owner` | 文本 | 当前责任 Agent/人员标识 |
| `Owner Role` | 文本 | 根集成 / 逆向入口 / 逆向世界 / 逆向玩法 / 正向实现 / 独立验证 |
| `Start Date` | 日期 | 预计或实际开始日期 |
| `Target Date` | 日期 | 目标完成日期 |
| `Evidence Link` | 文本 | 轮次记录 + PR/报告链接 |

### 4.2 推荐视图

| 视图 | 过滤/分组 | 用途 |
| --- | --- | --- |
| `Executive` | 全部开放项，按 `Target Gate` 分组 | 看整体路线图与门禁分布 |
| `Now / Next` | `priority:P0,P1`，按 `Priority` 分组 | 每日/每周选择下一批任务 |
| `Reverse Track` | `Track=Reverse`，按 `Status` 分列 | 从取证到“可转正向”的流转 |
| `Forward Track` | `Track=Forward`，按 `Status` 分列 | 从 Ready 到 Accepted 的实现流转 |
| `Needs Verification` | `status:Verifying` | 安排独立验收 |
| `Blocked` | `status:Blocked` | 集中解除依赖/环境阻塞 |
| `PR Review` | `is:pr is:open` | 检查在审 PR 与关联状态 |
| `Timeline` | 以 `Start Date` / `Target Date` 绘制时间条，按 `Target Gate` 分组 | 周会检查排期、并行冲突与门禁滑移 |

### 4.3 自动流转规则

- Issue 打开：自动加入 Project → `State=Intake`；填完契约后人工/维护者改为 `Evidence` 或 `Ready`。
- 逆向 Issue 完成证据并拆出 RF：`State=Evidence` → 关联正向 Issue 为 `Ready`。
- PR 打开：关联 Issue 改为 `Implementing`/`Verifying`；PR 合并后改为 `Accepted` 并关闭。
- 任意写 `status:blocked`：Project 自动/手动改 `Blocked`，解除后恢复原状态。
- 超过一个迭代未更新的 `Intake/Evidence` 项在周会复核；不自动关闭，除非确认重复/失效。

### 4.4 当前实例

- 看板：[Gayax 1:1 Roadmap](https://github.com/users/reTsubasa/projects/1)，关联 `reTsubasa/gayax`，当前为 Private。
- 字段：内置 `Status`、`Assignees`、`Sub-issues progress`，以及 12 个项目字段 `Track / Node / Wave / Priority / Evidence / Maturity / Target Gate / Owner / Owner Role / Start Date / Target Date / Evidence Link`。
- 当前 Issues：追踪范围已扩至 `#87`；`#1/#31/#43/#75` 已关闭。既有逆向映射 `#32→E86`、`#33→E88`、`#34→E89`、`#35→E90`、`#36→E91`、`#37→E92`、`#38→E93`、`#39→E94`、`#40→E95`、`#41→E96`、`#42→E97`、`#44→E98`、`#46→E99`、`#47→E100`、`#48→E101`、`#49→E102`、`#50→E103`、`#51→E104`、`#52→E105`、`#53→E106`、`#54→E107`、`#55→E108`、`#56→E109`、`#57→E110`、`#58→E111`、`#59→E112`、`#60→E113`、`#61→E114` 继续有效；`#64→E118`、`#65→E119`、`#66→E120`、`#67→E121`、`#68→E122`、`#69→RF-W013`、`#70→RF-W015`、`#71→E123`、`#72→E124`、`#73→E125`、`#74→E126`、`#75→RF-W016`、`#76→RF-W017`、`#77→RF-W018`、`#78→E127`、`#79→RF-W019`、`#80→E128`、`#81→E129`、`#82→RF-W020`、`#83→E130`、`#84→E131`、`#85→E132`、`#86→RF-W021`、`#87→RF-W022`。记分卡现行 **71.31% 交付度 / 46.92% A-only 可实施度**、`A/B/C/D=52/53/12/1`、证据台账 **129 条** / 链路总表 **113 条**、P0 `D-open=0` 但 5 个 P0 模块仍低于 85%（RR-01/06/07/15/16）。E81、E83–E129 均为静态/夹具、离线样本或合成规格证据，E124 另保持 blocked/D；Web 尚未消费，不构成运行态 1:1；Projects 字段仍以本机令牌权限为准。
- 自动流转：`Sync with issue status` 已开启；`Auto-add to project` 已开启，范围为 `reTsubasa/gayax` 的 `is:issue,pr is:open`；`Item added` → `Intake`，`Pull request linked` → `Implementing`，`Item closed` / `Pull request merged` → `Accepted`，`Auto-close issue` 在 `Status=Accepted` 时关闭。
- 视图：`Executive`、`Now / Next`、`Reverse Track`、`Forward Track`、`Needs Verification`、`Blocked`、`PR Review`、`Timeline`。

> [!note] CLI 权限
> 本机 `gh` 登录令牌仍缺少 `read:project`/`project` scope；本次看板通过已登录的 GitHub 网页初始化。后续需要用 `gh` 脚本批量维护 Project 时，仍需项目所有者在终端完成 `gh auth refresh -s project`（会触发 GitHub sudo 二次验证）。

### 4.5 `#14–#18` 与 `#27–#58` 当前候选与回填映射

| Issue | 建议标签 | 关联 RR / RF | 建议状态与验收边界 |
| --- | --- | --- | --- |
| `#14` | `area:input` / `area:movement` / `area:resources-render` | `RR-02/03/05/08`、`RF-03/05/08` | `Verifying`；E68/RR-W006D 已闭合 `spawn+0x56 -> entity+0xfc` 与 20:1，未提交候选接入实际评级 `25/49`、`jump`/`jump_idle`；定向 30/30、Chromium 13/13（预测 6.369/权威 6.38、空时 1.0204s、快照后首帧差 0.475、错误 0）；仍仅 Zone 199/p0001，保留 `g=98` 特殊下降、速度包与 Space 最后生产者边界，不得关闭 |
| `#15` | `area:world-map` / `area:movement` | `RR-05/06/07/08/15`、`RF-05/06/07/08/15` | `Implementing`/`Blocked`；E70/RR-W003D 已接入直接 TOB/GOB `preserve-origin`、源 pivot/elevation 与 NPC terrain resolver，placement contract `95/95`、环境 Chromium `13/13`、Zone 299 `3758 checked/0 unresolved`；静态建筑/平台碰撞已由 RF-W003E（`v0.2.3 / V023-01`，Issue `#30`）落盘为诊断候选 `candidate-diagnostic-index-applied`/`candidate-diagnostic-only`，仍未接入权威移动阻挡；`type4`、LinkMob、巡逻水体 Z 与水面运行时 `0/27` 未闭合，`44/1193/235` 仅为 C 级诊断候选，未提交不得关闭 |
| `#16` | `area:world-map` / `area:ui-input` | `RR-06`、`RF-06` | `Verifying`；主地图 56/56、箭头/播报/Zone 名称 Chromium 候选通过；未提交、未最终验收 |
| `#17` | `area:world-map` / `area:resources-render` | `RR-06/08`、`RF-06/08` | `Verifying`/`Blocked`；接缝 QA 定向 57/57、6 worlds/29 seams/4 坐标/10 shaderChecks、`failures=[]`，但稳定性能与 Zone 299 截图基线仍缺 |
| `#18` | `area:combat-skills` / `area:resources-render` | `RR-08/09`、`RF-08/09` | `Verifying`；定向 25/25，战斗近黑 `0.0012`/压暗 0/火命中 `0.0025`/首反馈 71ms、魔法屏探针通过；320ms 为 Web 可读性时间线，未提交 |
| `#32` | `track:reverse` / `area:persistence-protocol` / `priority:P0` / `evidence:A` / `evidence:B` | `RR-16`、`RF-16` | `Evidence`（只读收口，Issue 未关闭）；E86/C70 **506/506**、三份 JSON 双跑一致；闭合队列/wire、各层有效长度域、128B 握手/Park-Miller/XOR、mux/mux2 路由、`0x8028` 错误帧、burst、snoop、40 构造器与 8 payload schema；`RR-16-U06=B-partial`，40 项外下行构造器、在线握手/登录抓包、动态快照位掩码、跨区握手、序列/重传、294 handler 完整状态机、旧 netd 历史链与 Web 兼容层仍开放；Projects 字段受 `project` scope 阻塞 |
| `#33` | `track:reverse` / `area:world-map` / `priority:P0` / `evidence:B` | `RR-07`、`RF-07` | `Evidence`（只读收口，Issue 未关闭）；E88/C72 **54/54**、双跑一致；闭合 `SpawnGroup.type=8→ObjectSpawn→Object.model→sobject` 权威 join、2,378 条审计/2,376 完整连接/2,370 type-8、runtime `+0x1c/+0x1a`、`0x01b1` 生命周期顺序与 type4/specials 隔离；`RR-07-U06=B-partial`，`E88-R01..R09`、运行态与 Web 消费仍开放；已同步评论并复验 |
| `#34` | `track:reverse` / `area:world-map` / `priority:P0` / `evidence:B` | `RR-06`、`RF-06` | `Evidence`（只读收口，Issue 未关闭）；E89/C73 **342/342**、双份 JSON 双跑一致；闭合 199↔599 票券校验/扣除/无回滚、无服务端计时冷却/在途锁、499/410/safepoint 与静态交接帧；`RR-06-U08=B-partial`，active-zone 刷新、在线重试/DB 写回、客户端 handler、顶部状态门控与运行态采样仍开放；已同步评论并复验 |
| `#35` | `track:reverse` / `area:world-map` / `area:movement` / `priority:P0` / `evidence:B` | `RR-05/07`、`RF-05/07` | `Evidence`（只读收口，Issue 未关闭）；E90/C74 **265/265**、双跑一致；闭合 `world+0xffb4` 静态管理器/`world+0xffbc` 树根、TOB 0x20→record 0x38、半开 AABB、分裂条件、±500 查询/去重、`0x85` 反证与 `nocollision` 预扫描；`RR-05-U07`、`RR-07-U05` 升 `B-partial`，运行态候选、传播时序、动态轨迹与 Web 权威接入仍开放；已同步评论并复验 |
| `#36` | `track:reverse` / `area:world-map` / `area:movement` / `priority:P0` / `evidence:B` | `RR-05`、`RR-07`、`RF-05`、`RF-07` | `Evidence`（静态契约已收口，Issue 保持开放跟踪运行态残余）；E91/C74 **518/518**、双跑一致；闭合 loader→TOB `0x38` 同一记录指针与排序队列、`#ENV`/type7 输入域、budget/full 状态机、cache 命中仍 clone、propagate 路由、节点级 `nocollision` 预扫描、互斥重建与查询根过滤；主 Agent 已发布独立复验评论并加 `evidence:B`；`RR-05-U07`、`RR-07-U05` 维持 `B-partial`，E91-R01..R08 与 Web 权威接入仍开放；标签已核对为 `area:world-map` / `area:movement` / `evidence:B` |
| `#37` | `track:reverse` / `area:persistence-protocol` / `priority:P0` / `evidence:C` | `RR-16`、`RF-16` | `Evidence`（已收口，Issue 开放）；E92/C75 **502/502**，SSH 只读盘点与 `syntheticOnly=true / liveCapture=false` 离线 capture/replay/fuzz，主 Agent 独立双跑复核、8 份产物哈希稳定；`RR-16-U07` 由 `D-open` 升 `C-lead`；真实在线抓包/R01/R08 与端到端回放对拍仍为 D 门禁，Web 未消费 |
| `#38` | `track:reverse` / `area:persistence-protocol` / `priority:P0` / `evidence:C` | `RR-15`、`RF-15` | `Evidence`（已收口，Issue 开放）；E93/C76 **293/293**，SSH CLI 只读盘点与本地镜像复核、22 份运维脚本启停缺口、历史长时日志、`v0.2.4` 发布追溯缺口及 16 项租约故障/256 轮 churn 合成规格，主 Agent 独立双跑复核、7 份产物哈希稳定；`RR-15-U07` 由 `D-open` 升 `C-lead`；实际恢复/PITR/跨区租约原语义/长时故障注入与 soak/部署回滚/单时点快照/运行态端到端仍为 D 门禁，固定 `sleep` 下界不是实测 RTO，合成规格不是原服务实现，Web 未消费且不改变 `v0.2.4` |
| `#39` | `track:reverse` / `area:world-map` / `area:movement` / `priority:P0` / `evidence:C` | `RR-07`、`RF-07` | `Evidence`（静态契约已收口，Issue 保持开放跟踪 `E94-R01..R07`）；E94/C77 **203/203**，只读 `zoned`、Event/对象/LinkMob/巡逻/水体导入与 27 份水面 NIF，5 份产物双跑一致；闭合 `heartbeat → tick_update → door/barrier/castle/event`、Event 11 列/39B 与 32×16B 队列、门 11/屏障 12/机关 5/6/10、1,204 Object/2,378 ObjectSpawn/32,069 SpawnGroup、98 组/313 成员 LinkMob、51/51 `tinfo`、Patrol 1,829 节点/229 路径、RRW007B 水体 43/8 对 Web 22/4（交集 0）、27 水面 NIF/229 shape/10 particle/58,097 顶点/1 morph 静态盘点与相机透明边界；`RR-07-U09` 由 `D-open` 升 `C-lead`，`RR-07` 升至 **68.18%**；Event 0 行/无在线动态录像、door `0x200` 写入源、三个 LinkMob helper caller、水体轴向/fallback、粒子/GrowFade/morph、相机透明排序/深度混合及 Web 消费仍开放；标签口径为 `evidence:C`，本子任务未操作 GitHub |
| `#46` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` | `RR-10`、`RR-02`、`RF-10` | `Evidence`（Issue 开放跟踪 E99-R01..R10）；E99/C82 **1,547/1,547**、5 份 JSON 稳定；闭合 `skill.dat` 65×0x944、3,889 Art、21 个被动 handler、6 个 caller 门控、29 个主动函数与费用/时间/子弹静态合同；`RR-10-U04/U05/U06` 与 `RR-02-U06=B-partial`，Web 尚未消费 |
| `#47` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` | `RR-16-U04`、`RR-12-U07`、`RF-16/12` | `Evidence`（Issue 开放跟踪 `E100-R01..R11`）；E100/C84 **1,031/1,031**、5 份 JSON 双跑及回读一致；闭合 0x30/0xaf/0x58/0x83/0x1b1、三段 tag-table、同步位图、active/modspeed 与重连快照；`RR-16-U04`、`RR-12-U07` 升 `B-partial`；Web 未消费 |
| `#48` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` | `RR-01-U05`、`RR-01-U07`、`RF-01` | `Evidence`（Issue 开放跟踪 E101-R01..R07）；E101/C83 **1,052/1,052**、2 份 JSON 回读一致，提交 `00a44f6`；闭合登录回码/认证键、客户端帧、CertifiedUID/入世、UID/CharID 锁、DeleteList、锁表失败域与换服静态链；`RR-01-U05` 升 `B-partial`、`RR-01=80.56%`，保留真实 DB/网络/UI/端到端残余 |
| `#49` | `track:reverse` / `priority:P1` / `kind:round` / `status:in-progress` | `RR-03-U03/U04/U07`、`RF-03` | `Implementing`；E102 已闭合 47×4 键位/动作表、重绑定、快捷栏与 Jump/Space 静态入口，继续追真实窗口过程、事件队列及服务端 `0x801d/0x8335` 语义；未计入分数 |
| `#50` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:world-map` / `area:movement` / `area:resources-render` | `RR-06-U09`、`RR-07-U08`、`RR-05-U08` | `Evidence`（Issue 开放跟踪 `E103-R01..R07`）；E103/C86 **364/364**、5 份 JSON 双跑及回读一致；闭合 Zone 599 字节级生成、53/51 缺失矩阵、64-slot/37 邻域、服务端 tinfo 与 27 水面 NIF 5 家族；`RR-06-U09`、`RR-07-U08` 升 `B-partial`；Web 未消费 |
| `#51` | `track:reverse` / `priority:P1` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:movement` / `area:combat-skills` / `area:mobs-economy` | `RR-11-U07/U05`、`RR-05`、`RF-11/05` | `Evidence`（Issue 开放跟踪 `E104-R01..R08`）；E104/C87 **1,015/1,015**、5 份 JSON 双跑及回读一致；闭合 3D 范围、攻击距离、仇恨缺陷、20-tick/5,000 队列/A*、巡逻、水域谓词与重生门控；`RR-11-U05/U07` 升 `B-partial`；Web 未消费 |
| `#52` | `track:reverse` / `priority:P1` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` | `RR-04-U06`、`RF-04` | `Needs Verification`；E105 静态合同已计入记分卡，保留 `E105-R01..R12` |
| `#53` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` | `RR-16-U02/U05/U06`、`RF-16` | `Needs Verification`；E106 静态合同已计入记分卡，保留 `E106-R01..R10` |
| `#54` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:world-map` / `area:movement` / `area:resources-render` | `RR-07-U09/U06/U03`、`RR-06` | `Needs Verification`；E107 静态合同已计入记分卡，保留 `E107-R01..R08`，Issue 开放跟踪运行态门 actor、LinkMob 间接调用、live Event/type4、透明/D3D 与 Web 消费残余 |
| `#55` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` | `RR-15-U03/U04/U06/U07`、`RF-15` | `Needs Verification`；E108 静态合同已计入记分卡，保留 `E108-R01..R08`，Issue 开放跟踪动态 DB/租约/审计/恢复残余 |
| `#56` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:movement` / `area:items-growth` / `area:persistence-protocol` / `area:combat-skills` | `RR-16-U04/U02/U05`、`RR-09/10/12` | `Needs Verification`；E109 静态合同已计入记分卡，保留 `E109-R01..R10`，Issue 开放跟踪运行态、客户端 UI/动画/音效与 Web 消费残余 |
| `#57` | `track:reverse` / `priority:P0` / `kind:round` / `status:in-progress` / `area:world-map` / `area:movement` | `RR-06-U08/U09`、`RF-06` | `Implementing`；E110 聚焦 raw producer/ring、重连/fallback、64-slot 与 `has_tinfo` 跨区清零；未计入分数 |
| `#58` | `track:reverse` / `priority:P0` / `kind:round` / `status:in-progress` / `area:entry` / `area:ui-input` / `area:persistence-protocol` | `RR-01-U05/U07`、`RF-01` | `Implementing`；E111 聚焦客户端登录/选服/名册/建角/删角/入世失败状态机与 mux 重排静态链；未计入分数 |
| `#59` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:world-map` / `area:resources-render` / `area:movement` | `RR-07-U09/U06/U03` | `Needs Verification`；E112/C98 **1,720/1,720** 静态合同已收口，闭合 202 个 `NiSortAdjustNode`、BPlay→scene→camera 桥、`NiDX8Renderer`/D3D8 队列资源边界、客户端唯一 `0x8002` producer、door `0x200`/`>9s`、LinkMob 调用闭包与 Event/type4/join/specials 重算；维持 `RR-07-U09=C-lead`、`U06/U03=B-partial`，保留 `E112-R01..R18`，Issue 开放跟踪运行态/pixel 残余 |
| `#69` | `track:forward` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:combat-skills` / `area:ui-input` / `area:persistence-protocol` | `RR-09`、`RR-10`、`RR-11` | `Needs Verification`；RF-W013 已归档并映射 `v0.3.0 / V030-01`：E99 9/9、E84 14/14、combat-art 11/11、四文件 56/56、完整集成 4/4、E84 227/227；接入 17 行直伤白名单、费用/时距/距离/朝向/武器、防御/直伤与未决效果零副作用门禁；后续 `#87→RF-W022` 接续运行时残余 |
| `#71` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:world-map` / `area:resources-render` | `RR-06`、`RR-07`、`RF-06/07` | `Needs Verification`（保持开放跟踪 `E123-R01..R07`）；E123 提交 `dfd6e05`，独立验收 **1,167/1,167**、5/5 回读、双写哈希一致；闭合 7 项 uidata PNG、主/节流地图路由与 EP/ES 错配、NuCtrMap/MapFrame/Minimap/UseMinimapExt、location 47 条/严格半径/半开回退、bit0 公告与消息 `0x1a` |
| `#72` | `track:reverse` / `priority:P0` / `evidence:D` / `status:blocked` / `area:world-map` / `area:persistence-protocol` | `RR-06`、`RR-07` | `Blocked`；E124 固化 E122 的 55 行 ZoneData/split 静态证据（3,323/3,323、6/6 回读），运行态 SSH 8,102 ms 超时，明确 `blocked/D` 且不声明运行态 1:1；环境恢复前不得重试写库或启停原服务 |
| `#73` | `track:reverse` / `priority:P1` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:combat-skills` / `area:items-growth` / `area:persistence-protocol` | `RR-11`、`RR-09`、`RR-16` | `Needs Verification`；E125 静态闭环已独立验收（183/183、5/5、双写一致），闭合 `spawn_battle_cast`、BadArt/FullResist 与 DoBadCast queue；保留 `E125-R01..R07` 运行态残余 |
| `#74` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:resources-render` / `area:world-map` | `RR-06`、`RR-07`、`RF-06/07` | `Needs Verification`；E126 已独立验收（784/784、6/6 回读、双写一致），闭合 7 项 uidata PNG、双路径五区路由、投影/标记/tier、UseMinimapExt 身份链与 location 字段/半径回退；保留 `E126-R01..R08` 运行态/语义残余 |
| `#75` | `track:forward` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `area:resources-render` / `area:world-map` | `RF-06`、`RF-07` | `Accepted`（已关闭）；RF-W016 双层地区权威模型在 `93c3745` 落地，独立验收 `10/10 + 5/5 + 23/23 + 6/6`；500/420/active17 权威接线已完成，renderer 切换明确移交 `#77`，不把基础模型完成写成地图整体 1:1 |
| `#76` | `track:forward` / `priority:P1` / `kind:round` / `evidence:B` / `status:needs-verification` / `area:ui-input` / `area:movement` | `RF-03`、`RF-05` | `Needs Verification`（保持开放跟踪残余）；RF-W017 提交 `5028e5b`，独立验收 **43/43**、真实 Chromium `passed`，报告 SHA-256 `e27ae243ed2c34e9c806eba4e1c7292c0f4c4bb2e4050c7fe09a26878237cbfd`；无生产代码修改，显式保留高 RTT 预测纠正、`>500 ms` 丢补步、`>250 ms` 预测夹取、相机拖动 40/s 限流、动画步频/坡面/转向/buff 链边界 |
| `#77` | `track:forward` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:resources-render` / `area:world-map` | `RF-06`、`RF-07` | `Needs Verification`；RF-W018 已归档 `6b08fe2` + `d97f60d`（`v0.2.7 / V027-01`），独立验收 7/7、82/82、确定性 8/8、Chromium 2/2；499 切为 canonical 11 层、410 standalone、无 420；开放跟踪 `RF-W018-R01..R09` |
| `#78` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:world-map` / `area:ui-input` / `area:resources-render` | `RR-06`、`RR-07`、`RF-06/07` | `Needs Verification`；E127 已独立验收（518/518、5/5 回读、双写一致），闭合 `MinDirection` 生命周期、玩家朝向→方向箭头旋转/贴图/状态、地图当前位置/目标/传送门标记投影；保留 `E127-R01..R11` 运行态/视觉残余 |
| `#79` | `track:forward` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:world-map` / `area:resources-render` / `area:movement` | `RF-06`、`RF-09` | `Needs Verification`（保持开放跟踪 `W019-R01..R22`）；RF-W019 审计-only 已独立验收：10/10、24/24、manifest 双写一致、22 residuals、整体未通过；确认 `base410.png` runtime SHA-256 63 字符漂移，水体/Portal/CreateLocation/票券冷却/120↔199 等仍开放 |
| `#82` | `track:forward` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:world-map` / `area:movement` / `area:resources-render` / `dependencies` | `RF-06`、`RF-09` | `Needs Verification`；RF-W020 已独立验收并映射 `v0.2.8 / V028-01`：59/59 合同、8/8 专项、7/7 travel/content、6/6 portal-gates、E89 342/342、E116 304/304；闭合 type-2 票券、无 1500ms 冷却、translocate 在途锁、safepoint、active17 split、499↔410 出口带与 base410 SHA，保留 `RF-W020-R01..R06` |
| `#80` | `track:reverse` / `priority:P1` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:combat-skills` / `area:items-growth` / `area:persistence-protocol` | `RR-11`、`RR-09`、`RR-16` | `Needs Verification`；E128 已独立验收（275/275、5/5 回读、双写一致），闭合伤害回写、HP/MP/SP、死亡/尸体/重生、技能成本与 8 类封包/队列，纠正 9 项旧读；保留 `E128-R01..R09` 运行态/消费残余 |
| `#81` | `track:reverse` / `priority:P0` / `kind:round` / `evidence:B` / `status:needs-verification` / `status:needs-browser` / `area:world-map` / `area:resources-render` / `area:ui-input` | `RR-06`、`RR-07`、`RF-06/07` | `Needs Verification`；E129 已独立验收（364/364、6/6 回读、双写一致），闭合 `MapWindow`/`Minimap` world-switch 生命周期、tier 写者/语义/OOB、`UseMinimapExt` 生产与视觉字段、`noImageBand` 未初始化宽高及经典/W018 双轨边界；保留 `E129-R01..R06` |
| `#83` | `track:reverse` / `priority:P0` / `kind:round` / `status:in-progress` / `area:world-map` / `area:ui-input` / `area:combat-skills` / `area:persistence-protocol` | `RR-06`、`RR-07`、`RR-16` | `Implementing`；E130 聚焦客户端键盘/鼠标输入映射、技能快捷键/快捷栏槽位、鼠标目标/地面、按下/抬起/重复门控与输入到技能/协议派发静态合同；只读、只改新报告/verifier/output，不触碰其他槽位或产品源码 |
| `#84` | `track:reverse` / `priority:P0` / `kind:round` / `status:in-progress` / `area:world-map` / `area:movement` / `area:resources-render` | `RR-06`、`RR-07`、`RF-06/07` | `Implementing`；E131 聚焦 `W019-R03/R04/R05/R16/R18` 的场景组装、实例变换、接地与室内接线残余；只读取证并输出合同/夹具/残余，不触碰 E132 文件 |
| `#85` | `track:reverse` / `priority:P0` / `kind:round` / `status:in-progress` / `area:world-map` / `area:resources-render` | `RR-06`、`RR-07`、`RF-06/07` | `Implementing`；E132 聚焦 `W019-R01/R02/R11/R12/R13/R15/R17` 的 Zone 身份、几何与数据完整性残余；只读取证并输出合同/夹具/残余，与 E131 场景运行时边界隔离 |
| `#86` | `track:forward` / `priority:P0` / `kind:round` / `status:in-progress` / `area:world-map` / `area:movement` / `area:resources-render` | `RF-06`、`RF-09` | `Implementing`；RF-W021 迁移 W019/W016/W011 旧地图 QA 断言到 RF-W020 现行票券、出口带与 base410 SHA 合同，输出 old→new 差异矩阵；禁止弱化断言或修改并行产品文件 |
| `#87` | `track:forward` / `priority:P0` / `kind:round` / `status:in-progress` / `area:combat-skills` / `area:ui-input` / `area:persistence-protocol` | `RF-09`、`RF-10`、`RF-11` | `Implementing`；RF-W022 接续 W013/E128：显式 Art 透传、pending→cast_body→cleanup、MP→SP 扣减与持久化、ArtID 冷却、失败不退款及零伤害/未命中保护；未闭合分支保留 residual |

- `#27` 为逆向交付度 80% 与记分卡总追踪；`#28–#31` 绑定 E79、E80、RF-W003E 与 E82；`#32–#42/#44/#46–#61` 为既有静态收口映射；`#64–#68` 为 E118–E122，`#69–#70` 为 RF-W013/RF-W015，`#71→E123`、`#72–#74` 为 E124/E125/E126，`#75` 为已关闭的 RF-W016，`#76–#77` 为 RF-W017/RF-W018，`#78→E127`，`#79→RF-W019`，`#80→E128`，`#81→E129`，`#82→RF-W020`，`#83→E130`，`#84→E131`，`#85→E132`，`#86→RF-W021`，`#87→RF-W022`，`#62/#63` 保留为未执行排队计划。现行记分卡 **71.31% / 46.92% A-only**、`A/B/C/D=52/53/12/1`、证据 **129** / 链路 **113**、P0 `D-open=0` 但 5 个 P0 模块仍低于 85%，未达到 80%。

## 5. 版本与变更追溯

### 5.1 SemVer 规则与单一事实来源

`gayax-web/docs/VERSIONING.md` 采用 SemVer `MAJOR.MINOR.PATCH`：

- `MAJOR`：达到新的原版完整度里程碑，或出现不兼容的协议/存档变更；
- 新增可验证能力/系统切片：升 `MINOR`；
- 缺陷、性能、资源修订、QA 加固及无能力新增的文档/治理修正：升 `PATCH`；
- 只有 1:1 内容完整且通过严格门禁后才允许进入 `1.0.0`；当前公开基线 `v0.2.5` 明示仍在复刻过程中。

| 用途 | 文件/接口 | 约束 |
| --- | --- | --- |
| 当前运行版本 | `gayax-web/package.json` 的 `version` | 必须是 `MAJOR.MINOR.PATCH` |
| 版本→变更机器映射 | `gayax-web/release-map.json` | `current` 与 `package.json` 一致；每个变更使用 `V###-##` |
| 发布说明 | `gayax-web/CHANGELOG.md` | 每个 release 必须有 `## [X.Y.Z]` 章节 |
| 运行态查询 | `GET /api/version`；`GET /api/health` 的 `version` | 返回当前运行版本，不依赖静态文档猜测 |
| 界面显示 | 右下角 `#appVersion` | 从 `/api/version` 读取版本号 |

### 5.2 当前 `v0.2.5` 与前序版本变更映射

`release-map.json` 当前声明 `0.1.0`、`0.2.0`、`0.2.1`、`0.2.2`、`0.2.3`、`0.2.4` 与 `0.2.5` 七次 release。当前公开 `v0.2.5` 对应 Issue `#43`（已关闭）与 PR `#45`，包含：

- `V025-01`：将 `/workbench` 收回数据与资源归档界面，移除旧 2D 世界入口并统一跳转正式 3D 游戏，清理用户可见工程元话语并加强文案隔离回归；
- `V025-02`：恢复 E93 历史版本回放校验并固定 `v0.2.4` 输入身份，在隔离临时目录复跑；
- `V025-03`：将 131 条 `model.dat` 攻击/受击范围派生表内置到公开源码，解除干净检出对未入库导入目录的依赖。

上一版本 `v0.2.4` 对应 E82/C66 与 Issue `#31`，包含：

- `V024-01`：清除玩家端残留的“服务器、地形切片、映射暂不可用”等工程术语，封堵接口错误原样上屏与场景解码异常泄漏，改为游戏内提示并扩展玩家文案隔离回归。

上一版本 `v0.2.3` 对应 RF-W003E 与 Issue `#30`，消费 E76/E77：

- `V023-01`：区分 `m_bAppCulled` 与 `m_ePropagate`，按 `propagate=4`/`nocollision→4` 跳过，并在 `scene-collision` 诊断查询中应用 ±500 客户端单位空间候选窗口；不接入权威移动阻挡。

更早版本 `v0.2.2` 包含：

- `V022-01`：地形高度采样、公开 patchGrid、G3TP 分块与 GPU 网格统一为 `mapWidth/width`、`mapHeight/height`，恢复 Zone 199 `7.8125` 区间步长与 `500×500` 分块。

上一版本 `v0.2.1` 包含：

- `V021-01`：玩家客户端清除“原版”、证据边界、调试编号与工程化状态文案；工作台和 API 证据保留；
- `V021-02`：统一物品 Card 去 `Item #编号` 与“原表数量”，改为玩家可读分类与商店库存。

上一版本 `v0.2.0` 包含：

- `V020-01`：统一 30 张地图 Y-down、主地图箭头与地图方向 QA；
- `V020-02`：背包图标网格、角色纸娃娃装备映射与统一物品 Card；
- `V020-03`：建筑 pivot/elevation 与 NPC terrain resolver；
- `V020-04`：移动/跳跃物理与高处下落快照校正；
- `V020-05`：界面版本号与 feature/bugfix 版本追溯门禁。
- `V020-06`：行为 PR 的 A 级原版证据定位、对照断言与临时规则硬门禁。
- `V020-07`：RR-W006F 当前支撑采样与严格落地边界。

边界：`V025-01..03` 与 `V024-01` 属于玩家界面、入口、历史回放与干净检出治理，不构成新逆向结论，也不等于原版 UI 逐屏 1:1；`V023-01` 保持诊断候选权限，不接入权威移动阻挡。E81、E83–E104（除在研 E102/E105）均已收口并计入记分卡，但均不占用产品版本或 `V###-##` 映射，Web 尚未消费；现行 **69.80% / 46.92% A-only**、`A/B/C/D=52/46/16/4`、P0 `D-open=0` 但 5 个 P0 模块仍低于 85%，未达到 80%。E104=`#51` 保留实服范围/路径/巡逻/重生轨迹、rail、动态 blocker、水面运行态与 Web 接入残余；E100=`#47` 保留 0x83 producer、22..31 槽、视觉音频、持久化与 Web 消费残余；E103=`#50` 保留真实 slot/pending、fallback、has_tinfo 清零、Y+10 生成器与水面接线残余；E101=`#48` 保留真实 DB/MyISAM、mux 竞争、完整 UI、多终端换服与 Web 接入残余；E99=`#46` 保留运行态视觉音频、技能经验/DB 与 Web 消费；E97/E98=`#42/#44` 保留在线交接、NIF 运行态与像素；E94/E95/E96 保留动态场景、handler 状态机与真实持久化故障边界。公开基线为 `v0.2.5 / V025-01+V025-02+V025-03`，不代表 `1.0.0`。

### 5.3 Issue、PR 与 CI 门禁

1. Feature/Bugfix Issue 写明 `目标版本：vX.Y.Z` 与 `变更编号：V###-##`；文档/治理 Issue 可省略变更编号，但仍需版本映射。
2. 新功能至少升 `MINOR`，缺陷修复升 `PATCH`；同一功能 PR 同时更新 `CHANGELOG.md` 与 `release-map.json`；新缺陷若改变已发布行为，必须升 `PATCH` 并分配新的 `V###-##`，禁止复用已发布编号。
3. `.github/scripts/verify-release-version.mjs` 检查 `package.json`、`release-map.json`、`CHANGELOG.md` 三方一致、SemVer 格式、日期/标题/变更字段和编号唯一性。
4. `.github/scripts/verify-pr-metadata.mjs` 检查标题格式、`目标版本`、功能 PR 的 `变更编号` 映射、Issue 关联、RR/RF 节点、必需章节、`evidence:A`、原版证据定位、对照断言、对比字段与临时规则章节；`pr-contract.test.js` 以 6 个正反例防止门禁退化。
5. `roadmap-quality.yml` 在 PR、push 与手工触发时运行版本校验；`pr-contract.yml` 在 PR 打开/编辑/同步/标签变化时运行元数据校验。
6. 版本号、变更编号、测试报告哈希与拆分提交必须一起进入 PR；未提交候选不得宣称已发布。

当前本地验证：`verify-release-version.mjs` 通过 `v0.2.5 (7 releases)`；`verify-roadmap.mjs` 通过 17 个前门文档、16 个 RR/RF 节点、任务复选框与 15 个核心测试；`verify-reverse-score.mjs` 通过 **69.80% / 46.92% A-only**、118 单元、16 模块；`verify-repo-hygiene.mjs` 通过且无受限路径。公开干净检出核心测试 **116/116**；最近完整 Node 基线仍为 E82/`v0.2.4` 的 **690/688/2**（`jump-server.test.js:373` 浮点边界与外部 VMDK `1887 !== 1909`），不得写全绿。

## 6. Actions：自动化门禁

### 6.1 已设计的检查

| Workflow | 触发 | 作用 | 不做什么 |
| --- | --- | --- | --- |
| `roadmap-quality.yml` | PR、push 到默认分支、手工触发 | 运行 `verify-roadmap.mjs` 与 `verify-release-version.mjs` 校验双轨文档、链接/编号、SemVer 三方映射；检查 JS 语法；防止把外部资源、数据库、大文件纳入 Git；运行不依赖原资源的 61 个核心纯函数测试 | 不执行依赖 `imports/`、原客户端、VMDK 或 Chromium 的完整验收 |
| `pr-contract.yml` | PR 打开/编辑/同步/重开/标签变化 | 运行 `verify-pr-metadata.mjs`，校验标题/Issue、RR/RF、目标版本、`V###-##` 映射、A 级原版定位、固定对照断言、临时规则与差异清单 | 不替代人工/验收 Agent 审阅证据内容是否真实 |

全量 Node、资源哈希、浏览器像素、数据库迁移与性能报告仍由本地或未来带受控资源的自托管 Runner 执行；记录必须进入 PR，并区分：

1. 代码/逻辑通过；
2. 外部资源缺失或 VMDK 漂移失败；
3. 浏览器/性能失败；
4. 尚未执行。

### 6.2 允许合入的核心测试

当前公开仓库不包含 `gayax-web/imports/`、原客户端/服务端与 VMDK。Actions 只运行可在干净检出中复现的纯函数集合（清单见 `.github/scripts/core-tests.txt`），其余测试要求在 PR 中附本地/受控环境结果。任何测试被移出核心集合，都必须在 PR 说明原因和替代证据。

## 7. 工作循环与节奏

### 7.1 单轮闭环

```text
认领/创建 Issue（写目标版本/变更编号）→ 认领 Project 字段 → 建立分支 → 取证或实现
  → 定向验证 → 更新 release-map/CHANGELOG/轮次/Obsidian/09/10 → 开 PR
  → Actions + 独立验证 → 合并 → 关闭 Issue → Projects=Accepted
```

### 7.2 双轨节奏

1. **逆向轨持续推进**：每周至少一个可实现的 `RR-W###` 子波次；产出必须能被正向引用，不能只给“继续研究”。
2. **正向轨按依赖领取**：只领取有 `RR` 证据、路径和 DoD 的 `Ready` 任务；只有 P0 基线止血例外。
3. **验证独立于实现**：实现 Agent 不自我批准；浏览器/像素/性能报告由验证角色复跑或审核。
4. **每周路线图对齐**：更新 `09` 进度、`10` Tasklist/甘特图、Projects 与 Milestones；清理或重新排序 P0。
5. **每轮必须提交**：小步 commit + PR，说明 `RR/RF`、证据、临时规则和失败项；不积压多个未验证主题。
6. **版本必须可追溯**：每个 feature/bugfix 都有 Issue 目标版本、PR `V###-##`、release-map 映射、CHANGELOG 条目、测试与证据哈希；`1.0.0` 仅由 G2–G5 全量门禁批准。

## 8. 当前初始化清单

- [x] 创建公开仓库 `reTsubasa/gayax`。
- [x] 推送脱敏 R-054 内容快照作为公开根提交并建立 `master`；旧本地历史不进入公开远端。
- [x] 同步双轨标签与 G0–G5 Milestones。
- [x] 创建路线图、基线、性能 GAP 与 RR/RF 首批 9 个 Seed Issues（`#1–#9`）。
- [x] 创建本轮 `#14–#18` Issues 并关联 RR-W006/E64、地形碰撞、Zone 主地图、接缝 QA 与命中特效复验。
- [x] 首轮 `Roadmap, syntax and hygiene` 与 `Core pure tests` 在 `master` 通过。
- [x] 创建 Projects v2 看板 `Gayax 1:1 Roadmap`，配置字段、八个视图，并回填首批 9 个任务。
- [x] 启用 `master` 分支保护与三项必需检查；强制线性历史、禁止管理员绕过、强推与删除。
- [x] 启用“新 Issue/PR 自动加入 Project”、状态同步与关闭/合并自动流转。
- [x] 为 `#14–#18` 补齐交接评论与 G3/G4 相关标签，写明未提交候选、证据哈希与未闭合边界。
- [x] 在工作树落盘 `v0.2.0`、`release-map.json`、`CHANGELOG.md`、`/api/version`、`#appVersion`、`verify-release-version.mjs` 与 `verify-pr-metadata.mjs` 门禁，并完成本地版本/模拟 PR 校验。
- [x] 落盘 `V020-06` 证据优先门禁：行为 PR 缺少 `evidence:A`、精确原版定位、对照断言或差异清单即拒绝；新增正反例 6/6。
- [x] 在工作树升级至 `v0.2.1` 并落盘 `V021-01..02`：玩家文案隔离、统一物品 Card 去调试信息，入口 Chromium 18/18、版本徽标与 `v0.2.1 (3 releases)` 校验通过。
- [x] 在工作树升级至 `v0.2.2` 并落盘 `V022-01`：五处地形网格与分块边界修复、双黄金样本 `<1e-9`、地形/切片/渲染 50/50、认证 API 1/1、版本徽标与 `v0.2.2 (4 releases)` 校验通过。
- [x] 将 `v0.2.0/v0.2.1/v0.2.2/v0.2.3/v0.2.4/v0.2.5`、`V020-01..07`、`V021-01..02`、`V022-01`、`V023-01`、`V024-01`、`V025-01..03`、相关测试报告哈希与版本映射纳入公开 `master=b8ba678`；PR `#45` 已合并、Issue `#43` 已关闭。
- [x] 完成 E86/C70 文档整合与记分卡复算（当时为 **64.96% / 46.92%**、`A/B/C/D=52/29/29/8`、P0 `D-open=4`）；该子任务仅修改仓库文档，未操作 GitHub Issue/PR/Projects/标签，当时 E87/E88 仍为在研。
- [x] 完成 E87/C71 文档整合与记分卡复算（**65.41% / 46.92%**、`A/B/C/D=52/30/29/7`、P0 `D-open=3`）；该子任务仅修改仓库文档，未操作 GitHub Issue/PR/Projects/标签，E88 仍在研。
- [x] 完成 E88/C72、E89/C73、E90/C74 文档整合与记分卡复算（**66.23% / 46.92%**、`A/B/C/D=52/33/26/7`、P0 `D-open=3`、6 个 P0 模块低于 85%）；仅修改仓库文档，未操作 GitHub；`#33/#34/#35` 已由主 Agent 同步评论并复验，`#36=E91`、`#37=E92` 在研。
- [ ] 在补齐 `project` scope 后，把 `#14–#18/#27–#52` 回填 Track/Node/Wave/Priority/Evidence/Maturity/Target Gate/Owner/日期/Evidence Link 字段。
- [x] 完成 E88/E89/E90 的 GitHub 台账映射与评论复验：`#33↔E88`、`#34↔E89`、`#35↔E90` 已同步并复验，E83 映射 `#8`、E84 映射 `#7`、E86 对应 `#32`，E81/E85/E87 无独立 Issue；E91/E92 登记为 `#36/#37`，随后 E92 在下一项收口；E93 登记为 `#38`；Projects 字段仍归上条 `project` scope 待办。
- [x] 完成 E92/C75 文档整合与记分卡复算（**66.44% / 46.92%**、`A/B/C/D=52/33/27/6`、P0 `D-open=2`）；仅修改仓库文档，未操作 GitHub；E92=`#37` 已收口，`RR-16-U07` 升 `C-lead`、RR-16 模块 **56.58%**，明确 SSH 只读、`syntheticOnly=true`、`liveCapture=false`、R01/R08 的 D 门禁；E91=`#36` 在研。
- [x] 完成 E93/C76 文档整合与记分卡复算（**66.65% / 46.92%**、`A/B/C/D=52/33/28/5`、P0 `D-open=1` 仅 RR-07）；仅修改仓库文档，未操作 GitHub；E93=`#38` 已收口，`RR-15-U07` 升 `C-lead`、RR-15 模块 **60.53%**，明确 SSH CLI 只读盘点、本地镜像、22 份运维脚本启停缺口、历史长时日志、发布追溯缺口与合成租约规格；实际恢复/PITR/跨区租约原语义/长时故障注入与 soak/部署回滚/单时点快照/运行态端到端仍为 D 门禁；固定 `sleep` 下界不是实测 RTO、合成夹具不是原服务实现、E93 不改变 `v0.2.4` 且 Web 未消费；E91=`#36` 在研。
- [x] 完成 E91/C74 文档整合与 E90 残余校正（**66.65% / 46.92%**、`A/B/C/D=52/33/28/5`、P0 `D-open=1` 仅 RR-07）；仅修改仓库文档，未操作 GitHub；E91=`#36` 已收口静态契约（**518/518**、42 函数、227 锚点、13 组/16 项夹具、双跑一致），主 Agent 已发布独立复验评论并加 `evidence:B`，Issue 保持开放跟踪 E91-R01..R08；`RR-05-U07`、`RR-07-U05` 维持 `B-partial`，E90-R01 已闭合，bit7/E90-R04/R05/R06/R07 与 Web 权威接入仍开放。
- [x] 完成 E94/C77 文档整合与记分卡复算（**66.84% / 46.92%**、`A/B/C/D=52/33/29/4`、P0 `D-open=0`、6 个 P0 模块仍低于 85%、`RR-07` **68.18%**）；仅修改仓库文档，未操作 GitHub；E94=`#39` 收口动态对象/门机关/Event 队列/LinkMob/巡逻水体/水面控制器与相机边界静态契约（**203/203**、5 份产物双跑稳定），Issue 保持开放跟踪 E94-R01..R07，记录标签口径 `track:reverse` / `area:world-map` / `area:movement` / `priority:P0` / `evidence:C`；E94 仅静态/夹具证据，Web 尚未消费且不改变 `v0.2.4`。
- [x] 完成 E101/C83 文档与 GitHub 对齐（**68.71% / 46.92%**、`A/B/C/D=52/40/22/4`、证据 **100** / 链路 **84**、`RR-01=80.56%`）；提交 `00a44f6`，Issue `#48` 已发布独立复验评论并更新标签；E100=`#47`、E102=`#49`、E103=`#50` 持续在研。
- [x] 完成 E100/C84 与 E103/C86 文档与 GitHub 对齐（**69.44% / 46.92%**、`A/B/C/D=52/44/18/4`、证据 **102** / 链路 **86**）；`RR-16-U04`、`RR-12-U07`、`RR-06-U09`、`RR-07-U08` 升 `B-partial`；Issue `#47/#50` 保持开放并更新为静态合同复验状态；E102=`#49`、E104=`#51`、E105=`#52` 三槽在研。
- [x] 完成 E104/C87 文档与 GitHub 对齐（**69.80% / 46.92%**、`A/B/C/D=52/46/16/4`、证据 **103** / 链路 **87**、`RR-11=73.68%`）；`RR-11-U05/U07` 升 `B-partial`；Issue `#51` 已发布独立复验评论并更新为 `evidence:B` / `status:needs-verification` / `status:needs-browser`；E102=`#49`、E105=`#52` 继续在研。
- [ ] 如需完全用 `gh` 脚本维护 Projects，由项目所有者补齐 `project` scope；不影响看板日常使用。

## 9. 版本记录

| 版本 | 日期 | 变更 |
| --- | --- | --- |
| `0.48` | 2026-12-20 | 发布 RF-W062 / `v0.5.8 / V081-01`（`b352363`，PID `137800`），归档 E182（`22787ee`）并回填 Issue `#178/#179`；新建 Issue `#184→RF-W065`、`#185→E185`，五槽保持 E184/E183/E185 + RF-W064/RF-W065；共享台账更新为 **167 / 151**。 |
| `0.47` | 2026-12-20 | 归档 RF-W063（提交 `b565c37`，Issue `#180`）：专项 **7/7**、`--verify` 零偏差、5 个真实 Chromium/WebGL 机位，保持 `FAIL / C`、产品零改动、Issue blocked；推送 `b565c37`；新建 Issue `#183` 并将释放槽派给 RF-W064（`portal_1` 静态资产管线与四 direct 门绑定），五槽保持 3 逆向 + 2 正向。 |
| `0.44` | 2026-12-20 | E179 独立复验并归档 `238f131`，Issue `#174` 回填 **95/95**、**11/11**、六文件 exact-set、七项残余与 9/6 模型缺口，更新 `evidence:B` 并移除 `status:in-progress`；新建 Issue `#177` 并将释放槽派给 E181（round 167）；PR `#144` 已解除草稿，E179 推送后的三项检查通过。 |
| `0.43` | 2026-12-20 | E178 独立复验并归档 `4199567`，Issue `#173` 回填 **301/301**、**8/8**、五文件 exact-set、九项残余与 `B-partial` 边界，标签移除 `status:in-progress` 并更新 `evidence:B`；PR `#144` 三项检查通过，Issue `#164` 回填 v0.5.6 最终 PASS；新建 Issue `#175` 跟踪 RF-W061 背包回归、Issue `#176` 跟踪 E180 战斗范围/伤害/HP 数值补证，五槽恢复满编 3 逆向 + 2 正向。 |
| `0.42` | 2026-12-20 | 同步 `v0.5.3`–`v0.5.6` 发布链至 PR `#144`、Issue `#164` 与本次新会话总控：v0.5.6 RF-W058 真实 Chromium 17/17 Zone、16/16 断言、诊断全零，PID `104308→40072`，SQLite 备份 `integrity_check=ok`；记录五槽固定为 3 逆向 + 2 正向与轮次号分配 W058=160、E178=161、E165=162、E179=163、W060=164、W061=165。 |
| `0.41` | 2026-12-20 | 同步 `v0.5.2 / V075-01`（E169 ZPID 落点与 `tinfo` 整体回退）至 `#162` 与草稿 PR `#144`，在线 PID `59608→84452`、`/api/version` 与 `/api/health` 均为 `0.5.2`；累计版本、验证、SQLite 备份和已撤回的相机 culling 旧口径在 PR 正文中修正。记分卡保持 **71.51% / 46.92% A-only**、161 证据 / 145 链路；固定五槽为 3 逆向 + 2 正向，E170/E171/建筑矩阵证据在独立槽位继续推进。 |
| `0.40` | 2026-12-19 | RF-W013 独立验收归档并映射 `v0.3.0 / V030-01`，`#69` 切待验证/待浏览器；新建 `#87→RF-W022` 接续 Art 透传、施法生命周期、SP 持久化与零伤害保护；地图 `#86 RF-W021` 与 E130/E131/E132 并行，地图保持最高优先级。 |
| `0.39` | 2026-12-19 | RF-W020 独立验收归档并映射 `v0.2.8 / V028-01`（59/59、8/8、7/7、6/6、E89 342/342、E116 304/304），`#82` 切待验证/待浏览器并保留 `RF-W020-R01..R06`；新建 `#86→RF-W021` 承接地图 QA 基线迁移；记录 RF-W013 独立验收通过待下一功能版本集成，地图保持最高优先级。 |
| `0.38` | 2026-12-18 | E127/E128/E129 独立验收归档并回填 `E127/C112`、`E128/C111`、`E129/C113`，证据 **129** / 链路 **113**；`#78/#80/#81` 切为 `evidence:B / status:needs-verification / status:needs-browser` 并保留各自 residuals；新建 `#84→E131`（场景组装/变换/接地/室内接线）与 `#85→E132`（Zone 身份/几何/数据完整性），当前五槽对齐为 3 逆向 E130/E131/E132 + 2 正向 RF-W013/RF-W020，地图最高优先级。 |
| `0.37` | 2026-12-18 | E128 独立验收归档并回填 `E128/C111`（275/275、5/5 回读、双写一致），证据 **127** / 链路 **111**；`#80` 切 `evidence:B / status:needs-verification / status:needs-browser` 并保留 `E128-R01..R09`；新建 `#83→E130` 并切为 `status:in-progress`，补回第三逆向槽，聚焦输入映射、技能快捷键与协议派发；地图任务保持最高优先级。 |
| `0.36` | 2026-12-18 | `#82→RF-W020` 已由 `forward_map_remediation` 在第 84 轮接手并切为 `status:in-progress`；固定 `travel-network/realtime/worlds/map-zone-authority` 所有权，W013/E127–E129 文件隔离，验收后由 root 决定 `v0.2.8 / V028-01` 与共享索引回填。 |
| `0.35` | 2026-12-18 | RF-W019 独立验收归档（审计-only）：10/10、24/24、双写一致、22 residuals、整体保真未通过；`#79` 切 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放跟踪 `W019-R01..R22`；新建 `#82→RF-W020` 排队修复 `base410.png` 权威漂移与 E89/E116 传送票券运行时合同。 |
| `0.34` | 2026-12-18 | E126 独立验收归档并回填 `E126/C110`（784/784、6/6 回读、双写一致），证据 **126** / 链路 **110**；`#74` 切 `evidence:B / status:needs-verification / status:needs-browser` 并保留 `E126-R01..R08`；新建 `#81→E129`，地图逆向槽承接切换生命周期、tier 写者与 `UseMinimapExt` 视觉残余。 |
| `0.33` | 2026-12-18 | E125 独立验收归档并回填 `E125/C109`（183/183、5/5 回读、双写一致），证据 **125** / 链路 **109**；`#73` 切 `evidence:B / status:needs-verification / status:needs-browser` 并保留 `E125-R01..R07`；新建 `#80→E128`，战斗逆向槽切入伤害落地/HP/死亡与资源扣减。 |
| `0.32` | 2026-12-18 | RF-W018 独立验收归档 `6b08fe2` + `d97f60d`（`v0.2.7 / V027-01`），`#77` 切 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放跟踪 `RF-W018-R01..R09`；新建 `#79→RF-W019`，地图正向槽进入全 Zone 保真 QA。 |
| `0.31` | 2026-12-18 | E123 提交 `dfd6e05`（1,167/1,167、5/5、双写一致）独立验收并回填 `E123/C108`，证据 **124** / 链路 **108**；`#71` 切为 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放跟踪 `E123-R01..R07`；新建 `#78→E127`，逆向 1 槽即时切至方向箭头/标记投影与 `MinDirection`。 |
| `0.30` | 2026-12-18 | RF-W017 独立验收通过并归档 `5028e5b`（43/43、Chromium passed），`#76` 切为 `evidence:B / status:needs-verification` 并保持开放跟踪残余；`#77 RF-W018` 切为 `status:in-progress`，`forward_entry_map` 已接手地图 renderer/当前偏移审计。 |
| `0.29` | 2026-12-18 | 对齐 Issues `#71–#77` 与最新记分卡 **71.31% / 46.92% A-only**、证据 **123** / 链路 **107**；记录 `#71/#73/#74` E123/E125/E126、`#72` E124 blocked/D、`#75` RF-W016 关闭、`#76` RF-W017 与 `#77` RF-W018 排队；将执行槽位更新为 5 个固定 Worker（3 逆向 + 2 正向），明确地图基础最高优先级与共享索引/Issue/Git 归 root。 |
| `0.28` | 2026-12-18 | 同步 E112/C98（**1,720/1,720**，Issue `#59`）：记分卡保持 **71.31% / 46.92% A-only**、`A/B/C/D=52/53/12/1`、证据 **114** / 链路 **98**；`RR-07-U09=C-lead`、`U06/U03=B-partial`，保留 `E112-R01..R18`；`#59` 评论与标签切为 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放；当前无在研 Worker，下一步进行安全重启与 5 槽只读探活。 |
| `0.27` | 2026-12-18 | 同步 E114/C97（**2,225/2,225**，Issue `#61`）：记分卡 **71.31% / 46.92%**、`A/B/C/D=52/53/12/1`、证据 **113** / 链路 **97**；`RR-14-U06` 由 `D-open` 升 `B-partial`，RR-14 **58.75%**，保留 `E114-R01..R21`；`#61` 评论与标签切为 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放；当前仅 E112=`#59` 在研。 |
| `0.26` | 2026-12-18 | 同步 E113/C96（**793/793**，Issue `#60`）：记分卡 **71.11% / 46.92%**、`A/B/C/D=52/52/12/2`、证据 **112** / 链路 **96**；`RR-14-U04` 由 `D-open` 升 `B-partial`，RR-14 **51.25%**，保留 `E113-R01..R10`；`#60` 评论与标签切为 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放；E112=`#59`、E114=`#61` 在研。 |
| `0.2` | 2026-12-17 | 建立 GitHub Issues、PR、Projects、Actions 与初始化基线 |
| `0.3` | 2026-12-17 | 同步 E66 与 `#14–#18` 当前候选边界、Projects scope 阻塞、评论与 G3/G4 标签回填状态 |
| `0.4` | 2026-12-17 | 增加 SemVer/`V###-##`/`release-map`/`CHANGELOG`/API/UI 追溯规则与 `verify-release-version.mjs`、`verify-pr-metadata.mjs` 门禁；回填 `#15` 的 E70 建筑/NPC 落点进展与剩余碰撞/水面边界 |
| `0.5` | 2026-12-17 | 新增 `V020-06` 证据优先硬门禁：行为 PR 必须带 `evidence:A`、精确原版定位、可执行对照断言、对比字段和显式临时规则；补充 6 个元数据正反例回归 |
| `0.6` | 2026-12-17 | 更新至 E72/RR-UI 与 `v0.2.1`：三版本映射、玩家文案隔离与物品 Card 验收；明确原版 UI 逐屏 1:1 缺口与未提交/未 PR 边界 |
| `0.7` | 2026-12-17 | 更新至 E75/RR-W003G 与 `v0.2.2`：四版本映射、地形 7.8125 区间步长/分块与双黄金样本；保留桥面/碰撞/水面未闭合边界与未提交/未 PR 状态 |
| `0.8` | 2026-12-17 | 更新至 E82/C66、`v0.2.4 / V024-01` 与 Issue `#31`：记录玩家文案/错误链修复与重启复验，明确 `v0.2.3 / V023-01` 属 RF-W003E 且 `E81/C65` 保留待收口；完整 Node 当前口径更新为 `690/688/2` |
| `0.9` | 2026-12-17 | 同步 Issues `#1–#31` 与 `#2–#31` 开放状态，补 `#28–#31 → E79/E80/RF-W003E/E82` 回填与 Projects 未回填边界；将 `#15` 碰撞状态改为 RF-W003E 的 `candidate-diagnostic-index-applied`/`candidate-diagnostic-only` |
| `0.10` | 2026-12-18 | 清理 E81 待收口与 E83–E85 在研表述；记录 E81/E83/E84/E85 收口（86/86、223/223、227/227、42/42）及只读/Web 未消费边界；E83↔`#8`、E84↔`#7` 仅台账级、E81/E85 无独立 Issue，GitHub/Projects 回填列为根 Agent 待办 |
| `0.11` | 2026-12-18 | 同步 E86/C70 收口与 `#32→E86` 映射：Issues `#1–#32`（`#1` 关闭、`#2–#32` 开放）、E87（`RR-01-U06`）/E88（`RR-07-U06`）在研；更新 `#14–#18/#27–#32` 回填与 `v0.2.4` 边界（E86 为只读、Web 未消费、40 项外下行/在线抓包等仍开放）；本次文档整合未操作 GitHub，评论/标签/Projects 回填列为根 Agent 待办 |
| `0.12` | 2026-12-18 | 同步 E87/C71 收口与 `65.41% / 46.92%`、`A/B/C/D=52/30/29/7`、P0 `D-open=3`；登记 `RR-01-U06=B-partial`、双重跑 **47/47**、只读/Web 未消费及 C/D 残余；E87 尚无独立 Issue，E88（`RR-07-U06`）仍在研；本次文档整合未操作 GitHub，同步与建单决策列为根 Agent 待办 |
| `0.13` | 2026-12-18 | 同步 E88/C72、E89/C73、E90/C74 与 **66.23% / 46.92%**、`A/B/C/D=52/33/26/7`、P0 `D-open=3`；登记 `#33/#34/#35` 已同步评论并复验、`#1/#31` 已关闭、`#36=E91/#37=E92` 在研；明确 E81/E85/E87 无独立 Issue，E83↔`#8`、E84↔`#7`、E86↔`#32`；更新 `#14–#18/#27–#37` Projects scope 边界与三份静态残余边界 |
| `0.14` | 2026-12-18 | 同步 E92/C75 与 **66.44% / 46.92%**、`A/B/C/D=52/33/27/6`、P0 `D-open=2`；登记 E92=`#37` 已收口、`RR-16-U07` 由 `D-open` 升 `C-lead`、RR-16 模块 **56.58%**；更新 `#37` 映射与边界，明确 SSH 只读盘点、`syntheticOnly=true`、`liveCapture=false`、R01/R08 D 门禁、Web 未消费；保持 `#36=E91` 在研与 Projects scope 阻塞说明 |
| `0.15` | 2026-12-18 | 同步 E93/C76 与 **66.65% / 46.92%**、`A/B/C/D=52/33/28/5`、P0 `D-open=1`（仅 RR-07）；登记 E93=`#38` 已收口、`RR-15-U07` 由 `D-open` 升 `C-lead`、RR-15 模块 **60.53%**；新增 `#38` 台账映射与边界，明确 SSH CLI 只读盘点、本地镜像、22 份运维脚本启停缺口、历史长时日志、发布追溯缺口、16 项租约故障/256 轮 churn 仅合成规格；保留实际恢复/PITR/跨区租约原语义/长时故障注入与 soak/部署回滚/单时点快照/运行态端到端的 D 门禁，固定 `sleep` 下界不是实测 RTO，Web 未消费且不改变 `v0.2.4`；更新 `#14–#18/#27–#38` Projects scope 阻塞说明并保持 `#36=E91` 在研 |
| `0.16` | 2026-12-18 | 同步 E91/C74 与 **66.65% / 46.92%**、`A/B/C/D=52/33/28/5`、P0 `D-open=1`（仅 RR-07）；登记 E91=`#36` 已收口静态契约（**518/518**，42 函数/227 锚点/13 组 16 项夹具）并同步独立复验评论与 `evidence:B`，Issue 保持开放跟踪 E91-R01..R08；核对 `#36` 标签为 `area:world-map` / `area:movement` / `evidence:B` 并将 RR/RF 映射登记为 `RR-05/07`、`RF-05/07`；同步 E90-R01 由 E91 闭合、RR-05-U07/RR-07-U05 维持 `B-partial`、bit7/运行态/传播/动态轨迹/Web 接入仍开放 |
| `0.17` | 2026-12-18 | 同步 E94/C77（Issue `#39`）与 **66.84% / 46.92%**、`A/B/C/D=52/33/29/4`、P0 `D-open=0`、`RR-07` **68.18%**；补 `#39→E94` 台账映射、开放跟踪 `E94-R01..R07`、标签口径 `track:reverse` / `area:world-map` / `area:movement` / `priority:P0` / `evidence:C` 与 Projects 范围 `#14–#18/#27–#39`；明确 E94 静态/夹具收口、Web 未消费、Event 0 行/无动态录像、门 `0x200` 写入源、LinkMob caller、水体轴向/fallback、粒子/GrowFade/morph、相机透明排序/深度混合仍开放；本次文档整合未操作 GitHub |
| `0.18` | 2026-12-18 | 同步 E101/C83 与 **68.71% / 46.92%**、`A/B/C/D=52/40/22/4`、证据 **100** / 链路 **84**、`RR-01=80.56%`；登记 `#48→E101` 独立复验提交 `00a44f6` 与 `evidence:B / status:needs-verification / status:needs-browser`，补 `#46/#47/#49/#50` 当前 mapping，更新公开 `v0.2.5`（7 releases）与当前验证门禁；明确 E100/E102/E103 在研、静态证据未接入 Web。 |
| `0.19` | 2026-12-18 | 同步 E100/C84（Issue `#47`）与 E103/C86（Issue `#50`）：记分卡 **69.44% / 46.92%**、`A/B/C/D=52/44/18/4`、证据 **102** / 链路 **86**；四项升 `B-partial`，补 `#47/#50` 收口状态与残余，新增 `#51/#52` 在研映射；当前 Issue 范围扩至 `#52`，明确 E102/E104/E105 三槽并行、全部静态证据未接入 Web。 |
| `0.20` | 2026-12-18 | 同步 E104/C87（Issue `#51`）：记分卡 **69.80% / 46.92%**、`A/B/C/D=52/46/16/4`、证据 **103** / 链路 **87**；`RR-11-U05/U07` 升 `B-partial`，RR-11 **73.68%**；补 `#51` 独立复验评论与标签，保留 `E104-R01..R08` 开放跟踪；E102=`#49`、E105=`#52` 在研，全部静态证据未接入 Web。 |
| `0.21` | 2026-12-18 | 同步 E102/C88（**890/890**，Issue `#49`）与 E105/C89（**19,584/19,584**，Issue `#52`）：记分卡 **70.90% / 46.92%**、`A/B/C/D=52/51/12/3`、证据 **105** / 链路 **89**；`RR-03-U03/U04/U05/U07` 升 `B-partial`（RR-03 **55.88%**），`RR-04-U06` 升 `B-partial`（RR-04 **80.56%**）；修正 E105 脸页透明统计为 10 张 RGBA 中 6 张含透明、4 张 alpha 全 255；已发布 `#49/#52` 独立复验评论并切换证据/待验证/待浏览器标签；登记 E106=`#53`、E107=`#54`、E108=`#55` 在研。 |
| `0.22` | 2026-12-18 | 同步 E106/R1E106（**623/623**，Issue `#53`）：记分卡保持 **70.90% / 46.92%**、`A/B/C/D=52/51/12/3`、证据 **106** / 链路 **90**；`RR-16-U02/U05/U06` 维持 `B-partial`，保留 `E106-R01..R10`；`#53` 评论与标签切为 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放；E107=`#54`、E108=`#55` 与 E109 三槽并行。 |
| `0.23` | 2026-12-18 | 同步 E108/C92（**1,036/1,036**，Issue `#55`）：记分卡保持 **70.90% / 46.92%**、`A/B/C/D=52/51/12/3`、证据 **107** / 链路 **91**；`RR-15-U03/U04/U06` 维持 `B-partial`、`RR-15-U07` 维持 `C-lead`，保留 `E108-R01..R08`；`#55` 评论与标签切为 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放；新建 `#57→E110` 与 `#58→E111`，五线队列为 E107/E109/E110 在研、E108 收口跟踪、E111 排队；宿主并发上限仍为主 Agent+3 Worker，Projects 受 `read:project` scope 阻塞。 |
| `0.24` | 2026-12-18 | 同步 E109/C90（**1,064/1,064**，Issue `#56`）：记分卡保持 **70.90% / 46.92%**、`A/B/C/D=52/51/12/3`、证据 **108** / 链路 **92**；`RR-16-U04/U02/U05` 维持 `B-partial`，保留 `E109-R01..R10`；`#56` 评论与标签切为 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放；`#58→E111` 由排队改为在研，五线队列为 E107/E110/E111 在研、E108/E109 收口跟踪；宿主并发上限实测仍为主 Agent+3 Worker，Projects 受 `read:project` scope 阻塞。 |
| `0.25` | 2026-12-18 | 同步 E107/C91（**31,516/31,516**，Issue `#54`）：记分卡保持 **70.90% / 46.92%**、`A/B/C/D=52/51/12/3`、证据 **109** / 链路 **93**；`RR-07-U09` 维持 `C-lead`、`U06/U03` 维持 `B-partial`，保留 `E107-R01..R08`；`#54` 评论与标签切为 `evidence:B / status:needs-verification / status:needs-browser` 并保持开放；新建 `#59→E112` 系第 62 轮在研任务，五线队列为 E110/E111/E112 在研、E107/E108/E109 收口跟踪；宿主并发上限实测仍为主 Agent+3 Worker，Projects 受 `read:project` scope 阻塞。 |
