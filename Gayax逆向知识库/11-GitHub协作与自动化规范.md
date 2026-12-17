---
title: Gayax GitHub 协作与自动化规范
date: 2026-12-18
version: 0.17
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

同一文件同一时间只允许一个实现 Agent 修改。Issue 正文必须列出“文件所有权 / 禁止改动”；跨模块工作拆成子 Issue，不用一个大 PR 串联。每个迭代按“根 Agent 集成 + 最多三个执行槽位”安排：逆向轨可按入口/世界/玩法三条线并行，正向候选进入 `Ready` 后由其中一个槽位接力，验证者独立复跑，不自己批准自己的实现。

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
- 当前 Issues：`#1–#39` 已创建，`#1` 与 `#31` 已关闭、其余开放。首批 `#1–#9` 已加入并回填初始字段；`#14–#18` 已补齐交接评论与 G3/G4 相关标签；`#28→E79`、`#29→E80`、`#30→RF-W003E`、`#31→E82`、`#32→E86`、`#33→E88`、`#34→E89`、`#35→E90`、`#36→E91`、`#37→E92`、`#38→E93`、`#39→E94`，其中 `#33/#34/#35` 已由主 Agent 同步评论并复验；E91=`#36`（`RR-05-U07`/`RR-07-U05`，**518/518**，`B-partial`）已收口静态契约并由主 Agent 发布独立复验评论、加 `evidence:B`，**Issue 保持开放**跟踪 E91-R01..R08；E92=`#37`（`RR-16-U07`，**502/502**，`C-lead`）、E93=`#38`（`RR-15-U07`，**293/293**，`C-lead`）与 E94=`#39`（`RR-07-U09`，**203/203**，`C-lead`）已收口。E94 闭合 `heartbeat → tick_update → door/barrier/castle/event` 调用链、Event 11 列/39B 与 32×16B 队列、门 11/屏障 12/机关 5/6/10 阈值、1,204 Object/2,378 ObjectSpawn/32,069 SpawnGroup、98 组/313 成员 LinkMob、51/51 `tinfo`、Patrol 1,829 节点/229 路径、RRW007B 水体 43/8 对 Web 22/4（交集 0）、27 水面 NIF/229 shape/10 particle/58,097 顶点/1 morph 与相机透明边界，并使 `RR-07` 升至 **68.18%**；Event 表 0 行/无在线动态录像、door `0x200` 写入源、三个 LinkMob helper caller、水体轴向/fallback、粒子/GrowFade/morph、相机透明排序/深度混合与 Web 消费仍开放。因本机 `gh` 缺少 `project` scope，`#14–#18/#27–#39` 的 Projects 字段仍未回填，但这不等于 Issue 评论未同步。E83/C67 映射既有台账 `#8`、E84/C68 映射 `#7`，E81/C65、E85/C69 与 E87/C71 没有独立 Issue。E81/C65（**86/86**）、E83/C67（**223/223**）、E84/C68（**227/227**）、E85/C69（**42/42**）、E86/C70（**506/506**）、E87/C71（**47/47**）、E88/C72（**54/54**）、E89/C73（**342/342**）、E90/C74（**265/265**）、E91/C74（**518/518**）、E92/C75（**502/502**）、E93/C76（**293/293**）与 E94/C77（**203/203**）均已收口并计入记分卡；其中 E81、E83—E91 与 E94 为只读/静态证据，E92 为 SSH 只读盘点与 `syntheticOnly=true / liveCapture=false` 离线样本，E93 为 SSH CLI 只读盘点、本地镜像与合成租约规格，均未改变 `v0.2.4` 产品行为，Web 尚未消费；记分卡现行 **66.84% / 46.92%**、`A/B/C/D=52/33/29/4`、P0 `D-open=0`、6 个 P0 模块仍低于 85%。E91-R01..R08、E92 的 R01/R08、E93 的 R01/R02/R04/R05/R07/R08 与 E94 的 E94-R01..R07 仍开放；`#39` 标签口径为 `track:reverse` / `area:world-map` / `area:movement` / `priority:P0` / `evidence:C`。**本次文档整合子任务只更新仓库文档，未执行任何 GitHub Issue/PR/Projects/标签变更；已完成评论与复验的结果以主 Agent 回执为准。**
- 自动流转：`Sync with issue status` 已开启；`Auto-add to project` 已开启，范围为 `reTsubasa/gayax` 的 `is:issue,pr is:open`；`Item added` → `Intake`，`Pull request linked` → `Implementing`，`Item closed` / `Pull request merged` → `Accepted`，`Auto-close issue` 在 `Status=Accepted` 时关闭。
- 视图：`Executive`、`Now / Next`、`Reverse Track`、`Forward Track`、`Needs Verification`、`Blocked`、`PR Review`、`Timeline`。

