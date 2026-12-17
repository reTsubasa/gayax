# 第十二轮：ZoningPoint、组合区映射与 49 Zone 权威传送

> 后续口径：本文的 49 文件 254/254 与 8 份 Chromium **83/83** 为 E48 当轮历史基线；现行 E49 为 51 文件 274/274，并行 M5 已确认 `tri-village`、`portal-gates`、`main-port-fixed` 与 `m5-full-loop` 四份复跑，见 [第二十六轮记录](2026-12-16-13-E39精确MobAI兼容接入.md)。

> 轮次日期：2026-12-16  
> 对应证据：E48（并回填 E31、E38、E42、E45、E47 的现行边界）  
> 对应链路：C16、C23、C30、C34、C35  
> 执行范围：只读检查原 VMDK/MySQL、Ghidra 只读反编译、`gayax-web` 归档/源码/测试/工作台与正式 3000 服务；不修改原客户端、原服务端、VMDK 或 MySQL 原镜像。

## 一、本轮目标

1. 从 `NewWorld.ZoningPoint` 原始 MyISAM 三文件恢复完整传送记录，替代旧 Web 推导拓扑。
2. 用 `zoned` 组合区函数证据闭合 Zone 499 与 410 的关系，删除 `410↔599` 等无证据边。
3. 建立三国新手村到全部 17 个活跃地图的权威逐站路线，并归档 `199↔599` 票券条件。
4. 统一归档 49 个客户端 Zone 状态，在工作台与文档中明确“活跃可玩、旧拆分、服务端专用、名称占位”的分层。

## 二、输入与核心产物身份

| 文件 | 大小 | SHA-256 / 读数 | 说明 |
| --- | ---: | --- | --- |
| `gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm` | 归档原件 | 见 `ZoningPoint.provenance.json` | 17 字段、固定行宽 63 B |
| `gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD` | 归档原件 | 见 `ZoningPoint.provenance.json` | 110 条物理记录 |
| `gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYI` | 归档原件 | 见 `ZoningPoint.provenance.json` | 索引原件 |
| `gayax-web/imports/gayax-zoning-points.json` | 236,956 B | `16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc` | 110 原始行 + 结构化记录 + 图与证据 |
| `gayax-web/imports/gayax-zoning-points.manifest.json` | 清单 | 见文件 | 输入/输出大小、哈希与计数 |
| `gayax-web/imports/gayax-portal-assets.json` | 43,625 B | `982b6b307203117c282a343eae28415a142c453b57caac4955d51fc57b2922e6` | 按 36 门口径重建 |
| `gayax-web/scripts/import-gayax-zoning-points.js` | 导入器 | 可确定性复跑 | 支持 `--extract` 与原表解析 |
| `gayax-web/test/zoning-points.test.js` | 测试 | 通过 | 原表提取、组合区、票券、确定性复现 |
| `gayax-web/src/travel-network.js` | 运行时 | 17 节点/18 边/36 门 | 直接读取归档并暴露证据/票券元数据 |

## 三、新事实

### 3.1 `ZoningPoint` 原始数据

- 表共 **110 条物理行、63 B/行、17 字段**；每行保留原始偏移、状态字节、原始十六进制与 SHA-256。
- 17 个活跃 Zone 范围内直接得到 **34 条有向记录、17 条双向边**；`410` 的直接记录落在旧布局 Zone `400/403/407`，因此直接子图只有 16 个节点连通。
- `need_itemtype` 枚举标签为 `storage=1`、`disappear=2`。票券条件为：
  - `199→599`：物品 `2031 [票]赤色沙漠之岛`；
  - `599→199`：物品 `2030 [票]荷雷森港口`；
  - 两向均为 `needItemType=2(disappear)`，精确原版运行时消耗分支尚未动态验证。

### 3.2 组合区 `499↔410`

- Ghidra 只读反编译确认：
  - `is_combined_zone` `0x080e6d34`：`zoneId % 100 > 0x59`；
  - `get_player_split_zoneid` `0x080e6d84`：按玩家坐标在同百位段匹配子区；
  - `adjust_current_zone_location` `0x08072d34` 与 `adjust_current_zone_location_97` `0x08072e40`：组合区无地点名时调用上述映射。
- Zone 410 bounds `(10000,25000)-(15000,30000)` 完整位于 Zone 499 `(0,13000)-(25000,35000)`。
- 因此新增 1 条 `server-combined-zone-split-mapping` 边 `499↔410`；它不是直接 `ZoningPoint` 行。`410↔599` 没有证据，已删除。

### 3.3 现行权威拓扑

- **17 节点、18 无向边、36 有向门**：17 条 `server-zoning-point` + 1 条 `server-combined-zone-split-mapping`，`webDerivedEdges=0`。
- 具体邻接：
  - `199`：`120, 121, 122, 299, 499, 599`
  - `299`：`199, 220, 221, 222, 399, 499`
  - `399`：`299, 320, 321, 322, 499`
  - `499`：`199, 299, 399, 410`
  - `410`：`499`
  - `599`：`199, 520`
