# R-055 · 低延迟战斗反馈、渲染预算、骨骼热路径与装备高亮

> 日期：2026-12-17
> 证据：E63（续接 E62；R-055）
> 链路：C50
> 范围：把技能 VFX/跳字压到可读的 320 ms Web 时间线，修正移动目标爆点投影和黑底 PNG 混合；降低大画布 MSAA、骨骼分配和候选排序开销；为角色装备增加真实附件名、独立高亮与聚焦/复位视角；附带接入原版 `uidata.grs` 的 13 张 UI 图标图集。未操作虚拟机 GUI，未修改原客户端、旧服务端、资源包或 VMDK。

## 1. 结论

1. **战斗反馈改为低延迟可读时间线**：`web-replica-readable-vfx-v3` 将 Art 延迟压缩到最迟 `320 ms`，同时保留 `originalDelayMs/webDelayMs/timingMode` 诊断。Art 31 在浏览器样本中以约 `44/83/320 ms` 显示 `0065_00 → 0026_00 → 0027_00.png`，命中跳字立即出现，WAV `fire_cast1/fire_hit2` 正常请求；待显爆点会在移动目标当前投影处重算，样本目标名字牌移动 `168.8 px` 后 `hitOffsetFromCurrentTargetPx=0`。
2. **移除造成黑块和 GPU 开销的视觉因素**：`.combat-fx-layer` 不再用 `isolation: isolate`，使原版黑底贴图的 `screen` 混合重新生效；普攻 near-black ratio 为 `0.001`，火控制施放/命中为 `0.0178/0.0024`。
3. **性能热路径进一步收敛**：1440×900/DPR1 渲染面为 `1,296,000 px` 并关闭 MSAA；`ACTOR_POSE_UPDATES_PER_FRAME=2` 限制骨骼姿态更新，采样 scratch/矩阵/调色板改为原地复用，无高亮目标时不再逐帧排序候选；`selectRenderableActorEntries()` 对全部候选规模使用同一切片器保证玩家自身首位，姿态异常也消耗姿态预算。最近成功性能样本为 **14/14**：静置 `86.86 FPS`、移动 `124.48 FPS`、移动均速 `100.97`、Long Task `0`；战斗期 `29.97 FPS` 与基线 `29.97 FPS` 持平，loop P95 `7.9 ms`、render P95 `6.8 ms`、`actorPoseUpdates.max=2`。收口前两次性能复跑受系统/GPU 抖动影响出现单次 `120–425 ms` 长任务并失败，不将上值写成最终通过结论。
4. **装备不再是“只有资源计数”**：角色抽屉显示真实挂载名 `1039 节锤`，自身装备高亮默认 `0.64`、近景 `0.82`，新增装备聚焦与复位相机。最近成功装备样本 **10/10**，聚焦裁切 changed/strong `265,691/122,172`，复位漂移 `1,847/462,400`；并发装备/卸下用 `inventoryMutationSeq` 令牌丢弃过期响应，`commitInventorySnapshot` 同时作废在途背包 reload。
5. **附带原版 UI 图标接入**：`uidata.grs` 的 4 组 13 张 `320×320` 图集、1,300 个 `32 px` 单元已确定性归档并解码，Item/Skill 图标接入背包、当前装备、快捷栏和技能列表；客户端等待 manifest 和图集列表就绪，异常时降级占位，manifest 晚到会刷新快捷栏。
6. **边界与收口状态**：`v3` 不是原版时序；性能样本只代表本机 1440×900 无头 Chrome 的成功样本，且收口复跑出现环境抖动失败；装备样本只证明当前 `1039 节锤` 与聚焦视角。二轮定向 **28/28** 通过；前次全量 Node 为 **551/550/1**（`duration_ms=67955.2166`），二轮修复后的最终全量计数与报告哈希待收口复跑统一补录，既有外部 VMDK `zoning-points.test.js:106` 的 `1887 !== 1909` 不得伪写成全绿。

## 2. 原版依据与 Web 映射

