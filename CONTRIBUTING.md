# 贡献与双轨交付规范

开始前请阅读：

- [GitHub 协作与自动化规范](Gayax逆向知识库/11-GitHub协作与自动化规范.md)
- [原版全量实现路线图](Gayax逆向知识库/08-原版全量实现路线图.md)
- [正向复刻对照与迭代计划](Gayax逆向知识库/09-正向复刻对照与迭代计划.md)
- [双轨任务清单](Gayax逆向知识库/10-双轨任务清单与当前对齐.md)
- [版本与变更追溯规范](gayax-web/docs/VERSIONING.md)

## 基本规则

1. 每个变更先关联 GitHub Issue；功能 PR 使用 `Closes #N`，文档/探索 PR 使用 `Refs #N`。
2. 标题使用 `[RR-W###][RR-xx]`、`[RF-W###][RF-xx]`、`[FIX][RF-xx]` 或 `[DOC]`。
3. 一个 PR 只收口一个可独立验证、可回滚的切片；禁止把 R-055 与 `RF-W001` 等不同轮次混在同一提交。
4. **证据优先硬门禁**：任何玩法、物理、AI、战斗、成长、地图、渲染或 UI 行为修改，都必须先有 `A-确认` 原版证据（函数地址/指令、表行、资源、协议字节、抓包或受控实验），并在 PR 写明精确定位与对照断言；`B/C/D` 只能留在逆向队列，不能用经验或默认值补成原版规则。完整规则见 [证据优先修复门禁](Gayax逆向知识库/12-证据优先修复门禁.md)。
5. 记录精确测试计数和失败项；既有外部 VMDK 失败不得被隐藏或写成全绿。
6. 3D/UI 变更附浏览器、像素或截图证据；移动/性能变更附轨迹、帧间隔和调度诊断；持久化变更附迁移/重连/失败回滚。
7. 每轮同步更新相关 Obsidian 记录、证据台账、`07` 专项文档与 `09/10` 进度；提交前运行 `node .github/scripts/verify-roadmap.mjs`。
8. 禁止提交凭据、未脱敏抓包、`imports/`、`output/`、SQLite、原客户端/服务端二进制、VMDK 或其他大型生成文件。
9. 每个功能、缺陷修复和性能/治理切片都必须映射到语义化版本与 `V###-##` 变更编号；同步更新 `gayax-web/CHANGELOG.md` 和 `gayax-web/release-map.json`。

## 本地检查

```powershell
node .github/scripts/verify-roadmap.mjs
node .github/scripts/verify-release-version.mjs
node .github/scripts/verify-repo-hygiene.mjs
node .github/scripts/run-core-tests.mjs
```

`verify-repo-hygiene.mjs` 使用 `git ls-files` 检查已跟踪文件；新增文件要先精确暂存。该脚本只检查路径、文件类型与体积，不替代历史凭据审计或 GitHub Secret Scanning。

依赖原资源、外部 VMDK 或 Chromium 的完整验收在受控环境执行，并把命令、计数、失败项、报告哈希写入 PR 与 Obsidian 轮次记录。测试通过只证明 Web 与自身契约一致；若没有原版对照，不得据此宣称 1:1。

## 分支与提交

- 逆向：`rr/<wave>-<slug>`
- 正向：`rf/<wave>-<slug>`
- 修复：`fix/<slug>`
- 文档：`docs/<slug>`
- 提交说明示例：`feat(rf-w001c): persist skill experience with migration`
- 文档提交示例：`docs(roadmap): publish dual-track v0.1`

提交前确认 `git status` 中没有误暂存的未完成代码或本地资源。
