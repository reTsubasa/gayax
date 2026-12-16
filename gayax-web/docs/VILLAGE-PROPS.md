# 三国新手村陈设资产、临时布置与 WebGL 渲染

## 结论与证据边界

本轮基于 `imports/gayax-tobjects.json` 的 `TObjects` 全量只读归档，为 Zone `199`（北海之国 / 图本萨）、`299`（辽野之国 / 维奥瓦）、`399`（日出之国 / 兰蒂）抽取 14 个原版静态陈设资产、生成 25 个临时布局实例，完成 API 化并真实绘入 3D WebGL 场景。最终 `village-props-smoke` **11/11 通过**。**第二十八轮更新**：真实 TOB/GOB 建筑环境已经接入绘制（最新 Chromium 10/10）；**R-031 更新**：默认 `UseRealTree=false` 经典植被也已接入同一统一环境归档与独立渲染 pass（Chromium 12/12）。因此有三村真实 `environmentScene` 时这些临时陈设已让位，仅在无真实环境或回退场景保留；不能把本报告中的 `8/7/7` 临时陈设当作当前三村主场景或原版布局。

- **A：原版直接证据**：14 个 NIF 几何、35 张 PNG、4 个 GRS 源包与条目哈希均来自原客户端 `Resource/TObjects/*.grs`。
- **`web-replica-temporary`**：资产选择、推荐缩放、归一化、旋转朝向、足印半径、三村落点与间距规则均为 Web 复刻临时规则。
- **`TOBJECTS_JOIN_UNRESOLVED`**：尚未证明 `ObjectSpawn.objectId`、TOB 类型/ID、GOB 组表或 NIF 材质到原版场景陈设布置的对应关系；本项目没有恢复原版场景布局。

所有 `world.props` 项均固定写入 `source: web-replica-temporary`、`placementSource: web-replica-temporary`、`objectSpawnJoinStatus: TOBJECTS_JOIN_UNRESOLVED`、`assetOrigin: client-tobjects-original`、`collisionApplied: false`、`blocksMovement: false`。

## 产物

- 资产清单：`imports/gayax-village-props.manifest.json`
- 14 个静态网格包：`imports/gayax-village-props/meshes/*.json`
- 35 张客户端 PNG：`imports/gayax-village-props/textures/*.png`
- 可复现导入器：`scripts/import-gayax-village-props.js`
- 共享资产目录：`src/village-prop-catalog.js`
- NIF 静态网格构建器：`src/village-prop-mesh.js`
- 节点运行时白名单读取：`src/village-prop-assets.js`
- 确定性与安全落点：`src/village-prop-placement.js`
- 浏览器运行时 URL/矩阵契约：`public/village-prop-format.js`
- 服务端 API：`/api/village-prop-assets/*`

导入结果：14 项资产、4 个源 GRS 包、35 张 PNG、89 个带贴图子网格、6,135 顶点、5,475 三角形；原始 533 个 NIF 子网格中有 444 个没有基础槽贴图，已显式跳过，不生成替代贴图。

## 资产清单

