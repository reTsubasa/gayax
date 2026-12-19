# RF-W042 Zone 主地图、方向箭头与播报浏览器验收

- 工作项：`RF-W042`；Issue：`#128`；状态：`passed`
- 执行时间：`2026-12-19T05:54:07.807Z` → `2026-12-19T05:54:50.117Z`
- 账号：`w042_browser_player`；浏览器：`C:/Program Files/Google/Chrome/Application/chrome.exe`；Node：`v24.24.0`

## 原版定位与要求

- E123：原版 Zone 主图 512×512、MapFrame 540×540、Minimap 141×146、Direction 480×20/20×20；公告 messageId 26 与模板“进入%s地区。”。
- E126：原版五区路由顺序 ge→noImageBand→ep→el→es→fr、开区间、EP/ES 交换、noImage throttle 未初始化尺寸风险，以及 Y-up 投影公式均冻结为静态证据。
- E127：DirectionWidget 初始量化缓存为 0，frame 量化仅 24→0；heading 100 为 sentinel，live atlas 像素方向保持开放。
- E129：Minimap child IDs 1..4 无 id0、tier 8 行且 writer 无边界检查、UseMinimapExt 只写 +0xf8/+0xfc/+0x100。
- 要求：当前 Zone 主地图必须是玩家 HUD 的 #zoneMapCard #zoneMapCanvas，不得用 #utilityDrawer 工作台地图或 Minimap 冒充。
- 要求：主图指针位置必须按当前世界尺寸与 264×148 canvas 归一化 Y-down 投影，并输出确定性 dataset 便于复验。
- 要求：移动时箭头随真实方向向量旋转；松键后位置与最后旋转保持；首次入场与重连从 frame 0 开始。
- 要求：跨区必须换图、递增 generation、播报目标地区且不重复；399→321 保留现代播报并记录与原版 bit0 抑制差异。
- 要求：离场 cleanup 必须删除全部 W042 dataset；既有视觉、服务端、数据库与 W041 证据不得改动。
- 验收：图本萨 199、维奥瓦 299、兰蒂 399 三村均进入正确主图、5 层、覆盖率、ARIA、播报与初始 frame0 指针。
- 验收：399 移动时 pointer-state=moving / rotation-source=motion，位置与旋转匹配移动状态和 Y-down 投影。
- 验收：松键后 pointer-state=stationary / rotation-source=retained-rotation，位置保持且旋转等于最后移动方向。
- 验收：离线重登恢复 399 最后坐标，重新入场指针为 stationary / initial-frame0。
- 验收：399→321 后主图切到水牢地形回退、generation 递增、坐标 4612,1814、播报与聊天各仅一次。
- 验收：离场后 11 个 dataset 与公告状态清空；公告、工作台主图混淆与浏览器/服务端诊断均为零。

## 结果摘要

- 断言：`11/11`
- 截图：`7`
- 诊断：console `0` / page `0` / request `0` / HTTP≥400 `0` / server `0`
- 三村初始生成：`199:1, 299:2, 399:3`
- 399 停止：坐标 `3827, 1387`，旋转 `-2.8623399732707`
- 重连：`399` / `3827, 1387`
- 跨区：`321`，generation `9`，公告计数 `1`

## 断言清单

- PASS `threeVillagesSeededByPublicApi`
- PASS `zone199MainMapAndInitialPointer`
- PASS `zone299MainMapAndInitialPointer`
- PASS `zone399MainMapAndInitialPointer`
- PASS `mainMapIsNotWorldDrawerOrMinimap`
- PASS `movementProjectsPointerAndRotation`
- PASS `stopRetainsPositionAndRotation`
- PASS `offlineReconnectRestoresCoordinatesAndInitialPointer`
- PASS `crossZoneReplacesMainMapAndAnnouncesOnce`
- PASS `cleanupClearsAllHudTelemetry`
- PASS `browserNetworkAndServerDiagnosticsClean`

## 截图

- `w042-zone-199.png` · 1238319 B · 1440×900 · `1f0ec744171b4398baaf79270f0f87b5065e7d578e1dd649e97f060cda9ebcf2`
- `w042-zone-299.png` · 1482115 B · 1440×900 · `7673f0fb96d73591923303fe154969b90c27988baafe8bb2a752a4dfa3623c2e`
- `w042-zone-399.png` · 1278273 B · 1440×900 · `7d3759201436645b3b6fd7627e08485c6de4f47da5a49dfb71858bfcba583552`
- `w042-zone-399-moving.png` · 1268483 B · 1440×900 · `92e673557be631940740e8c12492232d16cc984048ee9915ef9459c91adafa79`
- `w042-zone-399-stopped.png` · 1262774 B · 1440×900 · `89e87a85189f3902d560f2b1ca8c172d9009a117bedac92a8cf11d9abd1b20b2`
- `w042-reconnect-399.png` · 1266807 B · 1440×900 · `e03bbadd105e569515af2ea009938a48ae9a6c319369fcb1280259f9bb5c0be3`
- `w042-zone-321.png` · 425101 B · 1440×900 · `d445a6e0277caa77f7e8cf4b075cf567a13ac2f61fd7e09c7f84e0699d4a661a`

## 残余与边界

- RF-W042-R01 (classicHudAssetsWired=false)：Classic MapFrame/Minimap/Direction and the five regional PNGs remain outside the public runtime; the shipped HUD main map is the W018 base-map mosaic adapter.
- RF-W042-R02 (classicRegionRoutingWired=false)：Open-interval five-region routing, EP/ES cross-wiring, noImage stack risk, and (targetX+worldX,targetY-worldY)/(4/scale) are static contracts only; the shipped map uses normalized Y-down fit.
- RF-W042-R03 (liveMinDirectionPixelsClosed=false)：The initial DirectionWidget cache=0 and static 15-degree quantizer are documented, but live MinDirection atlas-frame pixels and their projection onto the main map remain unobserved.
- RF-W042-R04 (locationTriggerWired=false)：location.txt nearest-radius triggering, strict distance < radius*100, tie retention, zone fallback, and current modern local-coordinate mapping are not wired into the browser runtime.
- RF-W042-R05 (useMinimapExtWired=false)：UseMinimapExt payload fields, Minimap child IDs 1..4 with no id0, tier rows 0..7, unchecked original writer behavior, and flags transitions remain outside the public main-map adapter.
- RF-W042-R06 (classic321SuppressionMatched=false)：Classic Zone 321 has runtimeFlags bit0=1 and a direct-name whitelist path that suppresses the location resolver and 0x1a announcement; the modern travel flow still emits 进入水牢地区。 for observed cross-zone identity.
- 本报告只验收当前 Web HUD 主图与确定性指针投影，不宣称原版 MapFrame/Minimap/五区 PNG 或原版投影已 1:1 接线。
- 原版 bit0 白名单可能抑制 Zone 321 的 0x1a 公告；当前 Web travel 流继续播报“进入水牢地区。”并保持 RF-W042-R06 开放。
- W041 仍固定修改前 game-app.js；本切片不改 W041，最终由 root 协调 post-W042 重 pin。
- 未修改数据库持久化、服务器、资产、共享索引、版本、Git 或 W041/W036/W038/E144/E147/E148 夹具。

## 复跑

```powershell
node --check scripts/qa-rf-w042-zone-map-hud-browser.mjs
node scripts/qa-rf-w042-zone-map-hud-browser.mjs --write
node scripts/qa-rf-w042-zone-map-hud-browser.mjs --verify
```

