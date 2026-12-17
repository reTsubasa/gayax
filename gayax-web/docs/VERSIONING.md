# 版本与变更追溯规范

## 1. 版本格式

Gayax 使用语义化版本 `MAJOR.MINOR.PATCH`：

- `MAJOR`：达到新的原版完整度里程碑，或出现不兼容的协议/存档变更。
- `MINOR`：新增可验证功能、系统切片或一轮有用户可见能力的保真实现。
- `PATCH`：缺陷修复、性能修正、资源修订、QA 加固和不会新增能力的文档/治理修正。

`0.x.y` 表示 1:1 复刻尚未完成；不能因为单个切片通过就升级到 `1.0.0`。

## 2. 单一事实来源

| 用途 | 文件 |
| --- | --- |
| 当前运行版本 | `gayax-web/package.json` 的 `version` |
| 机器可读版本 → Issue/变更映射 | `gayax-web/release-map.json` |
| 人类可读发布说明 | `gayax-web/CHANGELOG.md` |
| 运行态 API | `GET /api/version` |

`package.json`、`release-map.json.current` 与 `CHANGELOG.md` 的当前版本必须一致。
界面右下角版本号由 `/api/version` 提供，不另外硬编码版本字符串。

## 3. Feature / Bugfix 映射规则

1. 每个可交付切片只对应一个目标版本；新功能至少升 `MINOR`，缺陷修复升 `PATCH`。
2. 在 `release-map.json` 的目标版本 `changes[]` 中追加唯一 `id`，例如 `V021-01`。
3. 同一 PR 更新 `CHANGELOG.md`，并在正文“版本映射”写明目标版本与变更编号。
4. Issue 标题、PR 标题、提交说明或正文必须能追到同一 RR/RF/GAP/Issue 与版本号。
5. 改变运行时行为的 PR 必须同步提升 `package.json` 版本；纯文档 PR 可沿用当前版本映射。
6. 未验证、未接入或仅停留在推算阶段的逆向发现，不写成已发布功能；应在路线图中保持待办状态。
7. 任何玩法、物理、AI、战斗、成长、地图、渲染或 UI 行为变更必须附 `A-确认` 原版证据定位和固定输入对照；`B/C/D` 不得作为实现依据。

## 4. PR 示例

```text
## 版本映射
- 目标版本：v0.2.5
- 变更编号：V025-01
- 版本台账：已更新 CHANGELOG.md 与 release-map.json
```

## 5. 本地门禁

```powershell
node .github/scripts/verify-release-version.mjs
node .github/scripts/verify-pr-metadata.mjs
```

版本台账校验同时运行在 PR 和主分支 Actions 中；缺少目标版本、变更编号、
发布说明或台账记录时会直接失败。
