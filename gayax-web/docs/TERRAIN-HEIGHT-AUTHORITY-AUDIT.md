# 权威地形高度闭环审计

> 现行修订（E75 / `v0.2.2`）：本文初轮审计后的五个 Web 消费点已统一改为
> `mapWidth/width` 与 `mapHeight/height` 区间步长。Zone 199 的 3,077 个刷点组中，
> 与地形高度差不超过 1 的组由 `2,286` 升至 `2,743`，差异超过 100 的活跃组由
> `20` 降至 `19`，最大偏差更新为 `806.3257184`。E70 也已把 NPC/怪物初刷、重生与
> 布局位移接入统一 terrain resolver；但桥梁 pivot/支撑、静态 NIF 代理、三维碰撞
> 与水面运行时仍未闭合。下文保留初轮发现与当时边界，作为修复前的审计记录。

## 结论

1. **服务端已有 A 级地形高度查询能力**：`src/terrain-format.js` 与 `src/terrain.js`
   已按原版 `get_zPos_on_map_position` 公式，从 `height<zone>.raw` 解码反向行序
   `uint16`，执行双线性采样与 `(raw - 10000) / 20` 变换。
2. **玩家已有逐 tick 权威贴地路径**：`src/realtime.js` 对玩家的固定步长循环调用
   `stepJumpState()`，后者通过高度采样在每个 tick 同步 `entity.z`。因此此前文档中
   “完全缺少权威高度”的表述过于笼统；实际缺口是严格采样契约、证据元数据、Mob
   贴地、水平阻挡和坡/水/建筑碰撞。
3. **初轮审计时 Mob 尚未接入地形 Z**：`src/mob-runtime.js` 当轮默认
   `resolveSpawnZ` 直接返回 `SpawnGroup.z`；该缺口后续已在 E70 接入统一
   terrain resolver，但这不等于完整三维场景碰撞已经闭合。
4. **不能直接用地形高度覆盖所有刷点 Z**：全部可玩区 16,364 个可比对组中，12,215
   个中心高度与刷点表 Z 相差不超过 1，但 274 个差异超过 100；Zone 199 初轮
   3,077 个组中有 2,286 个相差不超过 1、20 个活跃组差异超过 100，最大为
   `805.46826468`。E75 修正区间步长后，对应数字更新为 `2,743/3,077`、异常组
   `19`、最大偏差 `806.3257184`。这些大偏差仍可能对应高台、洞穴、室内或水体
   特殊规则；在恢复 `relocate_spawn_on_tinfo` 与完整支撑语义前，不能盲目覆盖。
5. **地形覆盖仍有空缺**：17 个可玩区中，完整 `height + tinfo` 只覆盖 13 区；
   Zone 120、520 无高度文件，Zone 220、320 只有高度没有 `tinfo`。

## 本轮落地

- 新增 `src/terrain-height.js`：
  - 统一声明 A 级证据来源与 `get_zPos_on_map_position` 元数据；
  - `createTerrainHeightSampler()` 预缓存网格参数并提供严格边界双线性采样；
  - `sampleAuthoritativeTerrainHeight()` 返回 `available / fallbackUsed / reason /
    zoneId / raw / grid/cell/fraction / evidenceLevel`，不把越界结果静默夹到边缘；
  - `auditSpawnTerrainAlignment()` 量化刷点表 Z 与地形 Z 的偏差并保留异常样本。
- `src/jump-physics.js` 改为使用严格权威采样接口；越界或缺少地形时显式回退到跳跃
  配置的 `terrainFallback`。
- 新增 `scripts/audit-gayax-terrain-height.mjs`，输出
  `output/terrain-height-authority-audit.json`。
- 新增 `test/terrain-height.test.js`，覆盖合成双线性/越界、能力元数据、真实
  Zone 199 一致性、玩家跳跃复用及刷点审计。

## 初轮严格边界（历史）

- 当前 `terrain.js/getTerrainHeight()` 为兼容旧调用仍会在边界内夹取；新权威接口
  才严格拒绝越界。调用方不应把旧函数当作越界校验器。
- 初轮没有直接修改 `realtime.js`、`world-renderer.js` 或 `mob-runtime.js`；
  E70/E75 已先后推进 NPC/Mob 地面解析与地形网格，但建筑/植被/水面碰撞和完整
  三维支撑仍未闭合。
- `SpawnGroup.z` 大偏差样本可能对应高台、洞穴、室内或水体等特殊规则；该审计是
  接入 `relocate_spawn_on_tinfo` 前的证据输入，不是永久覆盖白名单。
