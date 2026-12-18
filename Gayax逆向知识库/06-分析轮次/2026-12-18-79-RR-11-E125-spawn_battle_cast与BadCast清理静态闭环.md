# E125：spawn_battle_cast 与 BadCast/队列清理静态闭环

- 轮次：79 / RR-11-U05、RR-11-U06（关联 RR-09-U04、RR-09-U06、RR-16-U06，仅列依赖/消费关系）
- 证据编号：E125
- Issue：73
- 生成日期：2026-12-18
- 结论状态：`B-partial`（仅维持提案，不改共享台账）
- 静态边界：`staticOnly=true`；`runtimeClaim=false`
- 复算器：`gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs`
- 产物目录：`gayax-web/output/reverse-e125-spawn-battle-cast-static/`

## 1. 范围与门禁

本轮只对 canonical `zoned` ELF32/i386、7 张 `game/newworld/zoned/*.txt` 表、STABS 布局和冻结的 E84/E117/E120 证据做字节级核验与脚本内确定性复算。未执行原始二进制或客户端/服务代码，未联网、SSH、连接数据库、启停服务或使用 VM/GUI，未抓包、注入、写库，也未修改产品代码、共享路线图/记分卡、Issue/Projects 或 Git。

E125 闭合的是以下静态合同：

- `spawn_battle_cast` 完整 765 B 的控制流、调用者/内部调用图、前置门与双技能输入；
- `attack_vs_battle_cast` / `battle_cast_prob` / `stat_bonus` 查表、clamp、f32 量化、PVX 倍率、1..99 成功率与 RNG 边界；
- defender skill `<1` 与 roll 失败共用清理链，以及 caster 为空的边界；
- `spawn_badart_hit` / `spawn_full_resist` 的 18 B payload、直接/邻居分发、距离/可见性规则与距离常量消歧；
- `DoBadCast` 的包头发号、22 B 记录前缀、532 B 步长、150000 槽位 output_queue 与 wrap/full 提交规则；
- `get_spawn_distance2` 的 0x080a6108 实体与 0x080b8184 同名副本消歧；
- E84/E117/E120 冻结证据保持，以及 E120-R08 的“函数内部静态闭合、下游运行态继续开放”。

以下内容保持 blocked，不作运行态声明：x87 80-bit 逐位精度、真实 cast/skill/runtime 字段值、全局 RNG/output_queue 并发与消费者、BadArt/FullResist 邻居生成及玩法语义、FullResist 可达调用路径、E120-R08 下游运行态后果与纯静态证据边界。

## 2. 输入、依赖与二进制锚点

### 2.1 冻结依赖（9/9 身份匹配）

| 依赖 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `server/home/game/newworld/zoned/zoned` | 3,380,823 | `37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb` |
| `reverse-e84-combat-mob/evidence.json` | 93,432 | `230bd27249db2e13f8f8618ab7e1c5b9e6540d84b5a340e7848d9bcf4d564901` |
| `verify-combat-mob-contract.mjs` | 99,472 | `743c65f229b523f15db6b6c333980819dfe7a6beaa3fb4294e51b38174847b0a` |
| `reverse-e117-combat-protocol-runtime/evidence.json` | 132,472 | `3a9e62a4920fbaa030fe79e2cb33b308508c90c05bec7b0ac74c6d51e7f9c7c0` |
| E117 第 65 轮报告 | 25,616 | `e345d7b7d6907e0c98d6c2b4b299a9cac45e3cae49d4652bcf49ea10191b0994` |
| `verify-e117-combat-protocol-runtime.mjs` | 85,024 | `2de4368eedf583eebc2e38e7724d6317f1689efb5c7c14e13a6458b2cd1771f1` |
| `reverse-e120-weapon-skill-damage-static/evidence.json` | 275,887 | `c4fa5a56c0f663b31a59af6e2d73087b3966da4af814f63783881e2f8425f8bb` |
| `verify-e120-weapon-skill-damage-static.mjs` | 172,940 | `56352b89c6a44eeca763d47d16610538bdf98a7e0474d0ce8b1379bcbdd83615` |
| E120 第 72 轮报告 | 18,202 | `249b5096e335660b6ff8c86991a1a039c37f78aed15d5ea8a42ee36c8e2c6dde` |

### 2.2 表、ELF、锚点与调用图

- 7 张 canonical 表的字节数、SHA-256、表头列数、数据列数、行数、首尾标签与整数单元全部匹配；总数据行 `1,763`，`bootRows` 全部一致：
  `stat_bonus` 255×32、`strength` 100×8、`strength_mod` 4×6、`random_1_100` 1000×1、`attack_vs_battle_cast` 200×33、`battle_cast_prob` 200×8、`war_balance_mod` 4×6。
