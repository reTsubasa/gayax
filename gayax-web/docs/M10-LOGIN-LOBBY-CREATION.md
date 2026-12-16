# M10 · 真实登录、统一角色名册、3D 舞台与三国起点

日期：2026-12-16（Asia/Shanghai）

对应证据：E52（续接 E30、E31、E38、E48、E51）  
对应链路：C39

## 结论

主游戏 `/` 已从“旧地图大厅”改为完整的客户端入口闭环：注册/登录 → 统一角色名册 → 真实 3D 角色舞台 → 创建角色的实时 3D 预览 → 三国新手村起点 → 进入世界 → 断线/重登恢复最后位置。大厅不展示 17 图目录，新角色也不能客户端自行选图或提交坐标；工作台 `/workbench` 继续承担原版数据抽取、审计与归档。

**E54 当前补充（2026-12-16）**：建角/大厅使用 11 个玩家模型、39 张脸页的真实脸部贴图，`textureId = 256 + (model - 1) * 16 + face`，仅替换 `Head` 槽材质（默认男/女 `0256.png` / `0272.png`）；名册支持删除离线角色，`DELETE /api/characters/:id` 校验归属、在线返回 `409 CHARACTER_ONLINE`、离线级联删除，弹窗 `#deleteCharacterError` 显示内联错误且可重试；角色移动恢复 HP 百分比跑速表 `50/70/84/100`（默认基准 100）、服务端 20 Hz 权威积分与浏览器 120 ms 插值。E54 `client-entry-flow` 最终 **17/17**：建角/名册/世界均真实 3D、删除 `#2` 成功、移动平均 `100.36` 单位/秒、移动帧占比 `1`、帧中位 `99.39`、最大帧间隔 `33.9ms`、重登恢复到 `(3602, 1531)`、诊断错误 0。E54 最终全量 Node 为 **388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=302995.0656`，唯一失败仍为 `zoning-points.test.js:106` 的既有 VMDK 描述符 `1887 B ≠ 1909 B`）；E52 的 14/14、339/338/1 与下方报告均降为历史基线。

本轮同时完成了原 Windows 客户端的真实登录、建角与入世动态验证：使用专用测试账号 `gayaxweb01`，实跑登录公告 → 选服 → 空角色页 → 三页建角 → 创建 `aegis` → 开始进入兰蒂世界。旧服务端仅经 SSH CLI 只读查询日志与数据库，没有操作虚拟机 GUI，也没有记录 SSH 管理凭据。

## 1. 原客户端动态证据（E52）

### 1.1 实跑流程

- 原客户端可正常登录测试账号 `gayaxweb01`，经过公告与选服后进入真实角色页。
- 空角色页提供创建入口；建角为三页式流程，第 3 页包含三国新手村：图本萨 / Gerenia、维奥瓦 / Esfargo、兰蒂 / El Ranie。
- 创建并进入的角色名为 `aegis`。兰蒂世界画面显示真实 3D 角色、盔甲与持械外观、地形、树木、营地建筑、NPC、马匹、技能栏、兰蒂 HUD/小地图，聊天区显示“进入兰蒂地区。”。
- 使用蛮族角色显式把起点切换为兰蒂后也能创建成功，说明原版并非“只能由种族强制自动落村”；种族建议与显式改选需要分开建模。

### 1.2 数据库快照

`CharDev.IChar` 中 `CharID=5` 的记录：

| 字段 | 值 |
| --- | --- |
| 账号 UID | `318420873` |
| `nativename` | `aegis` |
| `race/gender/class/model` | `1 / 1 / 8 / 0` |
| `level/exp` | `1 / 0` |
| `maxhp/maxmana/maxstam` | `200 / 99 / 50` |
| `ZoneID/BindZoneId` | `301 / 301` |
| `(xPos,yPos,zPos)` | `(28830, 21375, 312.5)` |
| `gold/skillpoint/total_skillpoint` | `0 / 0 / 0` |
| 初始物品 | 6 件：`1250, 1254, 1237, 1238, 1264, 1652` |

### 1.3 服务端日志链

- `gamed`：`DoUpEndUse()` 结束账号服票据使用后，`DoUpEnterZone: zone:399 aegis(...charid=5)`，并记录 `process_inform_friend_in(): CharID 5 connected`。
- `zoned000`：`DoUpGetZoneInfo: ZoneId=301, ip=192.168.150.128, port=48399`。
- `zoned399`：`UpEnterZone ... CharId:5`、`read_player_item(): 6 in pl`、`<ENTERZONE> CharID(5) nativename=aegis NWNOERR`，随后人数统计为 1。

这条日志链直接证明：本次客户端携带旧 `ZoneID=301` 进入，服务端 `DoUpGetZoneInfo` 返回 48399 端口，随后由 `gamed`/`zoned399` 完成 `zone:399` 入世。

### 1.4 证据文件与边界

| 证据 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `docs/evidence/original-client-lanti-entry-20261216.png` | 330,819 | `B0FC3C5B69C58849F36F17E7EB138A99B53FBA3F581F469FD74C989FEC11B10B` |
| `docs/evidence/original-client-lanti-entry-20261216.log` | 2,677 | `42C5A7AF76FAA9A687ADBE3C94C5775099716A206098692BC5394EFA07D386B3` |

- **A-确认**：`aegis` 在兰蒂完成入世；客户端截图与 `gamed`/`zoned000`/`zoned399` 日志互相印证；`301→399` 是本次动态实跑链路。
- **B-inferred**：旧 `101/201/301 → 199/299/399` 的批量映射，以及 `CreateLocID 1/3/5` 与三村的归档关系，仍是技术投影；本轮只动态证实 `301→399` 一条入世链路。
- **未采集**：完整入世握手抓包、外观滑条到模型/材质参数的逐项映射；未独立实跑 `101→199` 与 `201→299`。

## 2. Web 新入口与 API 契约

### 2.1 主游戏入口 `/`

1. 用户注册或登录后直接进入统一角色名册；原版角色排在旧 `legacy-web-profile` 档案之前，旧档案仍显式标注并回退代理外观，不占 3 个原版角色名额。
2. 选中角色时调用 `GET /api/characters/:id/stage`，在大厅 3D 舞台展示真实模型、当前装备贴图、持械挂点与最后下线位置；点击“继续冒险”进入世界。
3. 创建角色时先调用 `POST /api/character-preview` 生成实时 3D 预览，再以显式或推荐的 `starterVillageId` 调用 `POST /api/characters`。
4. 新角色进入三国新手村；之后跨图或下线，下一次登录按数据库中的最后世界与坐标恢复，而不是回到初始村或大厅地图。

### 2.2 角色创建与预览

- `POST /api/characters`
  - 接受八种族、八职业、性别、30 点自由属性与可选 `starterVillageId`。
  - 未传 `starterVillageId` 时按种族 `Realm` 推荐新手村；显式传入时可在图本萨、维奥瓦、兰蒂三国任一村中覆盖推荐。
  - 携带 `worldId` 返回 `400 WORLD_SELECTION_NOT_ALLOWED`。
  - 携带 `x/y/z/spawn/spawnX/spawnY/position/coordinates` 返回 `400 CLIENT_POSITION_NOT_ALLOWED`。
  - 非法村返回 `400 INVALID_STARTER_VILLAGE`；服务端不接受客户端坐标，也不能以裸 `worldId` 绕过三国起点。
  - 实际出生国、推荐/所选关系与 `raceRealmId` 写入 `initial_state_json.origin` 并持久化；后续跨图不丢失故乡信息。
- `POST /api/character-preview`
  - 已认证请求，接受同一套种族/职业/性别/属性分配与 `starterVillageId`。
  - 返回 `origin`、由默认装备派生的真实 `appearance`（可见 primitive 组、装备贴图选择、武器/盾牌挂点）及所选新手村对应的 `stageWorld`。
  - 与创建接口共用出生点选择校验，因此预览与真正建角不会使用不同的村庄。

### 2.3 角色 3D 舞台

- `GET /api/characters/:id/stage` 需要认证并校验角色归属；未登录返回 `401 AUTH_REQUIRED`，他人角色或不存在返回 `404 CHARACTER_NOT_FOUND`。
- 返回 `{ character, appearance, world }`。`appearance` 从当前真实背包与穿戴派生，卸下武器后重新请求会立即移除对应挂点。
- 建角预览使用 `POST /api/character-preview` 的 `stageWorld`；已有角色使用当前 `world`；两者都进入 `public/character-stage.js` 的 3D 舞台。
- 舞台复用 `createWorldRenderer` 的 WebGL2 管线，包含真实 NIF 蒙皮模型、KF 待机动画、真实装备贴图与武器/盾牌挂骨、可拖拽旋转、滚轮/按钮缩放、双击复位、响应式尺寸、WebGL 上下文恢复、并发旧请求防覆盖与 `dispose()` 清理。
- 修复 `world-renderer` 的 base skin underlay 与 appearance overlay，使女性法师腿部肤色在 3D 预览和大厅舞台均可见；最终 Chromium 像素断言为预览 `1343/2829`、大厅 `1407/4221`、背景 `0`。
- 最终浏览器复跑前修复两处交互缺陷：角色卡改为原地选择且不重建 DOM，入场按钮采用单飞票据避免重复点击；创建角色后重置手动起点为推荐村并刷新实时预览，大厅舞台延后至 `session.ready` 释放，舞台错误状态同步。修复后的前端/渲染定向回归 **44/44** 通过；`environment-render-smoke.mjs` 为排除临时改动已恢复原样，不纳入本轮变更。
- 为避免前景物件遮挡人物肖像，舞台只保留真实地形背景；显式移除 `portals`、`props`、`environmentScene`、`vegetationScene`、`interiorScene`、`obstacles`，并在状态中标记 `presentation.worldLayers = "terrain-only"`。R-031 接入真实经典植被后仍由 `prepareStageWorld` 清空 `vegetationScene`，大厅与建角预览不会叠加树干遮挡人物；世界内渲染不受影响。这不是完整主世界场景，也不代表原版大厅 UI 1:1 复刻。
- 舞台机位、灯光、布局、现代认证、HTTP API 与 WebSocket 均为 `web-replica-temporary`；原版种族外观滑条到模型/材质的逐项映射仍未采集。

### 2.4 三国起点映射

| 国家 | 新手村 | `starterVillageId` | `CreateLocID` | 旧 Zone / Portal | 现代 Zone | 出生坐标 |
| --- | --- | --- | ---: | --- | ---: | --- |
| 北海之国 | 图本萨 | `gerania-图本萨` | 1 | 101 / 10101 | 199 | `(1038, 13035.6015625)` |
| 辽野之国 | 维奥瓦 | `esfargo-维奥瓦` | 3 | 201 / 20101 | 299 | `(18611.5, 8133.400390625)` |
| 日出之国 | 兰蒂 | `elrunie-兰蒂` | 5 | 301 / 30101 | 399 | `(3830, 1375)` |

默认推荐按种族 `Realm` 映射：`Realm 1 → 图本萨 / Zone 199`、`Realm 2 → 维奥瓦 / Zone 299`、`Realm 3 → 兰蒂 / Zone 399`；玩家可显式选择另外两村。大厅不提供 17 图目录，其他地图只能进入世界后通过相邻传送门逐站抵达。

## 3. 进入世界与位置恢复

- 角色从名册进入世界时，`POST /api/tickets` 绑定角色；`session.ready` 返回数据库中的当前世界、坐标、外观、技能与装备。
- 新角色使用创建时所选新手村坐标；跨图后世界与位置由传送事务更新；移动、断线与周期保存写回 SQLite。
- 重新登录后的名册卡显示“上次下线”的世界与坐标，3D 舞台按最后位置加载对应世界地形；进入世界后恢复到同一世界和坐标，同时保留原创建故乡 `origin`。
- 浏览器验收脚本 `scripts/client-entry-flow-smoke.mjs` 在 E52 的 14 项基础上，E54 追加正面脸部材质、角色删除确认/级联与 100 速连续移动断言，共 **17 项**；当前报告覆盖注册、登录、无地图目录、三村推荐/显式改选、建角 3D 预览、女性法师腿部服饰叠层、连续建角重置、大厅 3D 舞台、重复点击仅一张票据、进入兰蒂真实环境、移动平均 `100.36` 单位/秒、删角 `#2`、断线/重登恢复 `(3602, 1531)` 与诊断错误 0。

