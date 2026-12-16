# R-050 · 运行时帧节奏、技能反馈与装备渲染修复

> 日期：2026-12-17
> 证据：E58（续接 E57；R-050 / R-046 / R-045）
> 链路：C45
> 范围：针对“玩起来卡、技能特效与伤害展示缺失、装备渲染异常”的反馈，收口浏览器与服务端调度、地形/模型渲染负载、原版魔法 PNG 帧反馈、伤害跳字、装备 `NiBillboardNode` 错误平面过滤与装备近景查看；未修改原客户端、旧服务端、资源包或 VMDK，未操作虚拟机 GUI。

## 1. 结论

1. **客户端与服务端调度已从“瞬时补算”改为有界节拍**：客户端新增 `9 ms` 帧节奏器并在每帧先预约下一次 `requestAnimationFrame`；渲染器按间隔错开维护任务、串行异步解码模型、每帧最多上传 1 个模型 GPU 资源、限制地形准备并发并复用预计算视锥平面裁剪；服务端改为固定 `50 ms` 子步与 `500 ms` 最大追赶窗口，快照/持久化按墙钟到期触发。Zone 199 压力采样 **10/10** 通过：静置 `57.49 FPS`、主循环 total p95 `11 ms`、渲染 total p95 `9.7 ms`；移动均速/中位 `100.37/100`、主循环 p95 `11 ms`、丢帧 `0`；Long Task `0`。
2. **技能特效与伤害反馈进入真实像素链路**：战斗反馈可注入 `magic_png.grs` 原版 PNG 帧，补齐图集裁剪、`screen/normal` 混合、候选帧预热、帧分析与延迟爆点首帧约束。Chromium 冒烟确认普攻 `-16` / `0003_01.png`，火控制技能 `-20` / 投射物 `0176_00.png` / 爆点 `0074_01.png → 0074_02.png`；伤害跳字、像素变化、减弱动效模式与槽位回收均通过，浏览器与服务端错误 `0`。
3. **装备错误贴图已定位并过滤**：NIF 解析记录祖先块类型与 `underBillboard`，运行时装备包跳过 `NiBillboardNode` 下的特效平面，不再把这些 Billboard 几何错误静态投影为巨大矩形贴图；原始 NIF 归档仍完整保留，5 个恢复模型合计跳过 `34` 个特效平面。真实节锤模型 `135` 运行时输出 `1 primitive / 112 vertices / 160 triangles`，圆月盾 `189` 保持 `4 / 238 / 360`。
4. **角色装备可近景检查且退出登录无 401 竞态**：角色抽屉新增“近景查看装备 / 复位镜头”，对真实持械角色按朝向对齐正面；装备近景探针 **8/8**，默认→近景变化 `262,043` 像素、近景→复位变化 `261,009` 像素、默认→复位基线漂移 `1,788`。退出登录改为先静默离世并销毁角色舞台，再撤销会话；地形 patch 在真正 fetch 前复核 generation/disposed，入口流程 **18/18**、均速/中位 `100.25/100`、移动帧比 `1`、最大帧间隔 `33.5 ms` 且诊断清白。

**严格边界**：`SkillID → magic ID` 仍是基于视觉相似度的 `B-inferred` 候选映射，`SkillID → ArtID / effectSourceId / 播放时序` 仍为 `not-evidenced`；`NiBillboardNode` 下的动态 billboard 特效尚未渲染，当前只是安全跳过静态错误平面。`NiPathController`、`NiUVController`、`NiAlphaController` 的运行时求值仍未实现；性能结果代表本机压力采样，不替代六区全量硬件与长时稳定性认证。

## 2. 原版实现对照