| 子系统 | 原版 / 逆向证据 | R-055 Web 实现 | 保留边界 |
| --- | --- | --- | --- |
| Art 技能反馈 | `Art.{frm,MYD}`、`artPlan`、原版 PNG 帧、WAV、原版延迟字段 | 保留原版资源与帧顺序，将延迟映射为最迟 320 ms 的 Web 可读时间线；跳字立即、待显爆点按目标当前投影重放 | `web-readable-accelerated-art-timeline` 非原版时序；精确事件帧/3D 粒子/morph/内嵌 DDS 仍未闭合 |
| 战斗叠层 | 原版黑底特效 PNG、WAV 音效 | 不隔离战斗层堆叠上下文，让 CSS `screen` 正常合成；请求原版 WAV 并在清场时取消排期 | CSS 混合/亮度/光晕仍是 Web 可读性管线 |
| 动画模型 | NIF 绑定、KF 轨道、骨骼世界矩阵与 GPU 调色板 | 复用采样 scratch 与原地 pose/palette 目标缓冲，按距离/活动状态降频，单帧姿态更新预算 2 | 每顶点权重仍限制为 4，TBC 为近似；未做低端 GPU 认证 |
| 渲染表面 | 原版桌面客户端分辨率/抗锯齿配置未逐项恢复 | 像素预算 3.6M；超过 1.2M 像素或高 DPR 关闭 MSAA，暴露 `renderSurface` 遥测 | MSAA 阈值是 Web 性能启发式，不是原版图形设置等价 |
| 装备展示 | `Item` 外观、`Dummy_*` 骨架、原版装备 NIF/PNG | 显示真实挂载名，自身装备独立高亮，提供按角色朝向的装备聚焦与复位 | 不自称所有物品/视角都有同等辨识度；逐件轴向/尺度校准仍待继续 |
| UI 图标 | `Resource/Lang/936/uidata.grs` 的 `item/armor/wepon/spell` 图集与 `0x00GGSSRC` 编码 | 引入 13 张图集与客户端解码器；Skill/Item 图标进入主要 UI；兼容 `0x10000` 占位；提供可复现 `ui-icons-smoke.mjs` | 自动回归覆盖装备卡片、背包项与响应可用性，不是 1,300 单元逐格像素矩阵 |

## 3. 战斗特效、跳字与音效

### 3.1 v3 时间线

- `public/combat-feedback.js` 导出：
  - `COMBAT_FEEDBACK_READABILITY_MODE = 'web-replica-readable-vfx-v3'`
  - `WEB_COMBAT_FEEDBACK_TIMELINE_MS = 320`
  - `WEB_COMBAT_FACTOR_PROVENANCE = 'web-readable-accelerated-art-timeline'`
- Art 延迟不再让客户端等 2.5–2.9 秒才显示反馈；报告同时记录原始延迟与 Web 延迟：
  - Art 31 `start`：`originalDelayMs=400`、`webDelayMs≈44`
  - `charge`：`750 → 83 ms`
  - `hit`：`2900 → 320 ms`
- 伤害跳字的 `webDelayMs=0`，用户先看到伤害数字，再在该 Web 时间窗内看到阶段特效；数值动画和徽章动画分开排期，reduced-motion 关闭动画但保留文字和颜色。
- `pendingVfx` 在等待期间保留隐藏槽位；目标移动时，命中/爆点在显形瞬间重新取得当前 actor 屏幕投影。样本目标名字牌移动 `168.8 px`，命中框中心与当前名字牌中心偏差 `0 px`。
- `clear()` 同时清理 DOM 计时器、帧计时器和尚未触发的 WAV 定时器；音频请求 `fire_cast1.wav`、`fire_hit2.wav` 返回 `200/206`。

### 3.2 浏览器验证

`combat-feedback-smoke.mjs` 为 `status=passed`，覆盖：

- 普攻：`-16`、`0003_01.png`，HP `5000→4984`，changed/strong `12,484/8,812`，visible-after `45.8 ms`，near-black `0.001`。
- Art 31：首帧 `26.6 ms`、`0065_00/0026_00/0027_00.png`；cast changed/strong `10,457/7,357`，hit `13,435/9,231`。
- Art 31 终审复跑：技能 `visibleAfterMs=19.7 ms`；cast changed/strong `10,682/7,516`（near-black `0.0178`），hit `14,216/9,741`（near-black `0.0024`）。
- 移动目标：待显爆点重投影误差 `0 px`，此前位置偏移为 `168.8 px`。
- reduced-motion：changed/strong `27,179/21,387`，玩家受击 `-17` 展示完整。
- 怪物攻击：闪避文案/减伤状态、暴击 `-15` 与 HUD tone 均可见。
- 移动端 390×844：跳字字号 `20.28 px`、徽章 `9.6 px`、斩击框 `70.3906 px`；槽位回收 `recoveredSlots=0`。
- 浏览器控制台、页面、请求失败、失败响应与服务端错误均为 0。

### 3.3 战斗期性能采样

| 样本 | 平均 FPS | loop P95 | render P95 | actorPoseUpdates.max | active VFX max | Long Task |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 战斗前基线 | 29.97 | 6.2 ms | 5.0 ms | 2 | 0 | 0 |
| Art 31 战斗期 | 29.97 | 7.9 ms | 6.8 ms | 2 | 3 | 0 |