## 4. 验证状态

### 4.0 E54 当前验收

| 验证 | 结果 |
| --- | --- |
| `client-entry-flow` Chromium | **17/17**（JSON 16,017 B / `EC6023A8817BB181D772915CE4543CC1641CFA1A641C5200B41BE94FC27E1B1A`；MD 1,824 B / `5F93D88523CF15331E58F901C9ED0F05E45A3AF5B3DF34B2F5BFC579D72ADE83`） |
| 环境/地表与植被/散布 Chromium | **13/13** 与 **19/19**，出生点可见门模型 0；详见 [ENVIRONMENT-LAYOUT.md](ENVIRONMENT-LAYOUT.md) |
| 最终全量 Node | `--test-concurrency=2`：**388 tests / 387 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=302995.0656`）；唯一失败为既有 VMDK 描述符 `1887 B ≠ 1909 B` |
| 角色/登录相关定向 | 脸部 3 项、删除 API 2 项、移动 4 项、client-detail 11+2 项均通过；真实 WebSocket 入场验证角色 `123123` 为 Lv.100、HP `8826/8826`、MP `93/93`、Zone 199 73 个 Mob |

### 4.1 已确认阶段结果

| 验证 | 结果 |
| --- | --- |
| 服务端定向测试 | **16/16** |
| 扩展后端回归 | **29/29** |
| `test/character-stage.test.js` | **8/8** |
| `character-stage + world-renderer + weapon-attachments` | **34/34** |
| `test/client-entry-flow.test.js` | 角色创建、三国显式覆盖、`origin` 保留、跨图重连与回流位置恢复进入扩展后端回归 |
| 修复后前端/渲染定向回归 | **44/44** |
| `client-entry-flow` 最终 Chromium 验收 | **14/14 通过**（完成 `2026-12-16 14:38:13`；脚本 mtime `2026-12-16 14:31:00`；含 `createdCharacterResetsManualStarterAndRefreshesPreview`、`duplicateEntryClickOpensOnlyOneTicket` 与女性法师腿部肤色断言） |
| 最终全量 Node 回归 | `node --test --test-reporter=spec --test-concurrency=2`：**339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=155236.3944`）；唯一失败为 `zoning-points.test.js:106` 期望 `1909 B` 而外部 VMDK 描述符已有 `1887 B` 漂移，非本次代码回归 |

