# 角色原画帧（大肥鱼项目素材）

本目录是从上游原画图集冻结出来的 300×300 透明 PNG 帧，供 `DshDesktopSprite` 的 `PetMedia` / `PetAnimator` 按帧时长播放。每帧保留角色完整站立构图，左上角为透明画布原点。

- 上游：YunYueSama / [`codex-deepseek-pet`](https://github.com/YunYueSama/codex-deepseek-pet) 的 `assets/whale/v4` 图集
- 许可：大肥鱼项目署名许可 1.0（随应用打包的 `ASSET_LICENSE.md` 与 `LICENSE.txt` 为准）
- 生成：读取 512px 图集格子，缩放到 300px；没有重绘角色

## 动画序列

| 文件前缀 | 帧数 | 来源图集 / 顺序 | 总时长（约） | 用途 |
| --- | ---: | --- | ---: | --- |
| `pet_idle_00..11` | 12 | `dense-idle` 0–11 | 1.68s | 空闲循环 |
| `pet_running_00..04` | 5 | `work-feedback` [0,1,2,2,3] | 1.26s | 进行中阅读循环 |
| `pet_waiting_00..08` | 9 | `work-think` [0,1,2,3,4,5,5,6,7] | 1.625s | 等你确认思考循环（先播 `pet_wave_*` 入场一次） |
| `pet_ready_00..12` | 13 | `dense-dance` 0–12 | 1.245s | 新完成入场跳舞一次 |
| `pet_blocked_00..09` | 10 | `reactions` [0,12,13,14,15,15,14,13,12,0] | 1.065s | 出错入场委屈含泪一次 |
| `pet_wave_00..11` | 12 | `dense-wave` 0–11 | 1.115s | 等你确认入场提醒；新完成待机时每 3 秒轻挥一次 |
| `pet_blockedHold_00..05` | 6 | `reactions` [13,14,15,15,14,13] | 2.24s | 出错入场后的低落循环，不回到站立 |
| `pet_static_idle` | 1 | `dense-idle` 0 | — | 减少动态效果代表静帧 |
| `pet_static_waiting` | 1 | `work-think` 5 | — | 减少动态效果代表静帧（托腮思考） |
| `pet_static_running` | 1 | `work-feedback` 2 | — | 减少动态效果代表静帧（捧书阅读） |
| `pet_static_ready` | 1 | `dense-dance` 7 | — | 减少动态效果代表静帧（开心舞蹈姿势） |
| `pet_static_blocked` | 1 | `reactions` 15 | — | 减少动态效果代表静帧（委屈含泪） |

每帧时长定义在 `DshDesktopSprite.swift` 的 `PetMedia`；`PetAnimator` 负责阶段切换：等待入场 → 思考循环；完成跳舞一次 → 开心静帧 3s → 轻挥一次 → 循环；出错委屈一次 → 低落循环。
