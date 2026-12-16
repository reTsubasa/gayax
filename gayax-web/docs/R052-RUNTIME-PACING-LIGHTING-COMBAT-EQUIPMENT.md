# R-052 · 运行时帧节奏、`lg` 地表光照、战斗反馈与装备控制器闭环

> 日期：2026-12-17
> 证据：E60（续接 E59；R-052 / R-051 / R-050 / R-046）
> 链路：C47
> 范围：针对“玩起来卡、地面缺少原版贴图、技能特效和伤害展示缺失、装备渲染不完整”的反馈，修正客户端高刷帧节奏，接入原版 `lg` 地表光照槽位语义，收口 Art/魔法 VFX、伤害跳字与怪物攻击反馈，接入 5 个恢复装备 NIF 的控制器运行时并完成 `135/189` 浏览器原生贴图闭环，同时完成主线 `3000` 端口真实登录复验；未操作虚拟机 GUI，未修改原客户端、旧服务端、资源包或 VMDK。

## 1. 结论

1. **“走路一卡一卡且速度感觉不对”的高刷根因已修正**：旧 `9 ms` 帧节奏器在无 vsync / 高刷 rAF 下会跳过相邻帧并相位锁定；权威移速本身一直是 `100`。`public/frame-pacing.js` 现默认 `minIntervalMs=4`，抖动容差默认取 `min(0.75, interval × 1/8)`，即 4 ms 下约 `0.5 ms`，覆盖 60/144/240 Hz、burst 与相位恢复；`public/game-app.js` 的临时 `6 ms` 覆盖已移除。`runtime-performance-smoke.mjs` **11/11**：硬件 GPU `Intel UHD Graphics 630` 下静置 `107.54 FPS`、移动 `116.22 FPS`、均速 `100.23`、逐帧速度 P05/P50/P95/max=`100/100/101.57/125.41`、丢帧 `0`、移动帧比 `1`、首输入 `8.4 ms`、Long Task `0`、浏览器/服务端错误 `0`。
2. **原版 `lg` 地表光照已进入真实着色器**：原客户端 `FUN_0057f820` 仅在 detail quality `== 5` 时加载 `map_lg_%03d.dds`；`FUN_0057fd30` 在该条件下将 slot 0 替换为 `lg` 光照图并跳过 slot 2 的 base detail，四组 detail/decal 层保持。Web 已将 `19` 张 `lg`（`100–104 / 200–204 / 300–304 / 500–503`）接入 `/api/client-detail/assets/lg/lg{zone}.dds` 与地面片元着色器的 `uLightingTextures / uLightingLayerIndices`；`410/499` 无 `lg` 时安全回退。Zone 199 当前 baseMap `5/5`、detail `49/49`、decal `20/20`、`lg 5/5` 全部 ready、failed `0`。该实现恢复的是原版槽位与光照覆盖语义，尚未宣称固定管线 `ColorOp/AlphaOp` 逐像素 1:1。
3. **技能特效、音效与伤害展示已形成可见闭环**：`combat-feedback-browser-report.json` 为 `passed`：普攻 `-16` + `0003_01.png`；Art 31 火控制显示阶段帧 `0065_00.png → 0026_00.png → 0027_00.png`、伤害 `-20`、延迟 `2500 ms` 跳字、WAV `fire_cast1.wav / fire_hit2.wav`；cast 像素变化 `2713/1967`、hit `5806/1793`。跳字已抬到头顶约 `58px`（状态快照顶部 `y=286`、名牌 `y=348.9`）并做视口避让；VFX `z-index: 8`、跳字 `z-index: 9`，整层为 `normal`，仅激活 VFX 使用 `screen`；减弱动态、怪物闪避/暴击、玩家受击 `-17` 与移动端 `390×844` 均有实际证据。`magic-assets-browser-report.json` 为 `passed`，候选帧预热 `41/41`、槽位清理与诊断通过。
4. **5 个恢复装备 NIF 已接入控制器运行时，浏览器闭环覆盖 `135/189`**：新增 `public/nif-controller-runtime.js`，支持关键帧、Path/UV/Alpha 控制器、循环/相位/频率、动态 Billboard、additive/alpha 混合与 UV 动画；控制器运行时模块对 `135/189/294/305/307` 求值，5 个网格包不再跳过 34 个 Billboard 平面，`skippedBillboardShapes=0`。`item_png.grs / item_dds.grs` 导出 **14** 张原生 NIF 纹理；5 个网格包共引用 **8** 张且全部 API 可访问（`0135_00/01`、`0189_00`、`0294_00`、`0305_00/01`、`0307_00/01`）。R046 浏览器实际装备 `135/189`，实际请求 `0135_00/01`、`0189_00` 共 **3** 张；`294/305/307` 仅通过 5 个网格包的 HTTP 解码与单测验证，浏览器尚未实装对应穿戴闭环。R046 探针 **12/12** 断言全为 `true`，节锤/圆月盾像素变化 `19271/7449`、`4268/2806`，卸下后对 baseline 差分 `0/0`，错误 `0`。
5. **主线 `3000` 端口真实登录复验通过**：重启后以 `demo_player / GayaxDemo-2026!` 登录，角色 `123123` 为 `Lv.100 / Zone 199 / (1265,12801)`；登录后界面与截图显示 HP `8826/8826`、MP `93/93`、SP `137/137`（HP/MP/SP 不在浏览器 JSON 字段中）。场景考虑 `70`、距离裁剪 `45`、视锥裁剪 `24`，自身实际模型 `real=1 / fallback=0 / loading=0`，手持附件网格 `249 / 116` 均 GPU ready（`Dummy_shield / Dummy_weapon_r` 各 1），Zone 199 地形/地表资源全部 ready，诊断四项均为空。
6. **最终回归基线**：全量 Node 为 **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**（`duration_ms=183249.8345`），唯一失败仍是既有外部 VMDK 描述符漂移 `zoning-points.test.js:96/106`（`1887 !== 1909`）。本章 14 文件定向重跑 **127/127**：地表/渲染 4 文件 `client-detail-runtime + client-detail + content-api + world-renderer` **45/45**；帧节奏/战斗/法术/装备 10 文件 `frame-pacing + combat-art + combat-feedback + magic-assets + skill-ui + nif-controller-runtime + appearance-assets + appearance-assets-api + weapon-attachments + world-render-performance` **82/82**。环境 `13/13`、植被 `19/19`、入口 `18/18`、装备近景 `8/8` 本轮未重跑，只保留既有基线口径。