E52 的 Chromium 与全量 Node 均已完成最终验收；E51 的 **61 文件 327/327** 为前一完整基线。早先默认高并发全量曾出现一次 `gameplay teleport` 超时，单独复跑 4/4 通过，最终 `--test-concurrency=2` 全量中该项通过。

E54 当前报告见 4.0；下列 E52 表格与脚本说明保留为历史快照。R-031 的植被 12/12 与 E52 的 14/14 均不再描述当前入口/环境验收，当前以 `client-entry-flow` 17/17、建筑/地表 13/13、植被/散布 19/19 为准。

| 最终浏览器产物 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `output/playwright/client-entry-flow-report.json` | 10,630 | `0F76EC7C16CF7ABC6793A3D9DE62984D342084F0D6AFC17548601D37E895B9DA` |
| `output/playwright/client-entry-flow-report.md` | 1,441 | `3C4165D609A5B19318C201CC863FBFE15CBF6BC978C74D6128B6C3FAFBB0C6BD` |
| `output/playwright/client-entry-lobby.png` | 1,156,849 | `48833FCCD3BDC96B031C024DA38B611770DD70F9C5D98B20B86AED1ED3025D97` |
| `output/playwright/client-entry-lobby-character.png` | 1,256,839 | `105F984FE26070D7D16EB827F453C468A3C73CE3E0E8EC6E94528374E99ACFDD` |
| `output/playwright/client-entry-world.png` | 1,751,281 | `D97F0367813022D52167B68817CC0F9AE0114F0BCD6F4A37F9AA3AC59B87AC9F` |
| `output/playwright/client-entry-restored-world.png` | 1,781,249 | `3DDAF1DD2FA20467DC140F4EF936202859AE7F9AB1037A0157E53E54E4942D6B` |