- ELF32 little-endian i386；entry `0x0804a250`，1 个可执行 PT_LOAD 和 1 个数据 PT_LOAD；8 个目标 section、25 个完整函数/同名副本 span、4 个 IEEE-754 f32 常量、27 个字节锚点全部逐字节匹配。
- 7 个表启动包装均按实际的 `push imm8` / `push imm32` 行编码逐一解析，统一指向 loader `0x08122254`；7 个 getter 均唯一编码 BSS 表基址。
- 21 个直接 CALL 目标共 411 条直接调用边完全匹配；`spawn_full_resist` 直接调用者为 0；`DoBadCast` 直接调用点为 `0x080a5738/0x080a57a2/0x080a58c0/0x080a592a`。
- STABS：`ArtTag` 2 份（`style` 位于 bit 2912，即 byte `0x16c`）、`castTag` 4 份（48 B，`part@+0x08`、`timeid@+0x14`、`bstatus@+0x24`）、`t_BadCast` 3 份（18 B，9 个 LE16 字段位于 `+0x00..+0x10`）全部匹配。

## 3. A/B 级静态闭合

### 3.1 `spawn_battle_cast` 入口、门与内部调用图（E125-F01、F08）

- `spawn_battle_cast` (`0x080c262c`, 765 B, SHA-256 `35e9701135b45c7a46ef47066686fa3520d75dd63007401fc1228775fd672044`) 有 8 个直接调用者；E125 与 E120 的 8 个 caller 集合完全一致，其中近战主/副手 callsite 为 `0x080ba738` / `0x080ba78b`。
- 765 B span 中有 15 个原始 `E8` 字节；其中 4 个位于立即数内部（`0x080c26a7/0x080c26aa/0x080c271a/0x080c272a`，解析目标不在可执行 PT_LOAD 内），其余恰好 11 个为有效直接 rel32 CALL：
  - `0x080c2632 -> 0x08049aa0` (`mcount`)
  - `0x080c265a -> 0x080a1088` (`is_spawn_casting`)
  - `0x080c269d -> 0x0808afac` (`get_spawn_skill`)
  - `0x080c26c1`、`0x080c28fe -> 0x080a5628` (`spawn_badart_hit`)
  - `0x080c270a -> 0x08121d54` (`get_attack_vs_battle_cast_table_value`)
  - `0x080c2742 -> 0x08121da0` (`get_battle_cast_prob_table_value`)
  - `0x080c2758 -> 0x08120d34` (`get_stats_bonus_table_value`)
  - `0x080c27bc`、`0x080c27fb -> 0x080c1de0` (`adjust_pvx_balance`)
  - `0x080c28e1 -> 0x08123630` (`number1_100`)
- 门顺序由字节锚点及模型固定：`victim!=null` -> `attacker!=victim` -> `is_spawn_casting(victim)!=0`（含 cast 非空与 `bstatus!=0`）-> `cast` 指针检查 -> `part.style(0x16c)==1` -> `get_spawn_skill(victim,0x21)>=1`。任一前置门失败均不发生 RNG。
- E120-R08 的函数内部静态问题现已闭合：11 个直接 CALL 中不存在成长、经验或状态写入调用。E120 证据保持字节不变，E120-R08 仍为 `blocked`，因为 helper 的下游运行态后果、真实 RNG/队列消费与实机状态尚未捕获；本轮不把它升级为运行态闭环。

### 3.2 双技能输入、查表与公式（E125-F02）

- 第三参数是 `attackerSkillIndex`，不是 defender skill；攻击表列为 `attackerSkillIndex+2`，行是 `clamp(attacker.level,1,200)-1`。Defender 侧独立调用 `get_spawn_skill(victim,0x21)`。
- `defenderIndexRaw = trunc_toward_zero((defenderSkill21*16 + victim.level + 1) / 2)`；概率表仅对行号 clamp 到 1..200，列号为 `victim.battleCastClass-1`（未越界检查）；`stat_bonus` 仅对行号 clamp 到 1..255，列为 28。
- `defenderValue = trunc_toward_zero(0.009999999776482582 * f32(probability * statBonus))`。模型对越界列、active cast 空 `part`、有效 defender skill 后为空 `attacker` 显式报错，不臆造内存。