**严格边界**：`SkillID → magic ID` 仍为 `B-inferred`；Art `start/charge/hit` 排期仍为 `web-replica-ordered-fallback`，服务端即时结算、客户端按 `hitAtMs` 延迟展示，visual 108 与 sound `23/55/617/618/619/620` 未闭合。装备 Path 控制器当前只应用平移、未模拟 bank/roll；Billboard mode `0/1` 精确、`2–5` 为全向近似；内嵌 `NiPixelData` 未支持，Magic NIF 粒子/morph/内嵌 DDS 仍未恢复，控制器时间从页面全局时钟起算。`lg` 的 gamma、decal RGB、固定管线精确混合仍待互证；性能结果来自本机解锁帧率硬件 GPU 压力样本，不外推为全硬件或移动端认证。

## 2. 原版实现对照

| 子系统 | 原版 / 逆向证据 | E60 Web 实现 | 保留边界 |
| --- | --- | --- | --- |
| 客户端帧节奏 | 原客户端以稳定显示节拍采样与绘制；高刷/无 vsync 环境不应人为丢弃可绘制帧 | `public/frame-pacing.js` 使用 `4 ms` 最小间隔与约 `0.5 ms` 抖动容差；`game-app.js` 移除临时 `6 ms` 覆盖 | Web 调度适配；不外推所有浏览器/GPU |
| 地表光照 `lg` | `FUN_0057f820` 在 detail quality `== 5` 时加载 `map_lg_%03d.dds`；`FUN_0057fd30` 将 slot 0 设为 `lg`、跳过 base detail、保留四组 detail/decal | `src/client-detail.js` 提供 `lg` 资源闭包与白名单 API；`public/client-detail-runtime.js` 上传 19 张光照图；`public/world-renderer.js` 用 `sourceUv` 采样 `uLightingTextures` | 固定管线操作码、gamma、decal RGB 与质量档 UI 切换未闭合 |
| Art 技能反馈 | `Art.{frm,MYD}`、`art.dat`、`spellsound.txt`、`set_default_spellbook`、`player_scribe_new_art`、`player_scribe_upgrade_art`、`adjust_player_spellbook*` | `src/combat-art.js` 补齐默认法术书、学习后抄写/升阶、保留 end Art 并重建；`combat-feedback.js` 播放 PNG/WAV、延迟跳字并避让名牌 | ordered fallback、精确事件帧、3D 粒子/morph/DDS、缺失 visual/sound 未闭合 |
| 装备 NIF 控制器 | 原 `item.grs` 中 `NiPathController / NiUVController / NiAlphaController / NiBillboardNode` 与关键帧循环/频率语义 | `public/nif-controller-runtime.js` 对路径、UV、Alpha、Billboard、混合与动态透明度求值，接入 `world-renderer`；5 个网格包与单测覆盖 `135/189/294/305/307`，浏览器闭环实际装备 `135/189` | `294/305/307` 浏览器未实装；Path 仅平移；Billboard `2–5` 近似；内嵌 `NiPixelData` 未支持；时间基准为页面时钟 |
| NIF 原生贴图 | `item_png.grs / item_dds.grs` 与 NIF 引用 | 导出 14 张原生纹理；5 个网格包共引用 8 张且全部 API 可访问；浏览器 `135/189` 实际请求 3 张，网格请求带 `?texture=NNNN` | `294/305/307` 仅网格包/单测验证；其余装备的独立逐件校准与条件槽仍未闭合 |
| 真实主端口 | 正式 Web 入口、会话登录、角色持久化 | `3000` 重启后真实 UI 登录与 Zone 199 资源/附件/渲染复验 | 单账号/单角色当次快照，不代表全地图长时认证 |