| 子系统 | 原版 / 逆向证据 | E58 Web 实现 | 保留边界 |
| --- | --- | --- | --- |
| 移动与战斗节拍 | 原版服务端固定 tick 驱动移动、AI、快照与持久化；客户端以稳定帧率采样输入和渲染 | 服务端 `src/realtime.js` 使用 `fixedStepMs=50`、`tickRate=20`、`maxCatchUpMs=500` 精确补齐子步；维护任务按墙钟触发并合并错窗；客户端 `public/frame-pacing.js` 将异常高刷新节拍收敛到 `9 ms` 最小间隔 | 子步与追赶窗口仍属 Web 调度适配，不等同原版逐线程/逐包时序 |
| 地形与场景加载 | 原客户端按区块流式准备地形与对象，可见集合受视锥和距离裁剪 | `public/terrain-culling.js` 复用 6 平面/24 系数视锥裁剪；地形准备并发上限 `2` 并在任务间让出；维护扫描按 `100/200/250/350/500 ms` 错峰 | 区块预载策略与线程模型为 Web 实现；不代表六区最坏负载 |
| 原版魔法帧 | `magic.grs` / `magic_png.grs` / `magic_dds.grs` 归档 `220 NIF / 594 PNG / 621 DDS`；候选帧来自 PNG 闭包 | 服务端实时分析候选帧透明/黑底/图集并预热；客户端按候选帧序号轮询、裁剪图集、应用 `screen` 或 `normal` 混合，并从延迟爆点起才推进首帧 | `SkillID → magic ID` 为 `B-inferred`；3D 粒子、morph、DDS 与精确事件帧未恢复 |
| 装备 NIF | 原客户端 `item.grs` 中真实武器/盾牌 NIF；`NiBillboardNode` 原本应由引擎按相机动态朝向绘制 | `src/nif-format.js` 输出 `ancestorBlockTypes/underBillboard`；`src/appearance-mesh.js` 跳过 billboard 子 shape 并输出跳过诊断；真实静态武器/盾牌保留并挂到 `Dummy_*` 骨骼 | `NiBillboardNode` 动态绘制、三类控制器运行时、逐件轴向/尺度仍未闭合 |
| 客户端退出 | 原客户端离世后停止旧场景更新并注销会话 | `public/game-app.js` 先 `leaveWorld({ silent: true })`、`disposeCharacterStages()`，再 `/api/logout`；`public/world-renderer.js` 在 fetch 前再次检查 `requestGeneration !== generation || disposed` | 旧连接清理与服务端会话撤销顺序为 Web 适配，不宣称原版协议逐包一致 |

## 3. 卡顿治理与性能实测

### 3.1 客户端帧节奏与渲染调度

- 新增 `public/frame-pacing.js`：`GAME_FRAME_MIN_INTERVAL_MS=9`；60/90 Hz 保留正常刷新，120/144 Hz 与无 vsync 的密集 rAF 被节流到约 60–72 FPS。主循环每帧先预约下一次 rAF，再决定是否渲染，避免一次跳过导致循环链中断。
- `public/world-renderer.js` 新增 `createStaggeredMaintenanceScheduler()`：每帧最多运行一类维护任务，`streaming / actors / environment / vegetation / scatter` 分别按 `100 / 200 / 250 / 350 / 500 ms` 错峰，并记录任务次数与耗时。
- 模型请求改为串行异步解码（并发 `1`、任务间让出）；GPU 上传独立排队并限制每帧最多 `1` 个模型，最终队列可排空。地形准备并发上限 `2`；动画缓存上限 `640`、TTL `120 s`，过期/超限时释放 GL 纹理。
- 地形绘制复用每帧预计算的 6 个视锥平面，并用 patch AABB/包围球裁剪；本机压力样本中 `42` 个期望 patch 测试后实际绘制 `15`、视锥裁剪 `27`、fallback `0`、invalid `0`。

### 3.2 服务端固定步长调度

- `src/realtime.js` 以单调时钟驱动固定 `50 ms` 子步，真实经过时间按子步累积；不足一个子步的时间保留到下一 tick，`200–500 ms` 调度延迟按完整子步精确补齐位移与 tick。
- 最长停顿最多补 `500 ms` 并执行重同步，避免苏醒后无限追赶；快照与持久化由墙钟绝对到期时间触发并合并错过的窗口，墙钟回拨时重建下一窗口而不冻结维护。
- `/api/health` 暴露 `scheduler` 诊断；性能探针断言 `fixedStepMs=50 / tickRate=20 / maxCatchUpMs=500`。