| 夹具 | attackerValue | defenderIndex | prob/stat | defenderValue | modifier/raw/clamp | roll | 结果 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 主 PVX（lvl63/idx9 对 lvl40/skill8） | 793 | 84 | 559 / 95 | 531 | 90 / 60 / 60 | 39 | `roll-success` |
| 2-vs-2 | 793 | 84 | 559 / 95 | 531 | 80 / 53 / 53 | 39 | `roll-success` |
| 非 PVX attacker kind `0x18` | 793 | 84 | 559 / 95 | 531 | 100 / 66 / 66 | 39 | `roll-success` |
| 低 clamp | 2792 | 9 | 0 / 69 | 0 | 60 / 0 / 1 | 1 | 成功（边界 `roll<=rate`） |
| 高 clamp | 1596 | 260 | 2162 / 190 | 4107 | 100 / 257 / 99 | 39 | 成功 |

### 3.3 PVX 倍率、RNG 与成功条件（E125-F03）

- 调用者只有在 `attackerBase=4, victimBase=2` 或 `attackerBase=2, victimBase=2` 时调用 `adjust_pvx_balance(victim,attacker,1)`；其他 attacker kind 使用默认 `100`。`adjust_pvx_balance` 自身虽支持 second base `4/0x16/0x18`，但 `spawn_battle_cast` 的 rate 分支不会为 `0x16/0x18` 选择 strength-mod，夹具中 `0x18` 得默认 rate `66`。
- `rawRate = trunc_toward_zero(rateModifier * (defenderValue / attackerValue))`，最终 clamp 到 `1..99`。valid defender skill 必调用一次 `number1_100`；成功条件为 `roll <= clampedRate`，因此 `roll=60,rate=60` 成功，`roll=61,rate=60` 进入失败清理。
- `number1_100` 在 `0x081680a8` 的 cursor 上先读表再自增，模 1000；已验证 cursor `0/45/60/89/166/999` 对应 `39/60/1/61/53/33`，`999 -> 0`。

### 3.4 共用清理链与空 caster（E125-F04）

- Defender skill `<1` 与 roll 失败均严格按下列顺序清理：
  1. `spawn_badart_hit(victim, cast.part.artId, 4, cast.timeid)`；
  2. `cast.bstatus = 0`；
  3. `if (cast.ch != null) cast.ch.cast = null`。
- Defender skill `<1` 不画 RNG，但仍写一条 BadCast 记录；roll 失败消耗一次 RNG。`cast.ch == null` 时只跳过最后一步，仍完成 bad-art 与 `bstatus=0`，夹具验证无解引用错误。

### 3.5 BadArt 直接/邻居分发与距离副本消歧（E125-F05）

- Payload 18 B：bytes `0..7` 由生产者未初始化，后续位置为 `SpawnId@+8`、`SpellId@+10`、`TimeId@+12`、`Cause@+14`、`TargetId@+16=0`。
- `timeId==0` 为直接路径：仅要求 `kind & 0xfffe` 属于 `2/0x16` 且 runtime/holder 非空；不做距离或可见性检查（远坐标夹具仍成功）。
- `timeId!=0` 为邻居路径：顺序为 kind -> `get_spawn_distance2` -> runtime/holder -> visibility。距离阈值来自 `0x0814ed84` 的 `160000.0f`，精确等于 160000 接受，160801 与 NaN 拒绝；可见性读取 `holder+0x10+(source.id-1)`，要求 `0x80` 置位且 `0x04` 清零，`0x00/0x04/0x84` 均拒绝，`0x80` 接受。
- BadArt 实际调用 `get_spawn_distance2` 于 `0x080a6108`（86 B，47 个直接调用者，含 BadArt 站点 `0x080a56c5/0x080a584d`）；同名副本 `0x080b8184`（98 B）只有 3 个无关调用者 `0x080b4c35/0x080b58a4/0x080b5d6c`。

### 3.6 FullResist 目标与独立阈值（E125-F06）

- `spawn_full_resist` (`0x080a57ac`, 392 B) 与 BadArt 共用 payload/dispatch 结构，但 `TargetId` 写入 `victim.id`，邻居阈值来自独立地址 `0x0814ed88`（同为 `160000.0f`）。
- 夹具验证直接输出 `TargetId=0x3344`、邻居输出 `TargetId=0x4455` 且 `thresholdAddress=0x0814ed88`；其直接 CALL 扫描为零，故只闭合函数语义，不宣称存在可达玩法调用者。

### 3.7 DoBadCast 封包与 output_queue（E125-F07）