## 3. 帧节奏与移动

### 3.1 根因与修复

- 旧 `9 ms` 最小间隔在解锁帧率或高刷 rAF 下，会把相邻 `4–8 ms` 的帧判为过密并跳过，形成“隔帧跳步 + 相位锁定”；用户感知为移动卡顿，但服务端权威 `speed` 与位移积分一直为 `100`。
- 新策略把默认最小间隔降为 `4 ms`，抖动容差为 `min(0.75 ms, interval × 1/8)`，4 ms 配置对应约 `0.5 ms`；仅拒绝小于 `3.5 ms` 的重复/过密时间戳。
- 单测覆盖 60/144/240 Hz、burst 与相位恢复；`public/game-app.js` 已移除此前为压测添加的 `6 ms` 覆盖。

### 3.2 浏览器压力实测

- 环境：本机 Chrome / WebGL2、`Intel UHD Graphics 630`、硬件 GPU；为压力采样启用 `--disable-frame-rate-limit` 与 `--disable-gpu-vsync`。
- `runtime-performance-smoke.mjs` **11/11**，含 `clientDetailLightingUploaded=true`。
- 静置：`107.54 FPS`；loop total p50/p95/max `2.7/5.6/8.3 ms`；render total p50/p95/max `2.2/4.8/6.8 ms`。
- 移动：`116.22 FPS`；路径 `154.19`、活动时长 `1538.4 ms`、均速 `100.23`；逐帧速度 P05/P50/P95/max `100/100/101.57/125.41`；丢帧 `0`、移动帧比 `1`、首输入 `8.4 ms`、loop total p95 `6.1 ms`。
- Long Task `0`；浏览器、页面、请求与服务端错误均为 `0`。
- 证据等级：A-实现/单测/Chromium/报告；B-用户主观卡顿根因归纳与跨硬件外推。

## 4. `lg` 地表光照

### 4.1 原版调用语义

- `FUN_0057f820`：仅当 detail quality `== 5` 时加载 `map_lg_%03d.dds`。
- `FUN_0057fd30`：同条件下 slot 0 使用 `lg`（clamp、线性过滤）；slot 2 跳过 base detail；四组 detail/decal 层保持。
- 资源范围：19 张 `lg` 覆盖 `100–104 / 200–204 / 300–304 / 500–503`；`410/499` 没有 `lg`，走原 base detail/程序化回退。