> [!note] CLI 权限
> 本机 `gh` 登录令牌仍缺少 `read:project`/`project` scope；本次看板通过已登录的 GitHub 网页初始化。后续需要用 `gh` 脚本批量维护 Project 时，仍需项目所有者在终端完成 `gh auth refresh -s project`（会触发 GitHub sudo 二次验证）。

### 4.5 `#14–#18` 与 `#27–#39` 当前候选与回填映射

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

- `#27` 为逆向交付度 80% 与记分卡总追踪；`#28–#31` 已分别绑定 E79（`0x83`/15×15/Zone 131）、E80（detail/Zone 599）、RF-W003E（`v0.2.3 / V023-01` 静态碰撞诊断）与 E82（`v0.2.4 / V024-01` 玩家文案/错误链与重启复验），并同步回填 `#27` 与 `#15`；`#32` 对应 E86/C70（**506/506**，只读收口，`RR-16-U06=B-partial`）；`#33` 对应 E88/C72（**54/54**，`RR-07-U06=B-partial`）、`#34` 对应 E89/C73（**342/342**，`RR-06-U08=B-partial`）、`#35` 对应 E90/C74（**265/265**，`RR-05-U07`、`RR-07-U05` 升 `B-partial`），三者已由主 Agent 同步评论并复验；`#36` 对应 E91/C74（**518/518**，`RR-05-U07`/`RR-07-U05` 维持 `B-partial`，静态契约已收口、评论与 `evidence:B` 已同步、Issue 开放跟踪 E91-R01..R08）；`#37` 对应 E92/C75（**502/502**，`RR-16-U07` 升 `C-lead`，离线样本与 SSH 只读边界），`#38` 对应 E93/C76（**293/293**，`RR-15-U07` 升 `C-lead`，只读/本地镜像/合成规格边界），`#39` 对应 E94/C77（**203/203**，`RR-07-U09` 由 `D-open` 升 `C-lead`，动态对象/门机关/Event 队列/LinkMob/巡逻水体/水面控制器与相机边界静态盘点，Issue 开放跟踪 E94-R01..R07，标签口径 `evidence:C`）。E81/C65（**86/86**）、E83/C67（**223/223**）、E84/C68（**227/227**）、E85/C69（**42/42**）、E86/C70（**506/506**）、E87/C71（**47/47**）与 E94/C77（**203/203**）均已收口并计入记分卡；E83 映射 `#8`、E84 映射 `#7`、E81/E85/E87 没有独立 Issue、E86 对应 `#32`；上述证据均为只读/静态、离线或合成规格收口，Web 尚未消费；记分卡现行 **66.84% / 46.92%**、`A/B/C/D=52/33/29/4`、P0 `D-open=0`、`RR-07` **68.18%**，但 6 个 P0 模块仍低于 85%，未达到 80%。`#14–#18/#27–#39` 的 Projects 字段受 `project` scope 阻塞；本次文档整合未操作 GitHub，也不把 Projects 字段缺失写成 Issue 评论未同步。

## 5. 版本与变更追溯

### 5.1 SemVer 规则与单一事实来源