| 资产 ID | 展示名 | 原型 | 风格 | 源包/条目 | 子网格 | 顶点/三角 | 纹理 | 临时缩放 | 足印半径 |
|---|---|---|---|---|---:|---:|---:|---:|---:|
| `ge-house-small-01` | 北海木石民居 | house-landmark | gerania | `building:/ge_1buil_s01.NIF` | 10 | 796/712 | 5 | 0.32 | 330 |
| `ge-banner-01` | 北海旗帜 | banner | gerania | `objects:/ge_flag01.NIF` | 1 | 304/346 | 1 | 0.62 | 90 |
| `ge-anvil-01` | 北海铁砧 | forge-anvil | gerania | `objects:/ge_anvil01.NIF` | 1 | 162/140 | 1 | 1 | 85 |
| `ge-torch-01` | 北海火把 | torch | gerania | `objects:/ge_torch01.NIF` | 1 | 34/56 | 1 | 2 | 60 |
| `es-house-small-01` | 辽野木石民居 | house-landmark | esfargo | `building:/es_1buil_s.NIF` | 19 | 403/181 | 8 | 0.48 | 410 |
| `es-banner-01` | 辽野旗帜 | banner | esfargo | `objects:/es_flag_01.NIF` | 4 | 347/270 | 1 | 0.11 | 125 |
| `es-stall-01` | 辽野集市摊位 | market-stall | esfargo | `objects:/es_stall01.NIF` | 4 | 799/507 | 4 | 0.6 | 200 |
| `es-tent-01` | 辽野营地帐篷 | camp-tent | esfargo | `objects:/es_tent01.NIF` | 6 | 775/576 | 3 | 0.52 | 330 |
| `el-house-small-01` | 日出木石民居 | house-landmark | elrunie | `building:/el_1buil_s.NIF` | 9 | 1518/1529 | 4 | 0.19 | 450 |
| `el-banner-01` | 日出旗帜 | banner | elrunie | `objects:/el_flag_01.NIF` | 26 | 409/616 | 1 | 0.1 | 100 |
| `el-tent-01` | 日出营地帐篷 | camp-tent | elrunie | `objects:/el_tent01.NIF` | 2 | 89/80 | 1 | 0.32 | 355 |
| `common-well-01` | 村口水井 | village-well | common | `objects:/es_well01.NIF` | 3 | 279/170 | 3 | 0.85 | 170 |
| `common-milepost-01` | 村口路标 | milepost | common | `objects:/ge_milepost01.NIF` | 2 | 190/252 | 1 | 0.45 | 90 |
| `common-barrel-01` | 木桶 | barrel | common | `objects:/ge_barrel01.NIF` | 1 | 30/40 | 1 | 1.15 | 70 |

候选审计中还确认 `ge_well01.NIF`、`ge_fountain01.NIF`、`ge_tent01.NIF` 等 NIF 存在块表数量异常，未进入可选资产包。`ge_flag01.NIF`、`ge_anvil01.NIF`、`ge_barrel01.NIF` 等模型的部分装饰子网格无贴图，导入器只保留带客户端 PNG 基础槽的子网格，并在每个网格包 `source.skippedUntexturedShapes` 与清单总览中保留数量。

## 网格包与坐标契约

每个 `meshes/<id>.json` 复用既有 `gayax-static-mesh-v1` 容器，便于沿用 WebGL 静态网格解码、批次合并和贴图缓存；同时标记：

- `packageFormat: gayax-village-prop-mesh-v1`
- `category: village-prop`
- `placementStatus.source: web-replica-temporary`
- `placementStatus.objectSpawnJoinStatus: TOBJECTS_JOIN_UNRESOLVED`

坐标从 NIF 的 `(x, y, z)` 转换为 WebGL `(x, z, -y)`，再以 `center-xz-bottom-y-at-origin` 归一化，使落点坐标代表模型足印中心、最低点位于地形高度。`sourceBounds` 保留归一化前 WebGL 边界，`bounds` 为归一化后的渲染边界。

## 三国新手村临时布局

所有落点由 `buildStarterVillageProps()` 确定性生成。每个候选点需同时通过：

1. 中心与 8 个足印采样点均不落在服务端地形禁止格。
2. 与出生点保持安全距离，且不进入任何传送门的交互半径。
3. 与已放置陈设的足印不重叠。
4. 陈设不写入 `world.obstacles`，因此不会改变既有 17 Zone / 32 实体门可达性。

当前三村共 25 个临时陈设实例（北海 9、辽野 8、日出 8）：

- Zone `199`：北海民居、村口水井、集市摊位、两面北海旗帜、铁砧、火把、木桶、路标。
- Zone `299`：辽野民居、村口水井、集市摊位、营地帐篷、两面辽野旗帜、木桶、路标。
- Zone `399`：日出民居、村口水井、集市摊位、营地帐篷、两面日出旗帜、木桶、路标。

坐标、朝向、缩放与足印半径完整写入 `imports/gayax-village-props.manifest.json` 及 `world.props`。布局仅围绕已证实的出生点投影形成三村临时村落布置，不是原版 `ObjectSpawn`；渲染已上线，但落点、缩放与足印仍为 `web-replica-temporary`，不参与碰撞或阻挡。

## 资源 API

- `GET/HEAD /api/village-prop-assets/manifest`
- `GET/HEAD /api/village-prop-assets/meshes/<asset-id>.json`
- `GET/HEAD /api/village-prop-assets/textures/<fileName>.png`

API 仅按 manifest 白名单读取已落盘文件，并对资产 ID、PNG 文件名、相对路径和字节长度做校验；不存在条目返回 `VILLAGE_PROP_MESH_NOT_FOUND` / `VILLAGE_PROP_TEXTURE_NOT_FOUND`。