### 4.2 Web 着色器路径

`public/world-renderer.js` 按底图矩形求 `sourceUv`，解析 640×640 逻辑格、64 格 chunk、8×8 宏格掩码与 layer detail 槽位。核心逻辑如下：

```glsl
if (hasLightingLayer) {
  detailedBaseColor = texture(
    uLightingTextures,
    vec3(sourceUv, float(lightingLayer))
  ).rgb;
} else if (info.r > 0u) {
  detailedBaseColor *= texture(
    uDetailTextures,
    vec3(detailUv, float(info.r - 1u))
  ).rgb;
}

// 四组掩码通道分别执行：
detailedBaseColor = mix(
  detailedBaseColor,
  detailedBaseColor * micro.rgb,
  clamp(decal.a, 0.0, 1.0)
);
```

- `lg` 使用 `sourceUv` 采样；启用 `lg` 时跳过 base detail，但仍保留四通道 decal 的 alpha × micro-detail 叠层。
- 当前 decal 只使用 alpha 调制微 detail，不把 decal RGB 当颜色；最终基础色再与程序化地表、雪/坡面因子和光照混合。
- Zone 199 偏白来自原雪地色彩，不是贴图缺失。
- 证据等级：A-原函数/资源/上传/着色器/运行态；B-Web 候选混合与视觉效果；C-固定管线精确操作码、gamma 与 decal RGB。

### 4.3 运行态与预览

- `runtime-performance-report.json` 与主线 live report 均显示 Zone 199：baseMap `5/5`、detail `49/49`、decal `20/20`、`lg 5/5`、`failedAssetCount=0`。
- 对照预览：`base101-preview.png` `1,217,409 B / f4d730bf1b845b522191e41e2ba387fc4c473c6771686c031b1157dcaab92b58`；`lg101-preview.png` `1,270,017 B / ebdf5c7e61b5bd616e8cbce81083fd09605884cd0e7f3104238c1569ec20fdc9`。
- 归档身份：
  - `imports/gayax-client-detail.json`：**7,385,445 B** / `b2cdc4558f4676a09e653cd6b239ec3ee9ea7dc34ecba4f433b6b20ffbaf3933`
  - `imports/gayax-client-detail.manifest.json`：**1,230,682 B** / `b5b1df8cf77304093eda0a23c40fd1f90cbe9718d7476c0aa9efc7e83333dd83`

## 5. 战斗 VFX、跳字与法术书

### 5.1 可见反馈实测

| 场景 | 结果 | 关键读数 |
| --- | --- | --- |
| 普攻 | 通过 | 伤害 `-16`、`0003_01.png`；像素 changed/strong `2535/1571`；槽位回收 `0` |
| Art 31 火控制 | 通过 | 阶段帧 `0065_00.png → 0026_00.png → 0027_00.png`；伤害 `-20`；延迟 `2500 ms`；WAV `fire_cast1.wav / fire_hit2.wav` |
| cast / hit 像素 | 通过 | cast `2713/1967`；hit `5806/1793`；音频响应 `200/206` |
| 减少动态 | 通过 | 跳字与三阶段 VFX 保持可见；像素 `31172/25802`；玩家受击 `-17` 可见 |
| 跳字定位与层级 | 通过 | 跳字顶部 `y=286`、名牌顶部 `y=348.9`，约高出 `58px`；VFX `z-index=8`、跳字 `z-index=9`；整层 `normal`，仅激活 VFX `screen` |
| 怪物闪避 / 暴击 | 通过 | 闪避显示“闪避”、HP `446→446`；暴击 `-15`、HP `446→431` |
| 移动端 | 通过 | `390×844` 跳字与 VFX 可见、无横向溢出，布局框测得且诊断为零 |

`combat-feedback-browser-report.json` 只有 `status: passed`，不含 `assertions` 数组；本项目不把该报告写成“N/N 断言”。

### 5.2 魔法资源回退与 Art 法术书