- 相对旧快照：新增 `121↔131`、`199↔299`、`299↔399`、`199↔599`；删除旧错误边 `199↔131` 与 `410↔599`。
- 36 个门中，6 个与既有原版 Portal 锚点精确重合（`199↔120`、`299↔220`、`399↔320`）使用 `es_portal`，其余 30 个门位使用 `ge_portal`；门位/触发时点仍为 Web 实现，但目标由权威边固定。

### 3.4 三村与路线

- 三国固定出生点保持：
  - 北海之国·图本萨 → Zone 199 `(1038, 13035.6015625)`；
  - 辽野之国·维奥瓦 → Zone 299 `(18611.5, 8133.400390625)`；
  - 日出之国·兰蒂 → Zone 399 `(3830, 1375)`。
- 三村到 Zone 599：
  - `199→599`：1 跳，票 2031；
  - `299→599`：`299→199→599`，2 跳；
  - `399→599`：`399→299→199→599`，3 跳；
  - 反向 `599→199`：票 2030。
- 当前运行策略：票券条件已归档并返回前端提示，但 **临时放行、不强制、不扣除**，不得写成票券系统已恢复。

### 3.5 49 个客户端 Zone 档案

- **17 个活跃可玩**；
- **29 个旧版拆分并入现代大区**，不是独立可玩地图；
- **1 个仅服务端自由市场 Zone 420**；
- **2 个客户端名称占位 Zone 1 / 107**。

## 四、测试、工作台与浏览器验收

- 全量 Node：**49 个测试文件、254/254 通过、0 失败、0 跳过**；覆盖原表提取、110 行/17 边/34 方向、组合区 `499↔410`、删除 `410↔599`、49 Zone 分层、三村与 17 图可达、票券元数据、36 门全遍历及服务端距离/固定目标/冷却/重连。
- 工作台：新增 49 行 Zone 状态档案、18 边/36 门/17+1+0 证据统计、票券条件与组合区映射说明，并保留既有装备/动画/NPC/TObjects 区。
- 2026-12-16 最终 Chromium 共 **8 份专项报告、83/83 断言通过**。正常链路的浏览器控制台、页面、请求失败、HTTP ≥ 400 与服务端 `logger.error` 均为 0；`portal-models` 的模型 JSON 404 回退与 `village-props` 的模型 JSON 404 降级由脚本主动注入，按预期记录 `PORTAL_MODEL_NOT_FOUND` / `VILLAGE_PROP_MESH_NOT_FOUND`，没有致命异常或产品问题。