### 3.3 实测与产物

- 环境：本机 `127.0.0.1` 进程内服务、Chrome headless、`ANGLE (Intel UHD Graphics 630 / D3D11)`；压力采样保留 `--disable-frame-rate-limit` 与 `--disable-gpu-vsync`，用于验证 `9 ms` 节奏器能稳定异常高刷新。
- 静置：游戏帧 `243`、平均 `57.49 FPS`，去重帧间隔 p50/p95/max `16.2/25.7/27.7 ms`，主循环 total p50/p95/max `6.4/11/25.5 ms`，渲染 total `5.6/9.7/20.2 ms`，慢帧 `1`。
- 移动：首输入延迟 `24.3 ms`、均速/中位 `100.37/100`、权威速度 `100`、移动帧比 `1`、丢帧 `0`；帧间隔 p50/p95/max `16.2/25.7/26.3 ms`，主循环 `4.9/11/12.5 ms`，慢帧 `0`。
- 运行时：地形准备最大并发 `1`；模型解码 `90` 次、最大并发 `1`、最大单次 `14.1 ms`；GPU 上传完成 `86`、最大队列 `46`、最大上传 `3.3 ms`；动画缓存占用 `6/640`、驱逐 `0`；Long Task `0`，浏览器/服务端错误 `0`。
- 报告：`output/playwright/runtime-performance-report.json` **76,549 B / SHA-256 `58ca5e9875ac7a32103dbb5dec2346f0c83faea10d6b15424beff10e68ee35bc`**；Markdown **1,447 B / SHA-256 `00f210838fe02e4c0ee7922cf2d25ca382b610b1bddff40f15ca5239d4a263d4`**；`runtime-performance-zone199.png` **1,869,691 B / SHA-256 `9b9856aa2643b16f74ea878fd9f5af5297795b11f404986a0d37c601bc4a896c`**。

## 4. 技能特效与伤害展示

### 4.1 实现

- `src/magic-frame-analysis.js` 与 `src/magic-assets.js` 对候选帧做透明边界、黑底、图集切片与安全可用性分析；manifest 增加 `frameAnalysis`，候选帧共预热 `41/41`。
- `public/magic-assets.js` 支持图集裁剪、首个图集占位帧剔除、候选帧预加载与帧视觉样式；`public/combat-feedback.js` 将裁剪尺寸/位置与 `screen/normal` 混合写入 VFX 槽，兼容减弱动效并完整清理 dataset/CSS 变量。
- 战斗探针使用真实 WS 战斗事件与真实服务端伤害；`scripts/combat-feedback-smoke.mjs` 等待帧序列实际换帧而不是固定 sleep。

### 4.2 实测

- 普攻：确认伤害 `-16`、真实 `0003_01.png`，`760×520` 裁切区变化 `6,549` 像素、强变化 `4,890`。
- 火控制技能（`skillId=20`）：确认伤害 `-20` 与“火控制”徽标；投射物 `0176_00.png`（变化 `2,651 / 1,575`），爆点 `0074_01.png → 0074_02.png`（变化 `5,332 / 3,344`）。
- 减弱动效：保持 `-20`、火控制 VFX 与受击 `-17` 数字/闪光可见，动画全部为 `none`；裁切变化 `7,152 / 4,859`。
- 活动槽位回收 `0`；控制台、页面、请求失败、HTTP≥400、服务端错误均为 `0`。产物：`combat-feedback-browser-report.json` **17,953 B / SHA-256 `9d2797be8822e60f40808f7ca6c64291316ab5d7665cfedcb1f25087f23bcfea`**，`combat-feedback-skill-burst.png` **481,027 B / SHA-256 `be2caae667b8fc1472ebe84e952799376ca5f540635354050d4c647c2c24d0bd`**。
- 魔法资源专项 `magic-assets-smoke.mjs` 通过：`220 NIF / 594 PNG / 621 DDS`，`analyzedFrameCount=50`，`41/41` 候选帧预加载；`0176`、`0074`、`0003`、`0093`、`0203` 真实 PNG 均 HTTP 200 且浏览器解码成功。产物：`magic-assets-browser-report.json` **11,853 B / SHA-256 `543e2aba29bbd9bd7b7d7144b216b516b4b05421fc87be8e9c7aca6fcf8b2dd1`**，`magic-assets-browser-smoke.png` **429,137 B / SHA-256 `01b300b86c13b274e70f073cbab15bbec7282cb86908c1e67548a95b879be88c`**。