- `magic-assets-browser-report.json` 为 `passed`：候选帧预热 `41/41`、PNG 解码与槽位清理通过、错误 `0`；`SkillID → magic ID` 仍为 `B-inferred`。
- `src/combat-art.js` 增加默认法术书规则：公共槽 `3001`，职业 1..6 第二槽为 `2011 / 5521 / 2511 / 4111 / 1011 / 31`。
- 学习技能时按 `player_scribe_new_art / player_scribe_upgrade_art` 语义推进法术书；`adjust_player_spellbook_db / adjust_player_spellbook` 保留 `scribe_type=4` 的 end Art，再按技能 1..80、已学等级及已学技能重建。
- `src/realtime.js` 在技能学习/技能点消耗链路中保存并广播更新后的法术书；`src/db.js` 支持法术书持久化。

## 6. 装备控制器运行时与原生贴图

### 6.1 控制器能力

- 新增 `public/nif-controller-runtime.js`（格式名 `gayax-nif-controller-runtime-v1`）。
- 支持关键帧前向/反向、循环/反转/钳制、相位与频率；Path 0..1 采样与模型坐标变换；UV 缩放/平移；Alpha 透明关键帧；动态透明度、additive/alpha 混合与 UV 动画。
- 控制器运行时模块与 5 个恢复网格包对 `135/189/294/305/307` 求值，34 个 Billboard 平面不再被整体跳过，`skippedBillboardShapes=0`；浏览器实际穿戴闭环仅覆盖 `135/189`，`294/305/307` 仅经网格包 HTTP 解码与单测验证。

| 模型 | 几何 shapes / vertices / triangles | 控制器摘要 | 挂点 | 验证闭环 |
| --- | --- | --- | --- | --- |
| `135` 节锤 | `15 / 168 / 188` | 14 Billboard、5 Path | `Dummy_weapon_r` | 网格包/单测 + 浏览器实装 |
| `189` 圆月盾 | `4 / 238 / 360` | 2 Alpha | `Dummy_shield` | 网格包/单测 + 浏览器实装 |
| `294` | `13 / 203 / 206` | 12 Billboard、6 Path | 既有装备附件规则 | 网格包/单测（浏览器未实装） |
| `305` | `9 / 392 / 620` | 4 Billboard、4 UV、1 Alpha | 既有装备附件规则 | 网格包/单测（浏览器未实装） |
| `307` | `13 / 360 / 592` | 4 Billboard、8 UV、1 Alpha | 既有装备附件规则 | 网格包/单测（浏览器未实装） |

### 6.2 原生贴图与浏览器探测

- `item_png.grs / item_dds.grs` 导出 **14** 张原生 NIF 纹理；5 个网格包共引用 **8** 张且全部 API 可访问：`0135_00/01`、`0189_00`、`0294_00`、`0305_00/01`、`0307_00/01`。
- 浏览器实装装备为 `135/189`，实际请求原生贴图 **3** 张：`0135_00/01`、`0189_00`；`294/305/307` 仅在 5 个网格包 HTTP 解码/单测中验证，浏览器端尚未实装。
- `gayax-appearance-assets.json` 摘要：`sourcePackages=5 / inputs=374 / itemNifs=248 / textures=112 / nifTextures=14`；248/248 可解析、unsupported `0`。
- R046 报告 `assertions` 共 **12** 项且全部 `true`（不是 11 项）：`inMemoryIsolation`、`fiveRecoveredMeshesDecodeViaHttp`、`realApiEquipAndUnequip`、`frontOrbitAndZoomCaptured`、`baselineHasNoWeaponAttachments`、`hammerModel135ReadyOnGpuAtDummyWeaponR`、`shieldModel189ReadyOnGpuAtDummyShield`、`attachAndDetachBothReturnToCleanBaseline`、`pixelDeltaExceedsBaselineDrift`、`runtimeBillboardMeshesIncluded`、`controllerRuntimeAndNativeTexturesActive`、`noBrowserOrServerErrors`。其中五网格包 HTTP 解码、动态 Billboard 与控制器/原生纹理状态属于网格包/单测层证据；浏览器真实穿戴与像素链路只覆盖 `135/189`。
- 像素：baseline→节锤 `19271/7449`；baseline→圆月盾 `4268/2806`；卸下后对 baseline 差分 `0/0`。
- 归档身份：
  - `imports/gayax-appearance-assets.json`：**358,238 B** / `6c82c827bc1597417844a838ccd81368314b2079738ce87397a928244490b646`
  - `imports/gayax-appearance-assets.manifest.json`：**297,435 B** / `a013aa98212f6acd11c155480771c198ff2ecc3b60b91f7595e58c731ede393c`
  - `imports/gayax-character-init.json`：**1,292,677 B** / `16ef3c6f3bb8a9087df4a6f78f88af7a828b6160d28b195e108eb3d08bab35f6`
  - `imports/gayax-combat-art.json`：**32,324,872 B** / `dc1c5a1e5f6cab43df0dc0030bb1054ea8fd9e8f19eaf764287b321f367576a7`
  - `imports/gayax-combat-art.manifest.json`：**11,350 B** / `9dfadaf75e5626ed25b7b1fc7fd5d32a41028b64ce73b90bbc25942b1c54cf1f`