| 报告 | 字节数 / SHA-256 | 断言 / 耗时 | 现行结果 |
| --- | --- | --- | --- |
| `gayax-web/output/playwright/portal-gates-report.json` | 493,996 B / `77ed2be0bc930e24d7fe2340a5a9cb8e69182ebe9a52910de6ca889c91d826a6` | **7/7** / 54.24 s | Zone 199 出生点显示 `gate-zone-120` 与 Portal 10101/ZoningPoint 证据，按 `F` 进入 Zone 120，再点提示返回 Zone 199；Zone 120 为 78/78 真实模型；返回大厅自动选中到达地图。 |
| `gayax-web/output/playwright/portal-models-report.json` | 11,856 B / `9d47731d29037c2dea7ffc3ff01c306345b62f771486309c6fb07501abb4153a` | **9/9** / 63.64 s | `es_portal` 494 顶点/428 三角/2 贴图，`ge_portal` 497 顶点/782 三角/2 贴图；Zone 199 为 6/6（1 `es_portal` + 5 `ge_portal`）、Zone 120 为 1/1 `es_portal`、Zone 499 为 4/4 `ge_portal`；注入 404 后 4/4 回退并记 `PORTAL_MODEL_NOT_FOUND`，透明 pass 已执行。 |
| `gayax-web/output/playwright/tri-village-report.json` | 86,908 B / `25610a6f518a21c554f9fddfeed1b7ebc631d6dccd150d1521b79580fc3487ed` | **7/7** / 68.79 s | 图本萨 76/76+44 纹理、维奥瓦 58/58+63 纹理、兰蒂 77/77+57 纹理，均 `fallback=0`，出生偏差 `0.002/0.000/0.000`；地图抽屉邻接与到 599 的 1/2/3 跳逐站规划及票券提示通过。 |
| `gayax-web/output/playwright/village-props-report.json` | 117,143 B / `c984a1e6694db1583863c175614aca741527d65ef7904fbf2dd0606a933a99a1` | **11/11** / 56.91 s | 三村 25/25 实例、实际 8/7/7 个模型与 9/9、8/8、8/8 个实例；实体门 6/6、6/6、5/5；注入 404 后 9/9 实例安全跳过；WebGL 上下文丢失后 1,307 ms 恢复；720×450 差分 44.53%/33.13%、平均通道差 28.00；390×844 移动端 9/9。 |
| `gayax-web/output/playwright/skill-effects-report.json` | 18,934 B / `30add6a94b50d401e870e9f22fb3fd8d2d3314fb8e81b58b55bba0f228a7cbec` | **12/12** / 42.03 s | 主动 19 可施放并入快捷栏；学习被动 7 扣技能点 `2→1`、不生成施放按钮且不改属性/资源；工作台正确区分主动临时映射、A/B 证据、被动、系谱、62 未确认与 79 系统专用。 |
| `gayax-web/output/playwright/workbench-npc-archive-report.json` | 130,651 B / `293205da495da1383d5784a2a6dda542d30d5ce4be88bb3c908845467709a7fa` | **12/12** / 7.77 s | 展示 49/49 Zone 档案（17 活跃/29 旧拆分/1 服务端市场/2 占位）、17/18/36 与 17+1+0 证据、票券规则、NPC/PatrolNode/商店/任务归档；桌面与移动端无横向溢出或网络错误。 |
| `gayax-web/output/playwright/main-port-fixed-report.json` | 76,015 B / `1e8be0fc07d5a8eb66c3e28df96ff1d869e48aab40adbc682486eb3bdbe96130` | **9/9** / 87.71 s | 主线 3000 默认选中 Zone 120，`星辉旅者` 排在旧档案 `123` 前且旧档案显式标注；桌面 76/76+32 纹理（`p0008=1`），移动端 72/72+32 纹理；Zone 299 118/118+72 纹理且 `m1001=10`；工作台 95 行动画索引与 4 张 256×256 贴图正常。 |
| `gayax-web/output/playwright/m5-full-loop-report.json` | 457,580 B / `60a8c21d23b54dc6a477badf6f531712574f90c6a63dda1f77d27a3fa4dd277e` | **16/16** / 217.09 s | 建角进入 Zone 199；5 次普攻全部命中绿纹蛇并击杀，获 12 经验/80 金币/腐烂双手斧并升至 Lv.2；学习并施放双手攻击（7 MP）；卸装/重装旅行者盾护甲 `17→16→17`；沿 `199→499→299` 换图且重连保留进度；390×844 移动端 59/59+63 纹理、轻触选中水蜥蜴，无横向溢出；错误均为 0。 |

- 现行截图：`portal-gates-zone199.png`、`portal-gates-zone120.png`；`portal-models-zone199.png`、`portal-models-zone120.png`、`portal-models-zone499.png`、`portal-models-fallback.png`；`tri-village-{tupensa-zone199,vioiva-zone299,landi-zone399}.png`；`village-props-{zone199,zone299,zone399,zone199-fallback,mobile-zone199}.png`；`skill-effects-{game-drawer,workbench}.png`；`workbench-npc-archive-{desktop,desktop-viewport,mobile,mobile-viewport}.png` 与 `workbench-zone-archive-{desktop,desktop-viewport,mobile,mobile-viewport}.png`；`main-port-fixed-{demo-star,workbench-assets,mob-m1001,mobile-star,mobile-workbench-assets}.png`；`m5-desktop-*.png` 与 `m5-mobile-*.png` 共 19 张。
- E42–E47 的旧 16 边/32 门、6 锚点/26 门位及旧报告哈希只作历史，不得冒充 36 门现行证据。

## 五、修正的现行文档

- 链路表：`01-链路总表.md`、`链路总表.csv` 更新 C16/C23/C24/C30/C32/C33/C34，新增 C35。
- 系统协议：`02-系统与协议.md` 重写 M5 传送章节与现行边界。
- 证据台账：`03-证据台账.md`、`证据台账.csv` 更新 E29/E31/E34/E36/E38/E42/E43/E45/E46，新增 E48，并将 E47 标为第十一轮历史。
- 研发与任务：`04-同类游戏研发蓝图.md`、`05-后续分析任务.md`、`07-Web重制项目.md`、`README.md` 统一现行口径。

## 六、明确边界

1. 只有 17 个活跃 Zone 可玩；29 个旧拆分、420 和 1/107 不是 49 张独立可玩地图。
2. `499↔410` 是组合区子区映射，不是直接 ZoningPoint 行；不得恢复 `410↔599`。
3. 票券 `disappear` 精确消耗分支未验证，当前临时放行不强制不消耗。
4. 30 个门位与触发时点仍是 Web 实现；门 UV/动画控制器、`el_portal`/`ge_fire02`/`portal_1`、精确碰撞/动态阻挡、`do_event_teleport` 事件链与跨重连冷却持久化仍待完成。
5. 旧 Zone 101/201/301 未原生运行，其余原版玩法、精确战斗/成长公式与装备剩余边界保持既有台账说明。