- `DoBadCast` 将 18 B payload 拷入“4 B holder + 18 B packet”的 22 B 记录前缀，并覆盖 packet bytes `0..7` 为：`magic=0xb38c`、`PktLen=0x000e`、`opcode=0x000d`、`timecode=uint16[0x083e982c]`。因此生产者未初始化的前 8 B 不会进入最终持久化包。
- 记录基址 `0x083fd6cc`，步长 `532` B；根结构位于 `0x083fd6c0`（read index `+0x00`、write index `+0x04`、full `+0x08`）。夹具槽 0/1 地址为 `0x083fd6cc` / `0x083fd8e0`，差值恰为 532。
- `commit_addto_queue` 容量 `150000`。write 由 `149999 -> 0` 时标记 full；已 full 时先推进 write，再令 `read=write`（丢弃最旧槽位语义）。空 queue 指针在模型中以 `E125_UNCHECKED_NULL` 显式失败。

### 3.8 冻结依赖保持

- E84 仍为 `227/227`、`failed=0`，保留 craft、`get_index_weapon_skill`、`skill_bonus(row=33)`、`defender_protect_evade` 残余字符串。
- E117 仍为 `staticOnly=true`、`runtimeClaim=false`、runtime probe `blocked`、`142` 项通过、`failedAssertions=[]`。
- E120 仍为 `308/308`、唯一 ID `308`、`failed=0`，E120 证据 SHA-256 保持 `c4fa5a56...5f8bb`；E120-R08 保持 `blocked`，近战 callsite 与 E125 复扫一致。

## 4. 八项关键纠正

| 编号 | 旧读/混淆 | E125 口径 |
| --- | --- | --- |
| C01 | 把第三个参数当 defender skill | 第三参数是 `attackerSkillIndex`，查攻击表列 `+2`；defender skill 独立取 `get_spawn_skill(victim,0x21)` |
| C02 | 所有表行/列都 clamp 或按整数百分比计算 | 攻击/概率表只 clamp 行 1..200，stat 只 clamp 行 1..255，列直接且未判界；先 `f32(prob*stat)` 再乘 `0.009999999776482582` 后截断 |
| C03 | rate 可到 100，失败才画 RNG | rate clamp `1..99`；valid skill 必画一次 `number1_100`；`roll==rate` 成功 |
| C04 | defender skill `<1` 直接返回无副作用 | 仍按 bad-art -> `bstatus=0` -> 条件清 caster 顺序清理，但不画 RNG；空 caster 只跳过最后写指针 |
| C05 | `adjust_pvx_balance` 支持 `0x16/0x18` 就视为调用者也会用 strength-mod | 调用者只选 base `4` 与 `2` 两个分支；`0x18` 在 `spawn_battle_cast` 中走默认 100 |
| C06 | BadArt 两条路径都查距离/可见性，或使用 `0x080b8184` | 直接路径不查距离/可见性；邻居路径按 kind -> `<=160000.0f` -> holder -> 可见性顺序；BadArt 目标为 `0x080a6108` |
| C07 | FullResist 与 BadArt 阈值/TargetId 相同 | FullResist `TargetId=victim.id`，使用独立阈值地址 `0x0814ed88`，直接调用者为 0 |
| C08 | payload 前 8 B 未初始化即入库；满队列先覆盖再挪 read | `DoBadCast` 覆盖 packet 头 8 B 后写 22 B 前缀；满队列推进 write 后令 `read=write`；wrap 149999->0 置 full |

## 5. 残余、路线提案与运行态验收门

### 5.1 七条 blocked 残余

| 编号 | 等级 | 内容 |
| --- | --- | --- |
| E125-R01 | A | x87 80-bit 中间精度在概率乘积、0.01 缩放与比值边界是否逐位等同 JS f32/double/`Math.trunc` |
| E125-R02 | A | `is_spawn_casting(null)`、active cast 空 `part`、有效 skill 后空 attacker、越界表列、零分母与空 queue 的真实可达性及故障后果 |
| E125-R03 | A/B | 实时 cast/part/style/artId/timeid/bstatus/caster、`get_spawn_skill(victim,0x21)`、class/stat row 的实际值未抓取 |
| E125-R04 | A/B | 全局 RNG cursor/table 与 150000 槽队列在并发生产/消费、消费者发包、full/drop 生命周期下的行为未观测 |
| E125-R05 | B | 邻居列表如何生成/排序、可见性实时更新、坐标边界、BadArt/FullResist 玩法后果及 FullResist 可达路径未闭合 |
| E125-R06 | B | E120-R08 下游运行态后果：helper/队列/表/RNG 消费者的成长、经验、状态、击杀、任务或网络效果未观测，E120-R08 保持 blocked |
| E125-R07 | C | 纯静态边界：不可把本轮结果作为运行态、线上服务或生产等价证据 |

