# Gayax B/S 3D MMORPG 复刻

以 Gayax 原客户端、服务端、数据库与资源证据为基础，复刻一款可在浏览器真实登录、创建/删除角色、进入 3D 世界、移动、传送、战斗、获取装备、学习技能与持久化的 B/S 架构 3D MMORPG。

本仓库不把“可玩样例”冒充原版 1:1。逆向证据、Web 实现和差距回执分轨维护，每个临时规则都显式标记，每次交付同时记录代码、测试、证据与未闭合项。

## 仓库结构

- [`gayax-web/`](gayax-web/README.md)：Node.js 服务端与 WebGL2 浏览器客户端。
- [`Gayax逆向知识库/README.md`](Gayax逆向知识库/README.md)：Obsidian 兼容的逆向知识库、证据台账与分析轮次。
- [`Gayax逆向知识库/08-原版全量实现路线图.md`](Gayax逆向知识库/08-原版全量实现路线图.md)：16 个逆向模块、实现要求、技术路径、依赖与 G0–G5 门禁。
- [`Gayax逆向知识库/09-正向复刻对照与迭代计划.md`](Gayax逆向知识库/09-正向复刻对照与迭代计划.md)：当前实现进度、验证证据与差距。
- [`Gayax逆向知识库/10-双轨任务清单与当前对齐.md`](Gayax逆向知识库/10-双轨任务清单与当前对齐.md)：Tasklist、双向映射、依赖图和甘特图。
- [`Gayax逆向知识库/11-GitHub协作与自动化规范.md`](Gayax逆向知识库/11-GitHub协作与自动化规范.md)：Issues、PR、Projects 与 Actions 规则。
- [`.github/`](.github)：Issue/PR 模板、标签清单与 Actions 门禁。

## 当前基线

- 已提交代码基线：**R-054**（运行时节奏、战斗可见性与 Mob 运行态）。
- 工作树候选：R-055/E63 与 `RF-W001`（输入/快捷栏/独立面板/双经验/移动手感）尚未拆分提交，未进入本仓库基线。
- 最近保存的全量日志：`551 tests / 550 pass / 1 fail`，唯一失败来自外部 VMDK 描述符漂移；二轮修复后的最终全量仍待补录。
- 最新性能报告：`status=failed`，静置 `87.13 FPS`、移动 `81.23 FPS`、服务端 `droppedSteps=44`；原因待 profile，早先成功样本不能覆盖失败。

原始客户端、旧服务端、VMDK、提取归档、SQLite 与大型输出不在 Git 中；公开仓库只包含源码、文档与脱敏证据。

## 本地运行

```powershell
cd gayax-web
npm ci
npm start
```

完整导入与浏览器/性能验证需要本地受控提取资源；干净公开仓库中的 CI 只运行不依赖原资源的文档、语法、仓库卫生与 61 个核心纯函数测试。

## GitHub 协作

- **Issue**：`逆向轮次`、`正向轮次`、`保真差距` 三类表单分别承载 RR 契约、RF 回执与可复现差异。
- **PR**：一个可回滚切片对应一个 Issue；必须列出 RR/RF、证据等级、临时规则、精确验证计数、失败项和 Obsidian 回填。
- **Projects**：[Gayax 1:1 Roadmap](https://github.com/users/reTsubasa/projects/1) 按 `Track / Node / Wave / Priority / Evidence / Maturity / Target Gate` 管理，已配置八个视图与自动加入/状态流转。
- **Actions**：公开仓库检查文档链接、编号、PR 契约、语法、仓库卫生和核心纯函数；依赖外部资源的全量/浏览器/性能验收在受控环境执行并附报告。

详细规则见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [GitHub 协作规范](Gayax逆向知识库/11-GitHub协作与自动化规范.md)。

## 安全与来源边界

- 不提交密码、票据、Cookie、私钥、账号数据库、未脱敏抓包或客户隐私。
- 不提交 `gayax-web/imports/`、`gayax-web/output/`、SQLite、原客户/服务端二进制或 VMDK。
- 不操作虚拟机 GUI；远端只读取证使用 SSH CLI；原始资源保持只读。