## WebGL 渲染与最终验收

`world-renderer` 已从 `/api/village-prop-assets/*` 读取 14 个网格包与 35 张 PNG，按实例矩阵、贴图与透明批次绘制；陈设仍不写入 `world.obstacles`。最终 `output/playwright/village-props-report.json`（`status: passed`）结果如下：

- **三村渲染**：Zone 199 为 9/9 实例、8 个模型、17 张资产纹理绑定，实体门 6/6（1 `es_portal` + 5 `ge_portal`）；Zone 299 为 8/8 实例、7 个模型、21 张纹理绑定，实体门 6/6（1 `es_portal` + 5 `ge_portal`）；Zone 399 为 8/8 实例、7 个模型、15 张纹理绑定，实体门 5/5（1 `es_portal` + 4 `ge_portal`）。三村均为 `fallback=0`；本次陈设 smoke 当次角色/怪物为 75/75、60/60、76/76 真实模型（44/63/57 张纹理；独立新拓扑 tri-village 报告已按 2026-12-16 复跑更新为 77/77+44、59/59+62、77/77+57）。
- **资源与 GPU**：14 个模型包全部 `hasGpu=true`，逐模型 primitive/顶点/三角数与清单一致；全部陈设网格 JSON 与 PNG 响应 200，桌面及 390×844 移动端无页面、控制台、请求、HTTP 或服务端错误；移动端 Zone 199 渲染 9/9 实例。
- **404 降级**：Zone 199 显式拦截 8 个陈设模型 JSON 返回 404 时，9/9 实例安全跳过并记录 `VILLAGE_PROP_MESH_NOT_FOUND`，传送门与角色仍保持真实模型；仅出现预期 404 响应，无页面异常或致命控制台错误。
- **上下文恢复**：强制 WebGL 上下文丢失后，陈设 GPU 缓存与批次在 **1307 ms** 内重建，无额外 GPU 请求。
- **像素证据**：正常/降级 720×450 截图差分 `144,278 / 324,000 = 44.53%` 像素差 ≥ 12，`107,350 / 324,000 = 33.13%` 差 ≥ 28，平均绝对通道差 `28.00`。
- **报告身份**：`village-props-report.json` 为 117,143 B，SHA-256 `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1`；`village-props-report.md` 为 2,041 B，SHA-256 `a8f19a960485a2127c6a4a4631ed3c65ec7ff691ba0f61ff87229800d877f3b2`。
- **截图身份**：`village-props-zone199.png` `59cc10ae9e8fbf81f287a38dfcab51f64745577549b37a86505811baff218678`、`village-props-zone299.png` `9be446541cd76ea201773b4a1ba34cdb8d7453f10cf7e51f20e5395e33e713be`、`village-props-zone399.png` `9047cf86745e6485721a5e7f03b2de4c78377b26ee0ae317f617a970ac3f4013`、`village-props-zone199-fallback.png` `f89b0bf1618904eaddac43fcd3e364fd86d12428ce53f9c0d8c31767509df1c8`、`village-props-mobile-zone199.png` `d5f232b910fc3a9bd1036aa3c9c1f28da8fbb5351c5ce7603a78a0955a62ead8`。

该验收证明陈设真实绘入游戏并具备资源回退与上下文恢复，不改变以下边界：资产选择与落点仍为 `web-replica-temporary`，`ObjectSpawn` join 未闭合，未恢复原版建筑摆放，也不应用碰撞或动态阻挡。

## 验证

```powershell
node scripts/import-gayax-village-props.js
node --test --test-reporter=spec test/village-props.test.js
```

定向测试覆盖：清单与哈希闭包、全部网格 primitive/索引/法线/UV 解码、真实 GRS 独立复算样本、临时根重复导入逐字节一致、三村布局的地形/出生点/传送门/重叠约束、运行时 URL 与矩阵契约、白名单 API 和路径穿越拒绝。E54 最终全量 Node（`--test-concurrency=2`，`duration_ms=302995.0656`）为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**（唯一失败为既有 VMDK 描述符漂移）；历史陈设浏览器验收 **11/11** 仅保留为回退/上下文/降级证据。当前正常场景由 607 网格/1,208 PNG 的统一环境归档替代，E54 建筑/地表 **13/13**、植被/散布 **19/19**，详见 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md)。