- **口径校正**：R046 脚本生成的 Markdown 正文仍残留“不阻断 9 ms 帧节流”旧文案；现行实现是 `4 ms`，该句仅为报告页脚本文案残留，不是运行时配置。

## 7. 主线 `3000` 端口真实登录复验

- 重启主线 `3000` 服务后，以 `demo_player / GayaxDemo-2026!` 经真实 UI 登录。
- 角色：`123123`，`Lv.100`，Zone `199`（北海之国），坐标 `(1265, 12801)`；登录后界面与 `r052-live-123123.png` 显示 HP `8826/8826`、MP `93/93`、SP `137/137`。`r052-main-port-live-report.json` 保存 `runtime.level / runtime.coords / render / clientDetail / baseMap / movement / equipmentMeshes` 等字段，不包含 HP/MP/SP 字段，三者按界面/截图记录。
- 场景：总考虑 `70`，距离裁剪 `45`，视锥裁剪 `24`，自身 `real=1 / fallback=0 / loading=0`；`attachmentActors=1`、`attachmentMeshes=2`，bones `Dummy_shield=1 / Dummy_weapon_r=1`；appearance overlay `5 layers / 5 draw calls`，脸部贴图 `1`、加载/错误 `0`。
- 手持附件：模型 `249`（texture `36`，122 顶点/72 三角）与模型 `116`（texture `105`，40 顶点/70 三角）均 `status=ready`、`hasGpu=true`。
- Zone 199：baseMap `5/5`，detail `49/49`，decal `20/20`，`lg 5/5`，`failedAssetCount=0`，`renderReady=true`。
- 诊断：`consoleErrors=[]`、`pageErrors=[]`、`requestFailures=[]`、`failedResponses=[]`。
- 产物：
  - `output/playwright/r052-main-port-live-report.json`：**19,864 B** / `fc5f735b020910582591c8eb62acfa62bd24f78dd222908b6f92767ef21847d8`
  - `output/playwright/r052-live-123123.png`：**1,111,727 B** / `68800a871b8d0ef61a095a07766558797ff081d9c3ad243942407c1b7e034f97`

## 8. 验证状态与产物身份

### 8.1 Node

| 验证 | 结果 | 口径 |
| --- | --- | --- |
| 全量 Node（`node --test --test-reporter=spec --test-concurrency=2`） | **512 tests / 511 pass / 1 fail / 0 cancelled / 0 skipped**，`duration_ms=183249.8345` | 唯一失败为既有外部 VMDK 漂移 `zoning-points.test.js:96/106`（`1887 !== 1909`）；不得写成全绿 |
| 地表与渲染 4 文件定向 | **45/45** | `client-detail-runtime + client-detail + content-api + world-renderer` |
| 帧节奏、战斗、法术与装备 10 文件定向 | **82/82** | `frame-pacing + combat-art + combat-feedback + magic-assets + skill-ui + nif-controller-runtime + appearance-assets + appearance-assets-api + weapon-attachments + world-render-performance` |
| 本章 14 文件定向重跑 | **127/127** | 上两组合计 `45 + 82`；`magic-assets.test.js`、`skill-ui.test.js`、`world-render-performance.test.js` 仅参与回归命令，未在本轮修改 |
| R046 / 控制器 | **12/12** | JSON `assertions` 12 项全 `true` |

### 8.2 浏览器