`gayax-web/docs/VERSIONING.md` 采用 SemVer `MAJOR.MINOR.PATCH`：

- `MAJOR`：达到新的原版完整度里程碑，或出现不兼容的协议/存档变更；
- 新增可验证能力/系统切片：升 `MINOR`；
- 缺陷、性能、资源修订、QA 加固及无能力新增的文档/治理修正：升 `PATCH`；
- 只有 1:1 内容完整且通过严格门禁后才允许进入 `1.0.0`；当前工作树 `v0.2.4` 明示仍在复刻过程中。

| 用途 | 文件/接口 | 约束 |
| --- | --- | --- |
| 当前运行版本 | `gayax-web/package.json` 的 `version` | 必须是 `MAJOR.MINOR.PATCH` |
| 版本→变更机器映射 | `gayax-web/release-map.json` | `current` 与 `package.json` 一致；每个变更使用 `V###-##` |
| 发布说明 | `gayax-web/CHANGELOG.md` | 每个 release 必须有 `## [X.Y.Z]` 章节 |
| 运行态查询 | `GET /api/version`；`GET /api/health` 的 `version` | 返回当前运行版本，不依赖静态文档猜测 |
| 界面显示 | 右下角 `#appVersion` | 从 `/api/version` 读取版本号 |

### 5.2 当前 `v0.2.4` 与前序版本变更映射

`release-map.json` 当前声明 `0.1.0`、`0.2.0`、`0.2.1`、`0.2.2`、`0.2.3` 与 `0.2.4` 六次 release。当前 `v0.2.4` 对应 E82/C66 与 Issue `#31`，包含：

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

边界：`V024-01` 只修复玩家文案、错误链与服务重启复验，不构成新逆向结论，也不等于原版 UI 逐屏 1:1；`V023-01` 保持诊断候选权限，不接入权威移动阻挡；E81/C65 **86/86**、E83/C67 **223/223**、E84/C68 **227/227**、E85/C69 **42/42**、E86/C70 **506/506**、E87/C71 **47/47**、E88/C72 **54/54**、E89/C73 **342/342**、E90/C74 **265/265**、E91/C74 **518/518**、E94/C77 **203/203** 均为只读/静态逆向收口，E92/C75 **502/502** 为 SSH 只读盘点与 `syntheticOnly=true / liveCapture=false` 离线 capture/replay/fuzz 收口，E93/C76 **293/293** 为 SSH CLI 只读盘点、本地镜像与合成租约规格收口，均已计入记分卡，不占用产品或 `V###-##` 版本映射，Web 尚未消费。E91-R01..R08 仍开放；E92 的 R01/R08 与 E93 的实际恢复/PITR/跨区租约原语义/长时故障注入/soak/部署回滚/单时点快照/运行态端到端仍为 D 门禁；E94 的 `E94-R01..R06` 为 C 级残余、`E94-R07` 为 `D-open`（Event 0 行/无在线动态录像、door `0x200` 写入源、三个 LinkMob helper caller、水体轴向/fallback、粒子/GrowFade/morph、相机透明排序/深度混合与动态端到端录像）。E93 的固定 `sleep` 下界不是实测 RTO、合成夹具不是原服务实现、`v0.2.4` 发布映射通过不代表具备回滚能力。E83 映射 `#8`、E84 映射 `#7`、E86 对应 `#32`、E88=`#33`、E89=`#34`、E90=`#35`、E91=`#36`、E92=`#37`、E93=`#38`、E94=`#39`，E81/E85/E87 没有独立 Issue；`#33/#34/#35` 已同步评论并复验，`#36` 已收口静态契约并同步评论、保持开放跟踪运行态残余，E92=`#37`、E93=`#38` 已收口，E94=`#39` 保持开放跟踪 `E94-R01..R07`（标签口径 `evidence:C`，本子任务未操作 GitHub），`#14–#18/#27–#39` 的 Projects 字段受 `project` scope 阻塞但不影响评论同步。动态黄金轨迹、完整成长/Mob AI、40 项之外下行构造器、真实在线握手/登录抓包、动态快照/跨区/重传、294 handler 状态机、实时 DB/计费互证、邮件/拒收下游、gamed GM 部署边界、E88 运行态/Web 消费、E89 active-zone/在线重试/DB 写回、E90 运行态候选/传播时序、E91 clone/越界/重试/传播与运行态实例、E92 真实在线抓包/R01/R08/端到端回放对拍、E93 实际恢复/PITR/长时故障注入与 soak/部署回滚/单时点快照/运行态端到端、E94 动态场景/门机关/LinkMob/水体/相机实际运行与 Web 权威接入仍开放。`V022-01` 只闭合地形网格与分块切片；`V020-02` 仍待完整原版物品布局对照，`V020-04` 的更高范围高处下落终验待收口；`0.2.4` 是当前工作树候选版本，全部变更未提交、未 PR，不代表公开主线或 `1.0.0`。