无头 Chrome 在该夹具中稳定在约 30 Hz rAF；与基线相比，技能激活没有增加可测的长任务或帧率跌落。该结论只适用于本样本，不代表低端硬件、高密度多人战斗或长时间运行。

## 4. 渲染预算与骨骼热路径

### 4.1 画布像素与 MSAA

- `resolveRenderSurfaceSize()` 以 3,600,000 像素为上限计算有效 DPR，避免高 DPI/大画布无界放大。
- `resolveContextAntialias()` 仅在 `pixelCount <= 1,200,000` 且请求 DPR `< 1.5` 时开启 MSAA。
- 1440×900/DPR1 的首个绘制缓冲由 `canvas.clientWidth/clientHeight` 预先确定，不再额外读取 `getBoundingClientRect()`；布局读取仍只保留在 `resize()`。
- `renderSurface` 遥测进入运行报告：CSS `1440×900`、像素 `1440×900`、`pixelCount=1,296,000`、`antialias=false`、`budgetLimited=false`。

### 4.2 骨骼、调色板与候选排序

- `public/skeletal-animation.js` 提供 `createSkeletalSamplingScratch()` 与 `buildSkeletalPoseInto()`；测试证明：
  - 原地关键帧采样与旧分配式算法逐位一致；
  - 多次交错采样不会串写 scratch；
  - 原地 pose 路径与旧实现逐项一致；
  - 热路径不再调用旧分配式 `buildSkeletalPose`。
- `public/world-renderer.js` 每帧最多更新 2 个角色骨骼姿态；其余写入 `actorPoseBudgetDeferred`，防止大量同屏角色在一个 rAF 中集中占满主线程。
- `selectRenderableActorEntries()` 对全部 `renderableActors` 走同一切片器，未超过 640 个时也稳定保留玩家自身首位；姿态异常同样计入 `ACTOR_POSE_UPDATES_PER_FRAME` 预算；回归覆盖 640+ 候选与大列表首位稳定性。
- 调色板按主角/高亮、距离与活跃状态使用 `33/66/100 ms` 档位与相位错峰；静止远处角色进一步降频。
- 角色候选在进入视锥筛选时预计算 `posePriority`；只有存在 `highlightedId` 时才按优先级/距离排序，避免普通战斗每帧分配比较器闭包。

### 4.3 性能结果

`runtime-performance-smoke.mjs` 最近一次成功样本为 **14/14**；收口复跑受系统/GPU 抖动影响出现单次 `120–425 ms` 长任务并失败，下列数值只作成功样本记录，不是最终通过结论：

- 静置：`86.86 FPS`；gap P95 `21.1 ms`；loop P95 `5.1 ms`；render P95 `4.5 ms`；Long Task `0`。
- 移动：`124.48 FPS`；均速 `100.97`；逐帧速度 P05/中位/P95/max = `100/100/106.49/131.71`；移动帧比 `1`；首移动等待 `7.9 ms`；loop P95 `5.1 ms`；Long Task `0`。
- 地形、渲染面预算、姿态预算、灯光上传、预测时钟、固定子步配置和浏览器/服务端诊断断言全部通过。

本轮没有把 MSAA 或本地样本包装为“所有设备 60 FPS”；也不外推移动端实战、WAN 或长时稳定性。

## 5. 装备渲染与近景

### 5.1 用户可见变化

- 角色抽屉列出真实附件名，本机角色样本为 `1039 节锤`，并确认对应真实网格已进入 GPU。
- 自身装备使用独立高亮参数：普通第三人称视角 `0.64`，装备近景 `0.82`，与武器/盾牌原有材质混合分离。
- 新增装备聚焦与复位按钮；聚焦前保存相机，聚焦使用固定正面规格，复位后回到之前镜头。

### 5.2 浏览器验证

`equipment-view-smoke.mjs` **10/10**：

- `characterHasRealEquippedHammerOnGpu=true`
- `characterDrawerListsRealAttachmentName=true`
- `focusButtonEntersEquipmentView=true`
- `resetButtonRestoresPreviousCamera=true`
- 聚焦相机：`yaw=-π`、`pitch=0.14`、`distance=15`、`heightOffset=7.25`、水平 FOV `80°`
- 像素（680×680）：基线→聚焦 changed/strong `265,691/122,172`；聚焦→复位 `264,576/121,207`；基线→复位漂移 `1,847/938`
- 无浏览器或服务端错误

边界：当前报告只验证 `1039 节锤` 与当前角色/镜头，不能外推全部物品、种族、动作或默认距离。`weapon_ammo`、条件槽、`NiPixelData`、Path bank/roll 与逐件原版轴向/尺度仍是未闭合项。