## 5. 装备渲染与近景查看

### 5.1 `NiBillboardNode` 错误平面过滤

- `src/nif-format.js` 递归保留 `ancestorBlockTypes`，为 shape 输出 `underBillboard` 与祖先块类型；`src/appearance-mesh.js` 跳过 `NiBillboardNode` 子 shape，并在 `lods[].skippedBillboardShapes`、`summary.skippedBillboardShapes` 暴露诊断。
- 原始 NIF 归档不变，运行时装备包过滤如下：

| 模型 | 原始 NIF Shapes / Vertices / Triangles | 跳过 Billboard Shapes | 运行时 Shapes / Vertices / Triangles |
| --- | --- | ---: | --- |
| `135` | `15 / 168 / 188` | `14` | `1 / 112 / 160` |
| `189` | `4 / 238 / 360` | `0` | `4 / 238 / 360` |
| `294` | `13 / 203 / 206` | `12` | `1 / 155 / 182` |
| `305` | `9 / 392 / 620` | `4` | `5 / 376 / 612` |
| `307` | `13 / 360 / 592` | `4` | `9 / 344 / 584` |

### 5.2 装备近景 UI 实测

- 角色抽屉新增“近景查看装备”与“复位镜头”按钮和状态摘要；`world-renderer.js` 保存原相机，按角色朝向对齐到正面，规格为距离 `15`、俯仰 `0.14`、高度偏移 `7.25`，复位恢复原相机。
- `equipment-view-smoke.mjs` **8/8** 通过：真实节锤 `1039`（model `135` / texture `49`）挂在 `Dummy_weapon_r`，GPU ready（`112` 顶点 / `160` 三角形），外观 overlay `5` 层；默认距离 `34` → 近景 `15`、yaw `-π`。
- `680×680` 像素差分：默认→近景变化 `262,043`（强变化 `117,666`）；近景→复位 `261,009`（`117,235`）；默认→复位基线漂移 `1,788`（`344`）。
- 产物：`equipment-view-report.json` **17,704 B / SHA-256 `b5a9727701bbd894085a2abd32bc003a5adce46e50e7a71446e6559634c7a647`**；`equipment-view-report.md` **725 B / SHA-256 `6435f25e6988c71dea3d7f7036e14886f338416b7aa56619978dd2743a2f65e9`**；`equipment-view-focused.png` **1,133,557 B / SHA-256 `8d652505843de510a5da1084bab6635e4c9cd8d4550527bffc5a570f1867190f`**。
- `scripts/r046-recovered-equipment-probe.mjs` 同步校验五个模型运行时网格、Billboard 跳过计数与真实节锤/圆月盾挂接；探针关闭世界 Mob AI、用近景镜头固定视角，并将测试渲染时钟按 `2,000 ms`（`p0001` 待机完整周期）单调步进，既对齐姿态相位又不会与 `9 ms` 帧节奏器冲突。此前直接把 rAF timestamp 固定为常量会被帧节奏器判定为“未到下一帧”而停住渲染，已由单调步进方案修正。
- R046 连续两次复跑均 **10/10**，阈值保持 `1.5×` 基线漂移；最终 Run2：节锤基础→穿戴变化 `10,001`（强变化 `3,914`）、卸下 `10,001/3,914`；圆月盾基础→穿戴 `9,585/6,115`、卸下 `9,585/6,115`；两次基线漂移均 `0/0`，两次卸下均回到 0 附件，错误 `0`。
- R046 产物：`r046-recovered-equipment-probe-report.json` **190,391 B / SHA-256 `6e543ba89e254ed60c92309acd93245d02228e8f156fbfc68e7a89d57821c128`**；`r046-recovered-equipment-probe-report.md` **2,019 B / SHA-256 `ab1367ce0a54135b992c90b235f8dab1e90771ac247cb45a122999efdb500598`**。

