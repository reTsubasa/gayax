---
title: Gayax GitHub 协作与自动化规范
date: 2026-12-17
version: 0.1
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
| 按证据实现 Web 切片 | `正向轮次（RF）` Issue | 正向轨；依赖对应 RR Ready | 实现、精确测试、浏览器/性能/重连证据、差距回填 |
| 可复现的视觉/玩法/性能差异 | `保真差距或缺陷（GAP）` Issue | 验证者建单，实现轨修复 | 原版期望、Web 实际、复现步骤、修后复验 |
| 正在交付的代码/文档 | PR | 一个 Issue 对应一个可回滚切片 | RR/RF 标签与 Milestone | Issue 关联、模板证据、Actions、独立验证、Obsidian 回填 |

同一文件同一时间只允许一个实现 Agent 修改。Issue 正文必须列出“文件所有权 / 禁止改动”；跨模块工作拆成子 Issue，不用一个大 PR 串联。每个迭代按“根 Agent 集成 + 最多三个执行槽位”安排：逆向轨可按入口/世界/玩法三条线并行，正向候选进入 `Ready` 后由其中一个槽位接力，验证者独立复跑，不自己批准自己的实现。

## 1. 分工与职责

| 角色 | 负责范围 | 不允许越界 |
| --- | --- | --- |
| 项目所有者 / 决策 | 确定优先级、批准 G0–G5 门禁、处理范围冲突、确认发布 | 不能跳过证据把临时实现标为原版 1:1 |
| 逆向轨 Agent / 维护者 | 原客户端/服务端/DB/资源/日志取证；输出 `RR` 结论、要求、路径、依赖与夹具 | 不修改原版资源/VMDK/旧服；不操作虚拟机 GUI；不写业务实现冒充结论 |
| 正向轨 Agent / 维护者 | 按 `RR` 实现 Web 服务端/客户端/数据/迁移；维护临时规则清单 | 不猜公式；不在一个 PR 混入多个不相关波次 |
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
- `RR/RF` 节点、证据等级和仍保留的临时规则。
- 实现前/后差距、风险与回滚方案。
- 精确验证命令与计数，包括失败项；外部 VMDK 失败必须保留。
- 浏览器/像素/性能/数据库/重连证据路径与哈希。
- Obsidian 回填清单：`01/03/05/07/08/09/10` 中哪些已更新、哪些不适用。

### 3.3 合并条件

- 至少通过必需检查 `Roadmap, syntax and hygiene`、`Core pure tests` 与 `PR title, issue link and evidence sections`；涉及文档的 PR 必须通过链接检查。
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
- 首批任务：Issues `#1–#9` 已加入并回填初始字段；`#1` 为本轮治理任务，其余任务的状态、责任角色与排期以看板为准。
- 自动流转：`Sync with issue status` 已开启；`Auto-add to project` 已开启，范围为 `reTsubasa/gayax` 的 `is:issue,pr is:open`；`Item added` → `Intake`，`Pull request linked` → `Implementing`，`Item closed` / `Pull request merged` → `Accepted`，`Auto-close issue` 在 `Status=Accepted` 时关闭。
- 视图：`Executive`、`Now / Next`、`Reverse Track`、`Forward Track`、`Needs Verification`、`Blocked`、`PR Review`、`Timeline`。

> [!note] CLI 权限
> 本机 `gh` 登录令牌仍缺少 `read:project`/`project` scope；本次看板通过已登录的 GitHub 网页初始化。后续需要用 `gh` 脚本批量维护 Project 时，仍需项目所有者在终端完成 `gh auth refresh -s project`（会触发 GitHub sudo 二次验证）。

## 5. Actions：自动化门禁

### 5.1 已设计的检查

| Workflow | 触发 | 作用 | 不做什么 |
| --- | --- | --- | --- |
| `roadmap-quality.yml` | PR、push 到默认分支、手工触发 | 校验双轨文档链接/编号/任务入口；检查 JS 语法；防止把外部资源、数据库、大文件纳入 Git；运行不依赖原资源的 61 个核心纯函数测试 | 不执行依赖 `imports/`、原客户端、VMDK 或 Chromium 的完整验收 |
| `pr-contract.yml` | PR 打开/编辑/同步/重开/标签变化 | 校验标题的 RR/RF/GAP 关联、Issue 链接、模板关键章节；功能 PR 强制关闭关键字；根据标签提示缺失项 | 不替代人工/验收 Agent 阅读证据 |

全量 Node、资源哈希、浏览器像素、数据库迁移与性能报告仍由本地或未来带受控资源的自托管 Runner 执行；记录必须进入 PR，并区分：

1. 代码/逻辑通过；
2. 外部资源缺失或 VMDK 漂移失败；
3. 浏览器/性能失败；
4. 尚未执行。

### 5.2 允许合入的核心测试

当前公开仓库不包含 `gayax-web/imports/`、原客户端/服务端与 VMDK。Actions 只运行可在干净检出中复现的纯函数集合（清单见 `.github/scripts/core-tests.txt`），其余测试要求在 PR 中附本地/受控环境结果。任何测试被移出核心集合，都必须在 PR 说明原因和替代证据。

## 6. 工作循环与节奏

### 6.1 单轮闭环

```text
认领/创建 Issue → 认领 Project 字段 → 建立分支 → 取证或实现
  → 定向验证 → 更新轮次/Obsidian/09/10 → 开 PR
  → Actions + 独立验证 → 合并 → 关闭 Issue → Projects=Accepted
```

### 6.2 双轨节奏

1. **逆向轨持续推进**：每周至少一个可实现的 `RR-W###` 子波次；产出必须能被正向引用，不能只给“继续研究”。
2. **正向轨按依赖领取**：只领取有 `RR` 证据、路径和 DoD 的 `Ready` 任务；只有 P0 基线止血例外。
3. **验证独立于实现**：实现 Agent 不自我批准；浏览器/像素/性能报告由验证角色复跑或审核。
4. **每周路线图对齐**：更新 `09` 进度、`10` Tasklist/甘特图、Projects 与 Milestones；清理或重新排序 P0。
5. **每轮必须提交**：小步 commit + PR，说明 `RR/RF`、证据、临时规则和失败项；不积压多个未验证主题。

## 7. 当前初始化清单

- [x] 创建公开仓库 `reTsubasa/gayax`。
- [x] 推送脱敏 R-054 内容快照作为公开根提交并建立 `master`；旧本地历史不进入公开远端。
- [x] 同步双轨标签与 G0–G5 Milestones。
- [x] 创建路线图、基线、性能 GAP 与 RR/RF 首批 9 个 Seed Issues（`#1–#9`）。
- [x] 首轮 `Roadmap, syntax and hygiene` 与 `Core pure tests` 在 `master` 通过。
- [x] 创建 Projects v2 看板 `Gayax 1:1 Roadmap`，配置字段、八个视图，并回填首批 9 个任务。
- [x] 启用 `master` 分支保护与三项必需检查；强制线性历史、禁止管理员绕过、强推与删除。
- [x] 启用“新 Issue/PR 自动加入 Project”、状态同步与关闭/合并自动流转。
- [ ] 如需完全用 `gh` 脚本维护 Projects，由项目所有者补齐 `project` scope；不影响看板日常使用。