## 6. 附带原版 UI 图标

### 6.1 数据来源与解码

- 源包：`Resource/Lang/936/uidata.grs`，`15,916,169 B`，SHA-256 `ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c`，`/uidata` 根下有 108 个条目。
- 4 组、13 张 `320×320` PNG 图集，每张 `10×10` 个单元格（`32 px`），共 `1,300` 个单元；图集 PNG 合计 `1,162,393 B`。
- `0x00GGSSRC` 编码：`GG` 选择图集组（1 item、2 armor、3 wepon、4 spell），`SS` 为 sheet，`RR/CC` 为行/列；`0x10000` 等无图标占位返回 `null`，不误显示 row0/col0。
- 生成清单位于 ignored 的 `imports/gayax-ui-icons.json` 与 `imports/gayax-ui-icons/atlases/`；清单 `11,047 B`，SHA-256 `a326265c2d8c99a706bada297b94dade81b046f4196d4ad2e567dc7b9b6453c3`。

### 6.2 API 与客户端

- `GET/HEAD /api/ui-icons/manifest` 返回归档摘要与图集索引。
- `GET/HEAD /api/ui-icons/atlases/:file` 只接受清单中的 PNG 文件名，支持大小写别名并拒绝未知组/页、后缀扩展与路径穿越。
- `public/ui-icons.js` 解析图标码并生成 CSS sprite 定位；`public/game-app.js` 将原版图标接入背包物品、当前装备卡、快捷技能槽与技能列表，在掉落、切角、卸载装备等变化后刷新相关视图；manifest ready 与图集列表未就绪时不绘制坏背景，异常时降级占位，manifest 晚到会刷新快捷栏。
- 装备/卸下请求使用 `inventoryMutationSeq` 令牌丢弃并发乱序返回的旧响应；`commitInventorySnapshot` 同步递增快照并作废在途背包 reload，避免旧异步读取回写当前 UI。
- 导入器 `scripts/import-gayax-ui-icons.js` 校验源包哈希与条目唯一性，按确定性顺序输出清单与图集。
- `scripts/ui-icons-smoke.mjs` 在 Chromium 中验证角色装备卡片、背包图标与 `/api/ui-icons/*` 响应，并保存脱敏报告与截图。

### 6.3 验证与证据

- `ui-icons` 解码/API、游戏壳层与降级逻辑包含于 Node 回归；二轮定向 **28/28** 通过，覆盖并发装备令牌、全规模自身置首与姿态预算回归。
- 浏览器冒烟：`ui-icons-smoke.mjs` 通过；报告 `ui-icons-report.json` `3,969 B / 9732874622e68888ba0405dab2e3c1dd70fee0e0922b5553a700f1bfaf988cac`，覆盖 6 张装备卡片、8 个背包项、6 个 `ui-icons` 响应，无浏览器/服务端错误。
- 截图：`ui-icons-character-drawer.png`（`1,043,348 B / af689af5…509ce8e18457`）、`ui-icons-inventory-drawer.png`（`1,252,669 B / 7f4c6f1c…77b26da2ba3`）。

## 7. 验证状态与产物身份

### 7.1 Node 与静态检查