## 6. 退出登录竞态修复

- `public/game-app.js` 的 `logout()` 在会话仍有效时先静默离开世界并销毁角色舞台，再请求 `/api/logout`，阻止旧世界继续请求已撤销会话的资源。
- `public/world-renderer.js` 的 `loadTerrainPatch()` 在 fetch 前复核 `requestGeneration !== generation || disposed`，过期请求直接以 `STALE_PATCH_REQUEST` 退出；退出后不再发送旧地形切片请求。
- `scripts/client-entry-flow-smoke.mjs` **18/18** 通过，均速/中位 `100.25/100`、移动帧比 `1`、最大帧间隔 `33.5 ms`，浏览器/服务端诊断 `0`。`client-entry-flow-report.json` **19,120 B / SHA-256 `a7d064870a7db3d086856072485fb92ac97ab78e5f444fedebf947514d14d36f`**；Markdown **1,964 B / SHA-256 `f5c61921163b2eedfcc945ff61f5671c4b8269f617a00b10a532779a4689a9c1`**。

## 7. 验证状态

- 定向 Node 回归：`frame-pacing`、`terrain-culling`、`realtime-scheduler`、`world-render-performance`、`world-renderer`、`combat-feedback`、`magic-assets`、`appearance-assets`、`weapon-attachments` 共 **9 个文件、91/91 通过**。
- Chromium：`runtime-performance-smoke` **10/10**；`client-entry-flow-smoke` **18/18**；`equipment-view-smoke` **8/8**；`r046-recovered-equipment-probe` **10/10**；`combat-feedback-smoke` 通过；`magic-assets-smoke` 通过。
- 全量 Node：**479 tests / 478 pass / 1 fail / 0 cancelled / 0 skipped**，`duration_ms=90472.8862`；新增室内契约测试已修复并通过。唯一失败是既有外部 VMDK 描述符 `zoning-points.test.js:106` 的 `1887 B ≠ 1909 B`；历史 E57 基线为 `453 tests / 452 pass / 1 fail`。

## 8. 未完成边界

1. `NiBillboardNode` 只做安全过滤，尚未按相机朝向动态绘制附着特效；`NiPathController`、`NiUVController`、`NiAlphaController` 仍未运行时求值。
2. `SkillID → magic ID` 为视觉相似度 `B-inferred` 映射，3D 粒子、morph、DDS、精确事件帧、技能音效与 `playbackTiming` 未闭合。
3. 性能仅记录 Zone 199 单机压力样本；六区全景、不同 GPU、移动端、WebGL 丢失、长时间运行与多人同屏仍待专项验证。
4. 装备逐件原版轴向/尺度、`weapon_ammo`、条件 key 槽、精确动态颜色混合与 `TObjects` join 仍未完成。

## 9. 复现

```powershell
cd C:\Users\hyc\Documents\gayax\gayax-web
node --test --test-reporter=spec test/frame-pacing.test.js test/terrain-culling.test.js test/realtime-scheduler.test.js test/world-render-performance.test.js test/world-renderer.test.js test/combat-feedback.test.js test/magic-assets.test.js test/appearance-assets.test.js test/weapon-attachments.test.js
node scripts/runtime-performance-smoke.mjs
node scripts/client-entry-flow-smoke.mjs
node scripts/equipment-view-smoke.mjs
node scripts/combat-feedback-smoke.mjs
node scripts/magic-assets-smoke.mjs
node scripts/r046-recovered-equipment-probe.mjs
node --test --test-reporter=spec
```