### 4.2 最终验收产物

- **最终全量 Node 回归**：已完成，`node --test --test-reporter=spec --test-concurrency=2` 为 **339 tests / 338 pass / 1 fail / 0 cancelled / 0 skipped**，`duration_ms=155236.3944`；唯一失败 `zoning-points.test.js:106` 因环境 VMDK 描述符为 `1887 B`（期望 `1909 B`）。本轮未主动修改 VMDK；环境描述符已有 `1887 B` 漂移。
- **最终 `client-entry-flow` Chromium 报告**：已完成，`14/14` 通过，报告与四张世界/大厅截图哈希见上表；脚本 mtime `2026-12-16 14:31:00` 早于报告完成时间 `2026-12-16 14:38:13`。浏览器、页面、请求与 HTTP≥400 错误均为 0。
- 该最终报告在本轮两处前端交互修复后生成，新增 `createdCharacterResetsManualStarterAndRefreshesPreview` 与 `duplicateEntryClickOpensOnlyOneTicket` 断言，同时保留 `femaleMageLegUnderlayAndOutfitOverlayRemainVisible`；修复后前端/渲染定向回归 **44/44** 通过。
- 旧 `13:58:57`（10 项）、`14:11:16`（11 项）及 `14:18:20`（12 项）报告均已作历史快照，被 `2026-12-16 14:38:13` 的最终报告覆盖，不得单独冒充最终身份。

## 5. 明确边界

- 原客户端只实跑确认了 `aegis` 的 `301→399` 入世；`101→199`、`201→299` 及三村批量映射仍为 `B-inferred`，不能写成原服务端已逐条动态验证。
- 未采集完整入世握手抓包，也未恢复外观滑条到模型/材质的精确逐项映射。
- 3D 舞台是真实模型/贴图/装备/待机动作展示与地形背景，不是原版大厅界面或完整场景的逐像素复刻。
- 主游戏入口已去除地图大厅；`/workbench` 仍是数据归档页面，不应混作玩家大厅。
- 本轮未主动修改 VMDK；运行环境中的 VMDK 描述符已有 `1887 B` 漂移（测试期望 `1909 B`），导致 `zoning-points.test.js` 出现环境性失败。旧服务端与旧客户端资源未被主动修改；本轮事实不包含 SSH 管理凭据。
