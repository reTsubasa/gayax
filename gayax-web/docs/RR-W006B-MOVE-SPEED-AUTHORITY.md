# RR-W006B · 角色与怪物权威移速

> 日期：2026-12-17
> 对应：`RR-W006B / E66`、`RR-02 / RR-05 / RR-08 / RR-11 / RR-16`
> 关联：Issue `#20`；后续边界保留于 Issue `#14`（Space 跳跃/跨 Zone）与 Issue `#15`（地形、坡面与碰撞权威）
> 范围：只恢复速度公式、`0.1` 世界单位换算、PC 装备重量惩罚与 NPC 负速/`position_type` 语义；不包含输入、跳跃、动画步频、Zone 拼接、接缝、命中特效或水面渲染。

## 1. 证据等级与输入

| 等级 | 结论 |
| --- | --- |
| A | 原版 `hp_run_speed.txt`、`spawn_change_modspeed`、`get_speedmod_by_itemsweight`、`make_spawn_npc`、`update_local_spawn_position` 与 `calculateMove` 常量可直接复核。 |
| A | 速度 100 对应约 `10` 世界单位/秒；PC 装备重量惩罚只在 `itemsWeight >= curSTR` 时产生；`fixed/statue` 与原始负 `runSpeed` 的移动速度为 0。 |
| B | 客户端 `spawn+0xfc` 速度归一化字段与 `WORLD_CLIENT_UNITS_PER_WORLD_UNIT=20` 交叉支持世界尺度换算。 |
| C | 动画播放率/步频、`maxVitHp` 与运行时 `maxHp` 的精确关系、`weightReduction` 进入重量汇总的位置、坡面 `get_climb_speed` 接入与完整 buff 到期链尚未闭合。 |

输入身份：

| 输入 | SHA-256 |
| --- | --- |
| `hp_run_speed.txt` | `6aa1208e5ff81d5863f1e8daf26f3da02105b690350dc1907178b78596336b03` |
| 旧服务端 `zoned` | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` |
| 原客户端 `gayax.bin` | `5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a` |
| `gayax-content.json` | `f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e` |

## 2. 原版公式

`hp_run_speed.txt` 的每档值是加性修正，不是运行时乘数：

| HP 百分档 | PC 表值 | PC 修正 | NPC 表值 | NPC 修正 |
| --- | ---: | ---: | ---: | ---: |
| 1–10% | 50 | -50 | 30 | -70 |
| 11–20% | 70 | -30 | 50 | -50 |
| 21–30% | 84 | -16 | 70 | -30 |
| 31–40% | 100 | 0 | 83 | -17 |
| 41–100% | 100 | 0 | 100 | 0 |

`spawn_change_modspeed`（`0x080c20b8`）：

```text
hpModifier = hp_run_speed[PC|NPC][hpPercent] - 100

PC weightPenalty:
  itemsWeight < curSTR ? 0
  : round(-100 * (itemsWeight - curSTR) / curSTR)

NPC weightPenalty = 0

rawModSpeed = speedMod
            + baseRunSpeed
            + weightPenalty
            + hpModifier
            + positionTypeModifier

effectiveMoveSpeed = clamp(rawModSpeed, 0, 255)
```

`positionTypeModifier` 只对 NPC 的 `fixed` 与 `statue` 生效，值为 `-10000`。缺失 `runSpeed` 时仍仅供接口兼容回退到 100；真实 `0` 与负值不被清洗。

位移单位来自 `update_local_spawn_position`（`0x080a6550`）与 `calculateMove`（`0x080abeb0`）：

```text
speedParam = effectiveMoveSpeed / 100
localMove  = direction * 200 * speedParam * dtSeconds
serverMove = localMove / 20
           = 0.1 * effectiveMoveSpeed * dtSeconds