| 验证 | 结果 | 说明 |
| --- | --- | --- |
| 性能 | **11/11** | 报告 `status=passed`；含 `clientDetailLightingUploaded=true` |
| 装备恢复 | **12/12** | 报告 `assertions` 12 项全 `true` |
| 战斗反馈 | 通过 | `status=passed`，无 `assertions` 数组 |
| 魔法资源 | 通过 | `status=passed`，候选帧 `41/41` |
| 主线登录 | 通过 | `status=passed`，资源、模型、附件与诊断均正常 |
| 环境 / 植被 / 入口 / 装备近景 | 未重跑 | `13/13 / 19/19 / 18/18 / 8/8` 仅继续作既有基线，不冒充本轮复跑 |

### 8.3 产物清单

| 产物 | 字节 | SHA-256 |
| --- | ---: | --- |
| `runtime-performance-report.json` | 80,102 | `44e5b3816abb4f2e3a6375eabf9dcdfbe53a03074818b4f4d1bf25004710d633` |
| `runtime-performance-report.md` | 1,739 | `389be797ebe64128d0aa94e61cbc24648ac36801dbc2e9a708e3f87bf9559c05` |
| `runtime-performance-zone199.png` | 1,200,844 | `445a2429432fe081e800fcd1c6d67288660c23dec2b0ea1720d05e5ec8b78fe8` |
| `r046-recovered-equipment-probe-report.json` | 195,384 | `15093fb475cb889dc4ff53c730e3328cf6e17a2e23ff39afd0087f649429dc91` |
| `r046-recovered-equipment-probe-report.md` | 2,081 | `b17e832fa92f192922e5b702913ae389b358d6def9205d322aca0d3cd926b706` |
| `r046-recovered-hammer.png` | 1,236,140 | `93986d4a6a83f5d96108577ad417fecefda9fe225c117703bd449b5f6e718e42` |
| `r046-recovered-shield.png` | 1,232,743 | `69d6877bea38619393642a8553b1592a3ce1a3b2f01deb605793cd644b77023b` |
| `r046-recovered-baseline.png` | 1,213,604 | `9f676fbd332746e69e8b25e27653b273f2d3df1fee8a9dc203df6801e37cf4c0` |
| `r046-recovered-cleared-after-hammer.png` | 1,222,083 | `e7c3f8a083b282154f0417b5ac30ee7d24f4a0a3f315d8b39f49e31505c77c4f` |
| `r046-recovered-cleared-after-shield.png` | 1,222,276 | `a6d137d5259629db5e59dd5b88d272a1f395a8e1ca65854c8fbbf76a622aeeba` |
| `combat-feedback-browser-report.json` | 31,870 | `0e9837bd20c806062bf827558bc8ce5228593688bc15638c212bb4a05288eb24` |
| `combat-feedback-basic.png` | 361,109 | `f430143a18b9ab385bb6f87981cb4eca84014cd1904f0f7e399977173b9e7419` |
| `combat-feedback-skill.png` | 360,991 | `0e66e88175fba206af6bd758ae6b9c9eb44a360074ee6705b42186a8e495a02e` |
| `combat-feedback-skill-burst.png` | 366,348 | `6dddedc44a059cd4cde8c7de784598c34c9e16c1a1e6ad177d68b365e468c65b` |
| `combat-feedback-reduced-motion.png` | 377,402 | `364cdb8194b7cee7613adba4221d8558f846aca73738100b300a5f09fd5f6a78` |
| `combat-feedback-mobile.png` | 315,180 | `c79f0458f3a57a5e66fea2c5a187ed3370e95565259d43c87d7fe4fc2c6db5c7` |
| `magic-assets-browser-report.json` | 12,077 | `4c3a8a8168b9f1453880152a95180aed60c5a2d6af2271c7212c7636ff9c36fd` |
| `magic-assets-browser-smoke.png` | 429,512 | `3eae4bf3d24b4671e8486d0b9ad4b9162ca7bf3c3e7b4861415230821abcb7f5` |
| `lg101-preview.png` | 1,270,017 | `ebdf5c7e61b5bd616e8cbce81083fd09605884cd0e7f3104238c1569ec20fdc9` |
| `base101-preview.png` | 1,217,409 | `f4d730bf1b845b522191e41e2ba387fc4c473c6771686c031b1157dcaab92b58` |
| `r052-main-port-live-report.json` | 19,864 | `fc5f735b020910582591c8eb62acfa62bd24f78dd222908b6f92767ef21847d8` |
| `r052-live-123123.png` | 1,111,727 | `68800a871b8d0ef61a095a07766558797ff081d9c3ad243942407c1b7e034f97` |

