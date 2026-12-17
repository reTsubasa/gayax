# Zone 299 场景贴地、穿模与碰撞 QA

本文记录 2026-12-17 对 Zone 299 的只读诊断、RR-W003D 修复回填与回归 QA。历史焦点截图 `(18907,7435)`、`(15938,8350)` 的完整取证位于 `Gayax逆向知识库/06-分析轮次/2026-12-17-13-RR-W003C-Zone299桥梁贴地悬空与场景碰撞QA.md`，RR-W003D 的 pivot/elevation 与 NPC Z 证据及实现回填位于 `2026-12-17-14-RR-W003D-TOB高程Pivot与NPC空刷取证.md`。

> **E76/E77 / v0.2.3 更新**：`NiAVObject` 位 `0x0001` 已按原版序列化字段纠正为 `m_bAppCulled`，位 1–3 为 `m_ePropagate`；`NiStringExtraData` 含 `nocollision` 时映射为 `propagate=4`。碰撞候选仅按 `propagate=4` 跳过，不再因位 0 丢弃；`scene-collision` 已在诊断查询内应用原版 `±500` 客户端单位窗口（`20:1` 换算为 `±25` 世界单位），但输出仍为 `candidate-diagnostic-only`，不接入 `canOccupy` / `moveWithCollision`。

## 结论摘要

- **已关闭（RR-W003D）**：直接 TOB `type2` 建筑与 GOB 组合已按 `preserve-origin` 重导，运行时使用源 `elevationWorld` 与源 pivot；Zone 299 全量 `3758` 个环境/植被/散布实例未解析数 `0`。
- **当前诊断候选（C 级，仍需逐可见网格复核）**：全 Zone 环境悬空 `44`、穿地 `1193`、建筑/桥体世界 AABB 相交 `235`；`15` 个桥相关实例全部进入桥体支持检查。AABB 相交不代表必然穿模，不能把候选数直接当作缺陷数。
- **历史焦点候选**：修复前报告记录 `(18907,7435)` 的 Titan 桥最低支撑带悬空与穿地并存、`(15938,8350)` 的 `stone06`/`stone03`/`ramia03` 问题；这些仍需以当前源 pivot 模型与固定机位逐项复验。
- **NPC Z**：运行时已接入 `radius<=0 → 表 Z`、无高度图 → 表 Z、越界/水格 → 表 Z、陆地 → 双线性地形；全局 `3865 compared / over10=124` 是 SpawnGroup 表 Z 相对原地形的诊断量，不再对应“运行时恒定使用表 Z”。
- **巡逻与水**：巡逻 `2` 路径 `18` 节点全部 `<=1.1127`，`over10=0`；水面家族 `80` shapes、`17107` 有效采样顶点、`64` 穿切候选、`65` 穿地候选，水面运行时仍为 `0/27`，属于独立 RR-W007 轨道。

## 修复回填

1. 环境导入：直接建筑与 GOB 组合使用 `preserve-origin`，四件 Titan 模型及全部直接建筑/组合 `translation=[0,0,0]`；散布/植被仍使用 `preserve-xz-bottom-y`。
2. 环境渲染：建筑默认 `anchorToTerrain=false`、`groundOffset=0`，矩阵平移 Y 使用记录 `elevationWorld`；散布/植被显式 `anchorToTerrain=true`；扫描与模型缓存键区分锚定模式。
3. 场景 QA：`scene-grounding-qa` 使用相同分派，并输出 `terrainAnchored`、`elevationAuthoritative`、`elevationUsedSource`。
4. NPC 运行时：`mob-runtime` 按 Zone 注入 terrain resolver，覆盖初刷、重生、布局位移、`moveEntity` 与 AI 移动结果协调，并公开 `sourceTableZ/resolvedZ/resolutionReason/terrainZ/sampledWater`。
5. 碰撞候选：`nif-format` 提取 `NiStringExtraData` 链；`environment-mesh` 将渲染可见性与碰撞门控拆分；`scene-collision` 状态为 `candidate-diagnostic-index-applied`、权限为 `candidate-diagnostic-only`，在 `±25` 世界单位空间候选窗口内做 C 级 XZ 凸包诊断。
6. 仍未关闭：静态建筑/平台碰撞尚未接入权威移动；`type4` 坡度分支、LinkMob 跟随者独立生成上下文、巡逻/路径水体 Z 与水面运行时仍属后续逆向边界。

## QA 工具

```powershell
cd gayax-web
node scripts/qa-scene-grounding.mjs --zone 299 `
  --focus 18907,7435 --radius 700 --detail --limit 120 `
  --output output/scene-grounding-qa-18907.json

node scripts/qa-scene-grounding.mjs --zone 299 `
  --focus 15938,8350 --radius 700 --detail --limit 120 `
  --output output/scene-grounding-qa-15938.json
```

主要字段：

- `boundsFloatingCandidate` / `boundsPenetrationCandidate`：环境悬空/穿地显式筛查；
- `boundsOverlapCandidates`：环境/桥体世界 AABB 三轴相交候选（C 级筛查）；
- `npcs.floatingCandidateCount` / `embeddedCandidateCount`：SpawnGroup 与地形差；
- `patrols.outliers`：服务端巡逻点转换本地后的地形差；
- `water.terrainIntersectionCandidates` / `terrainPenetrationCandidates`：水面与地形交界候选。

当前全 Zone 诊断报告 `gayax-web/output/scene-grounding-qa.json` SHA-256：`28417abbb146ab1b53ad5e7ca5c33ba85e7f784b586091bc875099425960c49c`。

历史焦点报告 SHA-256：

- `scene-grounding-qa-18907.json`：`913d4a8efc6161a4462c3505dd6f1793c7eb0082f24d205c9604754403ed24da`
- `scene-grounding-qa-15938.json`：`cb8dab4e9dd6f8d6f4d8c8020fe2887753f75d0255a84baca20d65d0db525fdc`

## 验证

```text
test/scene-grounding-qa.test.js: 7/7 pass
test/scene-collision.test.js: 4/4 pass
outputs/placement-reverse/assert-placement-contracts.mjs: 95/95 pass
```

- `node scripts/qa-scene-grounding.mjs --zone 299`：退出码 `0`、`zoneErrors=0`。
- `node scripts/map-seam-qa.mjs`：PASS，6 worlds / 29 seams / 0 failures。
- `node scripts/environment-render-smoke.mjs`：`status=passed`，`13/13` 断言通过（三新手村、上下文恢复、移动端）；截图位于 `gayax-web/output/playwright/environment-zone{199,299,399}.png` 与 `environment-mobile-zone199.png`。
- `node scripts/water-world-qa.mjs`：退出码 `0`、`hardFailures=0`，运行时 `0/27` 保持未接线状态。

## 后续实现

1. 在 `scene-collision` 已接入的空间候选链上恢复原版 `NiTriBasedGeom` 三角网求交与三路扫掠，替换 C 级 XZ 凸包诊断后，再接入服务端权威移动与客户端预测。
2. 闭合 `type4` 的 `FUN_00581850` 坡度分支、LinkMob 跟随者独立上下文与巡逻路径水体 Z。
3. 按 `RR-W007A` 结果完成水面运行时接线，并复核 `64/65` 交界候选。
4. 对当前 `44/1193/235` 候选与历史焦点报告做固定机位、逐可见网格复核，区分真实穿模与 C 级筛查误报。
5. 保持契约 QA、场景 QA、地图接缝、水面 QA 与浏览器渲染烟雾作为独立回归门禁。