```

因此 `effectiveMoveSpeed=100` 时权威速度约为 `10` 世界单位/秒，20 Hz tick 每步位移 `0.5`。

## 3. 实现映射

| 文件 | 变更 |
| --- | --- |
| `gayax-web/src/movement.js` | 共享 raw/effective 分层、加性 HP 修正、重量惩罚、NPC HP 档、`fixed/statue -10000`、`0..255` 夹取与 `0.1` 世界单位换算。 |
| `gayax-web/src/realtime.js` | 登录、属性/装备刷新、受伤、死亡、复活与移动 tick 统一使用共享 profile；快照和 `movementRules` 暴露完整诊断字段。 |
| `gayax-web/src/gameplay-engine.js` | 只汇总已装备物品的 `item.weight`，输出 `equipmentWeight`、`itemsWeight` 与诊断值。 |
| `gayax-web/src/mob-ai.js` | 移除 `60..180` 速度夹取与无证据的 `1.15x` 回巢倍率；保留负目标速；脱战与每步 AI 同步速度 profile。 |
| `gayax-web/src/mob-runtime.js` | Mob 创建与受伤后重算速度；公开实体暴露原始值、修正项、effective 与世界单位字段。 |
| `gayax-web/scripts/client-entry-flow-smoke.mjs` | 浏览器移动断言改为约 `10` 世界单位/秒，权威快照为 `10`。 |
| `gayax-web/scripts/runtime-performance-smoke.mjs` | 仅将 `movementSpeedMatchesOriginal100` 阈值改为约 `10` 世界单位/秒，不混入渲染遥测改动。 |

公开快照保留 `rawModSpeed`、`effectiveMoveSpeed`、`worldUnitsPerSecond`、`baseRunSpeed`、`hpSpeedModifier`、`weightSpeedModifier`、`moveSpeedModifier`、`speedMod`、`itemsWeight` 与 `curSTR`，便于区分“原版原始速度值”和“Web 世界单位/秒”。

## 4. 验证

定向 Node 测试（本地以被忽略的 `imports/` 与 `node_modules/` 挂载运行）：

```text
node --test test/movement.test.js test/mob-ai.test.js \
  test/mob-ai-runtime-exact.test.js test/mob-runtime.test.js \
  test/multiplayer.test.js test/realtime-scheduler.test.js \
  test/gameplay-engine.test.js test/mob-ai-integration.test.js

102 tests / 102 pass / 0 fail / 0 cancelled / 0 skipped
```

覆盖要点：

- HP 档加性向量、`speedMod` 加性、超重 `-100`、负速与超速夹取。
- 全量 29 条负 `runSpeed` 与 38 条 `fixed/statue` Mob 均解析为静止。
- 20 Hz 调度、调度延迟补齐与长停顿重同步均按 `0.01` 世界单位/毫秒积分。
- PC 装备重量只计算已装备项；未装备背包重量不进入惩罚。
- Mob 受伤、脱战回巢与公开快照速度字段同步更新。

真实 Chromium 入口烟测（`node scripts/client-entry-flow-smoke.mjs`，本地挂载忽略资源）：

```text
status=passed
assertions=18/18
movement.averageSpeed=10
movement.medianMovingFrameSpeed=10
movement.movingFrameRatio=1
movement.pathDistance=14.34 over 1434.8 ms
movement.skippedFrameCount=0
movement.authoritativeSpeeds=[10]
reloginWorld.movement.predictionError=0
```

其余门禁：干净公开仓库核心测试 `62/62`、路线图校验、仓库卫生检查、改动文件 `node --check` 与 `git diff --check` 均通过。

完整本地测试集在当前公开基线上为 `539 tests / 504 pass / 35 fail`；35 项均位于本切片未修改的文件，主要是公开仓库有意排除的原客户端/旧服务端资源（`Gayax辉煌客户端/`、`Gayax辉煌服务端/`）相关测试，以及基线渲染源码与后续契约测试之间的既有不一致。本 PR 不宣称完整本地套件全绿。

## 5. 保持未闭合的边界

1. 动画播放率与动作选择仍不消费速度；不得将 `speed/100` 写成已证实的原版 KF 步频公式。
2. `spawn_cal_pure_vithp_table` 与运行时 `maxHp` 在装备/临时增益下的差异尚待闭合。
3. `weightReduction` 与完整 buff/debuff 到期、施法槽触发链尚未闭合。
4. `get_climb_speed` 的 `cos²` 修正、地形高度与建筑碰撞权威属于 Issue `#15`，本 PR 只保证平面速度单位。
5. Space 跳跃、跨 Zone 传送、地图接缝、命中特效和水面渲染均未纳入本切片。