### 8.4 本轮实际修改文件（按 `git status`）

- 实现与脚本新增：`public/nif-controller-runtime.js`。
- 实现与脚本修改：`public/client-detail-runtime.js`、`public/combat-feedback.js`、`public/frame-pacing.js`、`public/game-app.js`、`public/game.css`、`public/world-renderer.js`、`scripts/combat-feedback-smoke.mjs`、`scripts/import-gayax-appearance-assets.js`、`scripts/import-gayax-client-detail.js`、`scripts/import-gayax-combat-art.js`、`scripts/magic-assets-smoke.mjs`、`scripts/r046-recovered-equipment-probe.mjs`、`scripts/runtime-performance-smoke.mjs`、`src/appearance-assets.js`、`src/appearance-mesh.js`、`src/client-detail-format.js`、`src/client-detail.js`、`src/combat-art.js`、`src/db.js`、`src/nif-format.js`、`src/realtime.js`、`src/server.js`。
- 测试新增：`test/nif-controller-runtime.test.js`。
- 测试修改：`test/appearance-assets-api.test.js`、`test/appearance-assets.test.js`、`test/client-detail-runtime.test.js`、`test/client-detail.test.js`、`test/combat-art.test.js`、`test/combat-feedback.test.js`、`test/content-api.test.js`、`test/frame-pacing.test.js`、`test/weapon-attachments.test.js`、`test/world-renderer.test.js`。
- 仅参与定向回归、未在本轮修改的测试：`test/magic-assets.test.js`、`test/skill-ui.test.js`、`test/world-render-performance.test.js`。

## 9. 未闭合边界与下一轮入口

1. **地表**：`lg` 已进入运行时，但固定管线 `ColorOp/AlphaOp`、gamma、decal RGB、最坏全六区性能与移动端认证未闭合；`SPT/SpeedTree`、268 DDS 全映射、碰撞/动画/阴影仍待完成。
2. **战斗**：Art 阶段排期仍为 ordered fallback，服务端仍即时结算、客户端仅延迟展示；精确事件帧、3D NIF/粒子、morph、内嵌 DDS、bullet/recast tick、visual 108 与 6 个缺失音效未闭合。
3. **装备**：Path 仅平移、无 bank/roll；Billboard mode `2–5` 为全向近似；内嵌 `NiPixelData` 未支持；`weapon_ammo`、未知/条件 key 槽、逐件轴向与尺度校准、`TObjects` join 与精确动态颜色混合仍待完成。
4. **性能**：本机硬件 GPU 解锁帧率压力样本不代表所有硬件、移动端、长时运行、WebGL 丢失或最坏拥挤场景认证；服务端仍有 `droppedSteps=28` 的长压测追赶记录，固定子步配置断言通过但不等于全场景零丢步。
5. **测试**：全量唯一失败仍是既有外部 VMDK 描述符漂移；不得将外部失败归因于本轮代码，也不得写成 512/512 全绿。

## 10. 未执行的操作

- 未操作虚拟机 GUI；未修改原客户端、旧服务端、资源包或 VMDK。
- 未把 R046 正文残留的 `9 ms` 文案当作现行配置；未把 12 项断言误写为 11 项。
- 未把 `294/305/307` 的网格包/单测验证写成浏览器实装闭环；未把 5 个网格包引用 8 张纹理写成浏览器实际请求 8 张。
- 未把 `lg` 槽位恢复写成固定管线逐像素 1:1；未把 Zone 199 原雪地偏白误报为缺贴图。
- 未把动态 Billboard 近似、Path 平移或控制器页面时钟写成完整原版 NIF 时序。
- 未把未重跑的环境/植被/入口/装备近景基线写成本轮通过。
- 未把全量 Node 的唯一外部 VMDK 失败写成全绿。