### 5.3 Issue、PR 与 CI 门禁

1. Feature/Bugfix Issue 写明 `目标版本：vX.Y.Z` 与 `变更编号：V###-##`；文档/治理 Issue 可省略变更编号，但仍需版本映射。
2. 新功能至少升 `MINOR`，缺陷修复升 `PATCH`；同一功能 PR 同时更新 `CHANGELOG.md` 与 `release-map.json`；新缺陷若改变已发布行为，必须升 `PATCH` 并分配新的 `V###-##`，禁止复用已发布编号。
3. `.github/scripts/verify-release-version.mjs` 检查 `package.json`、`release-map.json`、`CHANGELOG.md` 三方一致、SemVer 格式、日期/标题/变更字段和编号唯一性。
4. `.github/scripts/verify-pr-metadata.mjs` 检查标题格式、`目标版本`、功能 PR 的 `变更编号` 映射、Issue 关联、RR/RF 节点、必需章节、`evidence:A`、原版证据定位、对照断言、对比字段与临时规则章节；`pr-contract.test.js` 以 6 个正反例防止门禁退化。
5. `roadmap-quality.yml` 在 PR、push 与手工触发时运行版本校验；`pr-contract.yml` 在 PR 打开/编辑/同步/标签变化时运行元数据校验。
6. 版本号、变更编号、测试报告哈希与拆分提交必须一起进入 PR；未提交候选不得宣称已发布。