| 验证 | 结果 | 口径 |
| --- | --- | --- |
| 二轮终审修复 | 定向 **28/28** | `inventoryMutationSeq`、`commitInventorySnapshot`、全规模 `renderableActors` 自身置首、姿态异常扣预算、图标 manifest 晚到刷新；最终全量待收口复跑 |
| 全量节点（前次记录） | **551 tests / 550 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=67955.2166`） | 唯一失败为既有外部 VMDK `zoning-points.test.js:106` 的 `1887 !== 1909`；二轮修复后的最终计数与日志哈希待补录，不得写全绿 |
| 浏览器 smoke | 最近成功样本通过；性能收口复跑失败 | 性能最近成功 **14/14**，但收口两次出现单次 `120–425 ms` 长任务失败；战斗反馈、装备近景、UI 图标的最终顺序复跑身份待主控补录 |

### 7.2 浏览器/报告

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 运行时性能 | **14/14** | `runtime-performance-report.json` |
| 战斗反馈 | `status=passed` | `combat-feedback-browser-report.json`，报告无 `assertions` 数组；脚本内断言覆盖战斗性能与移动目标重投影 |
| 装备近景 | **10/10** | `equipment-view-report.json` |

### 7.3 产物与归档哈希

| 上一轮已读产物（最终顺序复跑后以主控补录为准） | 字节 | SHA-256 |
| --- | ---: | --- |
| `gayax-web/output/playwright/runtime-performance-report.json` | 93,999 | `54ae9f8fee7f615f8c06b89011c565bf34eb9b507341090d7d243b37a2fd436f` |
| `gayax-web/output/playwright/runtime-performance-report.md` | 2,098 | `2faf1b2d18c2ab183a3e624776fb9da2f8619f801f8d1193f5c12f279c1cdc19` |
| `gayax-web/output/playwright/runtime-performance-zone199.png` | 1,236,895 | `cbbdd1010492bf12b81ccd4884f32b4f563decc7beb833569ab7da0a520bbe65` |
| `gayax-web/output/playwright/combat-feedback-browser-report.json` | 48,702 | `985995c14e945b743bd7d4918b5d529602cf545174bfd83b8a983fd6f86ef155` |
| `gayax-web/output/playwright/equipment-view-report.json` | 20,803 | `22a048d2a01ac7f8a3fe9b2994ddaaf76ac09053bafe008fa9d075be68f815f8` |
| `gayax-web/output/playwright/equipment-view-report.md` | 725 | `c94a8eefee73fd3e6ec0be4e297998afc31ef203a900fac38e36784653853a63` |
| `gayax-web/output/playwright/equipment-view-baseline.png` | 1,358,387 | `c2f9f7c2ca7b4f39f4edfa5b233b30c331449b31fb9bf5cc43c99142e108d50d` |
| `gayax-web/output/playwright/equipment-view-focused.png` | 1,202,318 | `07c6e5011f70e36142835bf711ecea70daa94f2cad2ee7c816bd764c5b42c32d` |
| `gayax-web/output/playwright/equipment-view-reset.png` | 1,352,989 | `6c7d8e06e06681a3efe56defc253a0306260a24870539a183c45775d6e3ef041` |
| `gayax-web/imports/gayax-ui-icons.json` | 11,047 | `a326265c2d8c99a706bada297b94dade81b046f4196d4ad2e567dc7b9b6453c3` |
| `gayax-web/output/playwright/ui-icons-report.json` | 3,969 | `9732874622e68888ba0405dab2e3c1dd70fee0e0922b5553a700f1bfaf988cac` |
| `gayax-web/output/playwright/ui-icons-character-drawer.png` | 1,043,348 | `af689af5beb8718e872f74470eb2e863911495619d4b0178ea7b509ce8e18457` |
| `gayax-web/output/playwright/ui-icons-inventory-drawer.png` | 1,252,669 | `7f4c6f1ce7d9abd8693aac519eb6e804fb6290e45b1132a9497fd77b26da2ba3` |
| `gayax-web/output/r055-full-node-tests.log`（前次记录） | 51,441 | `51daae5efbc4a98f501359026613d0c2317c22f41e57951b1d4eb98483f47249` |

## 8. 严格边界与下一轮入口

1. **原版时序**：v3 的 `320 ms` 是 Web 可读时间线，仍缺原版精确事件帧、3D 粒子、morph、内嵌 DDS 和缺失音效。
2. **性能泛化与收口**：最近成功样本之上，收口前两次性能复跑受系统/GPU 抖动影响出现单次 `120–425 ms` 长任务并失败，故当前不作最终通过结论；无头 Chrome 约 30 Hz、系统调度波动和本机 GPU 样本限制必须保留，也缺少低端硬件、移动端实战、WAN、高密度多人战斗、长时认证与跨机 MSAA AB 统计。
3. **装备覆盖**：当前只对 `1039 节锤` 完成了附件名、高亮和像素变化断言；未完成所有装备/视角/动作下的可见性矩阵与逐件轴向尺度。
4. **图标覆盖**：1,300 单元已在解码/归档/API 层验证，主要 UI 已接入并由 `ui-icons-smoke.mjs` 覆盖装备卡/背包/响应可用性，但不代表每个单元逐格自动像素验证。
5. **全量测试**：二轮定向 **28/28**；前次全量为 **551/550/1**，二轮修复后的最终全量待收口复跑补录；外部 VMDK `zoning-points.test.js:106` 的 `1887 B !== 1909 B` 继续保留为环境差异，不得写成全绿。
6. **归档范围**：本轮只更新本机 `Gayax逆向知识库` 与仓库文档，未核对远端 Obsidian 主库同步状态。

## 9. 未执行的操作

- 未操作虚拟机 GUI；未修改原客户端、旧服务端、资源包或 VMDK。
- 未把 320 ms 可读时间线写成原版时序。
- 未把本机性能与装备截图写成全硬件、全物品或长时认证。
- 未把现有外部 VMDK 失败写成“全绿”或归因为本轮逻辑回归。