### 5.2 路线状态提案（仅提案）

| 路线 | 当前 | 提案 | 理由 |
| --- | --- | --- | --- |
| RR-11-U05 | `B-partial` | 维持 | `spawn_battle_cast` 门、双技能、公式、PVX/RNG、清理与 11-call 内部图已闭合；x87、实时 cast/skill 状态与 E120-R08 下游运行态仍 blocked |
| RR-11-U06 | `B-partial` | 维持 | BadArt/FullResist payload、邻居距离/可见性、DoBadCast 封包与 queue wrap/full 已锚定；全局 RNG/queue 并发、消费者语义、邻居生成与 FullResist 可达性仍 blocked |

`RR-09-U04`、`RR-09-U06`、`RR-16-U06` 仅作为依赖/消费关联列出，状态维持不变；E125 不写共享路线图、记分卡或 Issue。

### 5.3 后续运行态验收门

1. 用受控原版运行捕获 PVX rate、`defenderValue` 与比例计算在近整数边界的 x87 中间值。
2. 记录真实 cast/caster/part/artId/timeid/bstatus、defender 0x21 skill、class/stat row，以及各未判空/越界边界的可达性。
3. 抓取全局 RNG cursor 的并发流、`random_1_100` 表读取、成功/失败分支的准确抽样次数。
4. 捕获 output_queue 的生产/消费时序、`0x083fd6c0..0x083fd6c8` 读写/full、wrap 与消费端丢弃语义。
5. 观察邻居列表构造、坐标/可见性更新、BadArt/FullResist 包的消费效果，并确认是否存在 FullResist 可达调用链。
6. 将 E120-R08 的运行态后果与 E125 静态闭合分开记录；任何运行态结论须另轮审批和回放，不据本轮升级为 `A-closed`。

## 6. 产物、确定性与复算结果

产物目录固定 5 个文件：

| 文件 | 字节数 | 行数 | SHA-256 |
| --- | ---: | ---: | --- |
| `schema.json` | 2,272 | 96 | `5de42c11d216913ab3ea11b80b3fb7c21641756db286e851684dddaaaa89d8c7` |
| `contract.json` | 115,071 | 3,665 | `5bf7aae9fa0996c9cd9d40c8cd39938be0b05d656356dbbe97aa18899e1e6358` |
| `evidence.json` | 306,572 | 10,057 | `6a0f527e1e07ebce4bf0c4d8f31f8ce9db8224cabaacba60fd44033e971d24cc` |
| `residuals.json` | 5,964 | 109 | `4961cdbf98d4f7d785eab49d5f8f9be17b5e5a432bb2c11b32ada98692cf3a71` |
| `manifest.json` | 2,626 | 75 | `bf8f6d41466be078f6f72922a9cd99454f06850daca81c9ac310e564c77bd31a` |

复算器：`gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs`，`193,181 B`、`5,586` 行，SHA-256 `224f8838ecd35dbc551515e6505ed24fbd4368922a8cdddd30984f7f8545e861`。

复现命令：

```powershell
node --check gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs
node gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs --write
node gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs --write
node gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs
```

实测结果：

- `183` 个断言、`183` 个唯一 ID，`183 passed / 0 failed`；
- 连续两次 `--write` 的 5 个文件逐字节 SHA-256 完全一致；
- 无参回读 `checked=5 / matched=5 / mismatches=[] / unexpectedEntries=[] / expectedNonRegularEntries=[] / missingExpectedEntries=[]`；
- 额外顶层文件门禁负测：回读与 `--write` 退出码均为 `1` 并拒绝 `unexpected-e125-gate.tmp`，移除后恢复 5 文件通过；
- `manifest.json` 仅记录复算器与 `schema/contract/evidence/residuals` 身份，不含自身哈希；`evidence.json` 不含 manifest 哈希且无时间戳字段；
- 核心计数：9 依赖、7 表、1,763 行、8 sections、25 span、4 f32 常量、27 锚点、7 表启动、7 getter、21 CALL 目标、411 直接调用边、3 个同名 distance2 调用者、11 个 `spawn_battle_cast` 内部直接 CALL（15 个原始 `E8` 中 4 个立即数排除）、STABS 2/4/3、8 findings、8 corrections、7 residuals、2 路线提案、9 acceptance targets、10 implementation requirements。