当前本地验证：`verify-release-version.mjs` 通过 `v0.2.4 (6 releases)`；`app-version-smoke.mjs` 通过；E82 玩家文案隔离首轮 `61/61`、错误链定向 `20/20`，重启后 `/api/version` 与 `/api/health` 均返回 `0.2.4`；完整 Node **690 tests / 688 pass / 2 fail / 0 cancelled / 0 skipped**，两项既有失败均为 `jump-server.test.js:373` 浮点边界与外部 VMDK `1887 !== 1909`。E75/`v0.2.2` 的 `688/686/2` 仅作历史已保存基线。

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
- [ ] 将 `v0.2.0/v0.2.1/v0.2.2/v0.2.3/v0.2.4`、`V020-01..07`、`V021-01..02`、`V022-01`、`V023-01`、`V024-01`、相关测试报告哈希与拆分提交通过 PR 纳入公开基线。
- [x] 完成 E86/C70 文档整合与记分卡复算（当时为 **64.96% / 46.92%**、`A/B/C/D=52/29/29/8`、P0 `D-open=4`）；该子任务仅修改仓库文档，未操作 GitHub Issue/PR/Projects/标签，当时 E87/E88 仍为在研。
- [x] 完成 E87/C71 文档整合与记分卡复算（**65.41% / 46.92%**、`A/B/C/D=52/30/29/7`、P0 `D-open=3`）；该子任务仅修改仓库文档，未操作 GitHub Issue/PR/Projects/标签，E88 仍在研。
- [x] 完成 E88/C72、E89/C73、E90/C74 文档整合与记分卡复算（**66.23% / 46.92%**、`A/B/C/D=52/33/26/7`、P0 `D-open=3`、6 个 P0 模块低于 85%）；仅修改仓库文档，未操作 GitHub；`#33/#34/#35` 已由主 Agent 同步评论并复验，`#36=E91`、`#37=E92` 在研。
- [ ] 在补齐 `project` scope 后，把 `#14–#18/#27–#39` 回填 Track/Node/Wave/Priority/Evidence/Maturity/Target Gate/Owner/日期/Evidence Link 字段。
- [x] 完成 E88/E89/E90 的 GitHub 台账映射与评论复验：`#33↔E88`、`#34↔E89`、`#35↔E90` 已同步并复验，E83 映射 `#8`、E84 映射 `#7`、E86 对应 `#32`，E81/E85/E87 无独立 Issue；E91/E92 登记为 `#36/#37`，随后 E92 在下一项收口；E93 登记为 `#38`；Projects 字段仍归上条 `project` scope 待办。
- [x] 完成 E92/C75 文档整合与记分卡复算（**66.44% / 46.92%**、`A/B/C/D=52/33/27/6`、P0 `D-open=2`）；仅修改仓库文档，未操作 GitHub；E92=`#37` 已收口，`RR-16-U07` 升 `C-lead`、RR-16 模块 **56.58%**，明确 SSH 只读、`syntheticOnly=true`、`liveCapture=false`、R01/R08 的 D 门禁；E91=`#36` 在研。
- [x] 完成 E93/C76 文档整合与记分卡复算（**66.65% / 46.92%**、`A/B/C/D=52/33/28/5`、P0 `D-open=1` 仅 RR-07）；仅修改仓库文档，未操作 GitHub；E93=`#38` 已收口，`RR-15-U07` 升 `C-lead`、RR-15 模块 **60.53%**，明确 SSH CLI 只读盘点、本地镜像、22 份运维脚本启停缺口、历史长时日志、发布追溯缺口与合成租约规格；实际恢复/PITR/跨区租约原语义/长时故障注入与 soak/部署回滚/单时点快照/运行态端到端仍为 D 门禁；固定 `sleep` 下界不是实测 RTO、合成夹具不是原服务实现、E93 不改变 `v0.2.4` 且 Web 未消费；E91=`#36` 在研。
- [x] 完成 E91/C74 文档整合与 E90 残余校正（**66.65% / 46.92%**、`A/B/C/D=52/33/28/5`、P0 `D-open=1` 仅 RR-07）；仅修改仓库文档，未操作 GitHub；E91=`#36` 已收口静态契约（**518/518**、42 函数、227 锚点、13 组/16 项夹具、双跑一致），主 Agent 已发布独立复验评论并加 `evidence:B`，Issue 保持开放跟踪 E91-R01..R08；`RR-05-U07`、`RR-07-U05` 维持 `B-partial`，E90-R01 已闭合，bit7/E90-R04/R05/R06/R07 与 Web 权威接入仍开放。
- [x] 完成 E94/C77 文档整合与记分卡复算（**66.84% / 46.92%**、`A/B/C/D=52/33/29/4`、P0 `D-open=0`、6 个 P0 模块仍低于 85%、`RR-07` **68.18%**）；仅修改仓库文档，未操作 GitHub；E94=`#39` 收口动态对象/门机关/Event 队列/LinkMob/巡逻水体/水面控制器与相机边界静态契约（**203/203**、5 份产物双跑稳定），Issue 保持开放跟踪 E94-R01..R07，记录标签口径 `track:reverse` / `area:world-map` / `area:movement` / `priority:P0` / `evidence:C`；E94 仅静态/夹具证据，Web 尚未消费且不改变 `v0.2.4`。
- [ ] 如需完全用 `gh` 脚本维护 Projects，由项目所有者补齐 `project` scope；不影响看板日常使用。

## 9. 版本记录

| 版本 | 日期 | 变更 |
| --- | --- | --- |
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
