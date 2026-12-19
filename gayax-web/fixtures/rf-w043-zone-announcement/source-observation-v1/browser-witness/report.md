# RF-W043 地区播报浏览器验收

- 工作项：`RF-W043`；Issue：`#130`；状态：`passed`
- 执行时间：`2026-12-19T06:45:48.347Z` → `2026-12-19T06:46:15.270Z`
- 账号：`w043_browser_player`；浏览器：`C:/Program Files/Google/Chrome/Application/chrome.exe`；Node：`v24.24.0`

## 原版定位与要求

- E123：0x0047bca1..0x0047bdcf 先检查 zones.txt bit0；bit0=0 走 location 解析器，名称变化发送消息 0x1a（进入%s地区。），bit0=1 仅七个 ID 白名单直接刷新名称且不播报。
- E126：0x00587b70 以严格最近点、严格半径、flag 清除与半开 zone 回退实现 location 解析；现代本地坐标映射为 (local + serverBounds.min) * 20。
- E123：Zone 321 为 type=3、runtimeFlags=5，branch=zone-direct-name，changed=true、shouldAnnounce=false、text=null。
- 要求：199/299/399 三国新手村必须由公开 API 建角，初始进入分别命中图本萨/维奥瓦/兰蒂 location 记录并播报一次。
- 要求：普通 bit0=0 Zone 的旅行到达必须按 W043 状态机正常播报一次，且到达 toast 保留。
- 要求：Zone 321 旅行必须保留 HUD、主地图、generation 与“已传送至 水牢”到达反馈，但不得把“进入水牢地区。”写入公告区或聊天。
- 要求：浏览器必须消费 session/travel payload 的 zoneAnnouncementAuthority，并输出可回读的 branch/changed/suppressed/name dataset；离场必须对称清理。
- 要求：不得凭猜测硬编码 Zone 321 文案；运行时必须调用 W043 纯状态机。
- 验收：三村公开 API 建角、初始播报、dataset 与聊天各一次全部通过。
- 验收：299→399 普通旅行播报“进入兰蒂地区。”一次，dataset 为 location-resolver/changed=true/suppressed=false。
- 验收：399→321 清除旧兰蒂公告，dataset 为 zone-direct-name/changed=true/suppressed=true/name=水牢，聊天不含“进入水牢地区。”，HUD/主图/到达 toast 保留。
- 验收：session.ready 与 travel.arrived 载荷均携带 47/49 条 authority 且 currentZoneId 与目标世界一致。
- 验收：离场后六个公告 dataset、文本与可见态全部清理；浏览器/服务端诊断计数均为 0。

## 断言结果

- PASS `threeStarterVillagesSeededFromPublicApi`
- PASS `websocketSessionPayloadsCarryZoneAnnouncementAuthority`
- PASS `zone199InitialMatchesW043Contract`
- PASS `zone299InitialMatchesW043Contract`
- PASS `zone399InitialMatchesW043Contract`
- PASS `ordinaryTravelToZone399AnnouncesOnce`
- PASS `zone321ArrivesWithFeedbackPreserved`
- PASS `zone321DirectNameSuppressesClassicAnnouncement`
- PASS `cleanupClearsAllAnnouncementTelemetry`
- PASS `browserNetworkAndServerDiagnosticsClean`

## 关键观察

- 三村初始：进入图本萨地区。 / 进入维奥瓦地区。 / 进入兰蒂地区。
- 299→399：进入兰蒂地区。；mode=`travel`
- 399→321：文本=``；branch=`zone-direct-name`；suppressed=`true`；toast=已传送至 水牢
- WebSocket authority 消息：5

## 截图

- `rf-w043-zone-199-initial.png` · 1358487 B · 1440×900 · `88448f21546b47adf45744b52143a35b494f790f5ee661d2b799c3a8bc56c20f`
- `rf-w043-zone-399-initial.png` · 1284908 B · 1440×900 · `d14d7741de4f4e65a5040d7e95e03b473b1ea57de6fb219bd3065a45e3c9d5e2`
- `rf-w043-zone-399-travel.png` · 1283765 B · 1440×900 · `9034ee09fece76bdc75d88aaa2b3bfa7b14d0893ca8ee49df9926fb1de6f9d3b`
- `rf-w043-zone-321-suppressed.png` · 420081 B · 1440×900 · `45843e9a81f023aeace59ac3b0b41918b5d26db504b1bf39c9267bae030277e6`

## 残余与边界

- RF-W043-R01/R02：浏览器 authority 消费、三村/普通旅行播报与 Zone321 抑制已由本脚本见证；动态证据不替代 W043 确定性合同证明。
- RF-W043-R03：原版 14 步标题动画仍不在本切片；本脚本只验收文案、状态机分流、到达反馈与清理。
- location 解析器随连续移动坐标触发的 live 行为由 W043 纯状态机单测覆盖，本浏览器脚本只驱动入场与相邻旅行。
- 本脚本只读驱动既有浏览器产物，不修改 game-app.js、W042/W042B、E151-E153、共享索引、版本、数据库或 Git。
- Zone 321 的到达反馈由 HUD、主地图和 toast 保留；#zoneAnnouncement 与聊天不得出现“进入水牢地区。”。
- 浏览器截图与报告不是确定性字节产物；manifest 负责记录 exact-set 与 SHA-256。

## 复跑

```powershell
node --check scripts/qa-rf-w043-zone-announcement-browser.mjs
node scripts/qa-rf-w043-zone-announcement-browser.mjs --write
node scripts/qa-rf-w043-zone-announcement-browser.mjs --verify
```

