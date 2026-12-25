# Skill 台账


## 安装

本插件在公开合集 `junhuangdev/dsh-plugins` 的 `plugins/dsh-skill-ledger/` 目录。把下面这段交给你的 DeepSeek Harness：

```text
请安装这个 DeepSeek Harness 插件：https://github.com/junhuangdev/dsh-plugins/tree/main/plugins/dsh-skill-ledger
先读 README，确认当前版本的插件接口，再安装到我的当前 profile，保留已有插件和配置。
安装前先说明会改哪些文件；完成后告诉我启用了什么、怎么验收、怎么卸载。
```

安装后打开左栏的 **Skill 台账**。它是只读的：不启停、不编辑、不删除 skill。要改 skill，在对话里告诉 DSH；台账只记录发生过的事。也可以在这个开源插件的基础上改出自己的版本。


> 2026-12-24 晚：主页面已按 v4 视觉重做（CSS4 + V4 组件）——深绿 hero 卡、场景卡、问答卡和详情两栏；会话回合小条与右侧「本次使用」抽屉随后也按 v4 重排（V4SkillRecordChip / V4TurnDetailDrawer）。

> 2026-12-24 晚：对话进行中，在「深度求索中」运行状态下方、输入框上方新增「Skill 台账 · 本轮」实时条：skill 调用一出现就显示 `载入中` → `已载入` / `载入失败`；换到下一轮清空，回合结束自动收起。原有回合尾小条不变。按 Jun 19:50 反馈，位置从 quota 下方移到运行状态下方；按 20:01 反馈统一圆角/字号/等宽名；按 21:43 反馈（P5），进行中不再用浅绿 success 底，改为和结束 quiet 态同一低饱和中性底；文案改为 `本轮未记录到 skill 调用`、`已载入 N 个`、`最后检查命令通过`、`未识别到检查命令`（`已载入` 只说明调用返回指令正文，不代表仍在生效）。

> 2026-12-24 晚 0.2.1：打开台账/「全部 skill」不再每次重读全部会话日志。用量摘要按会话 cursor/revision 存 `usage-cache.json`，只重算变了的会话；标题从已读 events 的最后一个 session/title 折叠（与 seq 同一事件切面）；usage 摘要带 persistence instance token（revision 只在同一 service instance 内可比，DSH 重启后首次会重建缓存）；SKILL.md 的字符/行数/hash 按 stat 缓存；观察 store 内存化并只在有变化时落盘。第一次（没缓存）仍要扫一遍最近的会话。

> 2026-12-24 22:12 再按反馈重排（P6）：结束态 chip 也改用 quiet 中性底；成功后不再在 chip 上显示检查通过/未识别检查命令这类结果词（只有失败/未正常结束保留告警）。右侧「本次使用」抽屉放大文字和留白、概览改为中性卡，不重复「看了哪个 skill」，把选择依据、后续动作、检查命令收进默认折叠的 `details`。

> 2026-12-24 22:43 确认 v5 原型并实装：把低饱和浅绿加回进行中/结束的 chip（sage 底/边/字，同一个壳）；phase 小标为 `本轮 · 进行中` / `本轮 · 已结束`，并显示 `已载入 N 个`、方式；通过/未识别结果词只进抽屉，失败/未正常结束才在 chip 上告警。右抽屉按 v5 重排（中性 sage 概览、白卡、折叠 details）。同时修了空闲会话点开抽屉无样式：P6 误把 `v4d-*` CSS 放进只在实时条存在时注入的 `CSS_LIVE`，已移入 `CSS5`，并让 `V4TurnDetailDrawer` 自挂 `<style>`。

> 2026-12-24 23:22 起做对抗审查与修复循环：修了 live 抽屉焦点陷阱/焦点归还、首次 aria 播报、打开时 2 秒刷新（结束停、回合结束保留已打开抽屉）、session 缓存与 retry 队列、长 skill 名按名换行、faint 对比度与 live hover/focus；live 抽屉里的 skill 名已实点可跳详情。第二轮 fresh 复核补：本轮尚未出现在 15s 快照时单次重取（以及 running→false）、dialog 本体初始 Shift+Tab 边界、turn 结束后的焦点回退、CSS_LIVE 同色对比度、error 优先显示读取失败。测试 30/30。 第三轮复核再收窄：running→false 只重取缺本轮记录或仍 running 的尾 chip；焦点回退要求可见，导航后异步聚焦详情“← 全部 skill”。 第四轮改用 `endKind===null` 判进行中（`outcome=not-used` 但尚未结束的空 skill 轮不再误判/漏重取）；详情 loading/error/缺失分支补 `← 全部 skill`。

DSH 的 skill 台账：**目录、使用、改动**都在这里留下可核对的账。只读；不启停、不修改、不删除 skill。

左栏只有一个入口 **Skill 台账**。原名 Skill 记录；旧「技能地图」插件已并入并卸载。

## 四个标签

- **最近用过**：近 7 天多少次、哪些 skill 被用过/没被用过；点「打开记录」回到那一次。每轮回复末尾还有 `Skill 台账` 小条，点开看本次使用。
- **全部 skill**：全部 71 个（以当前目录为准）按用途场景排好：写作与表达 / 研究、思考与设计 / 审查、诊断与复盘 / 开发流程 / Next.js 与前端 / Vercel 平台 / 本机与配置 / 未归类。保留旧技能地图的 62 条中文说明，其余用 description 兜底。可按场景、近 7 天用过/没用过、仅手动手筛选。
  - 顶部搜索框就是原来的「按任务找 skill」：留空看全部；输入一件事，只按名字 + description 的字面重合给候选。不是语义检索，不代表模型最后会选择它；没命中不等于没有这个能力。
  - 点任意一行看 skill 资料：来源、成本、调用规则、最近使用、`SKILL.md` 全文。
- **维护**：回答五种问题——哪些用得最多、哪些没怎么用、哪些需要升级、哪些可以清理、哪些已经过时。
  - 「用得最多 / 没怎么用」是统计，能直接答（限定近 7 天，不能说“从没用过”）。
  - 「需要升级 / 可以清理 / 已经过时」是判断：只给线索（如 180 天没改的本地文件）或“还不知道”，不拿日期、调用次数冒充结论。
  - 「体检记录 · DSH 判断的」：DSH 做过体检后写下的结论、依据、时间、会话。没有记录 = 没检查过，不是没问题。
- **改过什么**：观察基线之后 skill 的 description / 调用权限 / 正文改动。只有同一观察时间窗内、会话工具写入了精确 `SKILL.md` 时才标「DSH 改的」，否则「未归因」。正文改动以行级 −/+ 显示。

## 边界

- 只读；不写 skill、不改配置、不跑模型、不上传。只写自己的观察缓存、用量摘要缓存和（只读展示的）体检记录。
- 实时条只回答“本轮已经调用或载入了哪些 skill”：`载入中` 是 skill 工具已调用、结果未到；`已载入` 是结果带完整指令正文；`载入失败` 是调用报错或结果没有指令正文。载入不等于模型一定遵循，也不保证跨轮或压缩后仍在上下文中。
- 自动选中只叫「自动（推断）」：没有发现 `/name`，不代表知道模型为什么选它。description 显示的总是当前值（不是调用当时快照）。
- 同一轮随后的动作只列时间顺序，不证明是 skill 导致的。检查结果只报会话里记录到的命令/退出码，不判定任务本身对错。
- 管理归因只认时间窗内精确写入 `SKILL.md` 的会话工具记录。
- 主页面未绑定当前会话：范围是一个活动会话的目录。
- 常驻成本只算进入模型目录的 `modelInvocable` description，并按最多 500 字符裁剪；是粗估不是账单。
- 体检记录由 DSH 写、台账只展示。**触发**：用户开口；或 DSH 在要动 skill 前 / 改动后 / 使用异常后自己查。没有后台定时器，也没有“开始体检”按钮。

## 数据来源

- Host 用 `ctx.sessionQuery` 读会话事件；用 `ctx.skills.snapshot({scope,cwd})` 读分层 skill 目录（个人级、项目级、内置/provider）。
- 实时条用 Host 的 `sessionProjections` 单元 `skillRecordLive`（stateVersion 2）：按 `turn/start` 清零，从 `tool/call(name=skill)` + 对应 `tool/result`、以及 `skill-invocation` 的 `user/message` 折叠出本轮调用；state 里保存可复用的 view 引用，Client 用 `useProjection` 读结果，`useSession(running)` 控制显示。实时条自身不轮询、不扫全量日志；只有用户打开的 live 抽屉每 2 秒 refresh `/session`（turn 的 endKind 非 null 即停）；`wire.summary=false`，不进会话列表摘要。
- 用途场景和一句话说明来自旧技能地图的 `annotations.js`，已并入 `lib/annotations.js`。
- 观察缓存：`~/.dsh/storages/skill-record/observations.json`（两次观察之间比对改动）。
- 用量摘要缓存：`~/.dsh/storages/skill-record/usage-cache.json`（按会话 `seq` 或 persistence `revision` 失效；只保存每轮 skill 名称、方式、时间和 outcome，不保存正文；没有缓存的第一次会扫最近的会话）。
- 目录文件信息：内存里按 `mtime/ctime/size/ino` 缓存 71 个 SKILL.md 的字符数、行数与 hash；stat 变了会重读。`/catalog` 与 `/usage` 并发的目录构建共用一次（不跨请求保留）。
- 体检记录：`~/.dsh/storages/skill-record/checkups.json`。由 DSH 用 `scripts/checkup.mjs` 写入，见 `docs/CHECKUP.md`。
- 路由：`GET /dsh-skill-record/{catalog,session,usage,changes,skill-content,checkups}`，仅 owner 同源可用。

## 入口

- 左栏「Skill 台账」。
- 每个会话回合尾部的 `Skill 台账` 小条 → 右侧「本次使用」抽屉。尾 chip 与进行中条同为低饱和浅绿壳（`#f1f6ee` 底 / `#cfdfce` 边 / `#31513e` 字），显示 `本轮 · 已结束`、名字、`已载入 N 个`、方式（`自动·推断`/手动）和箭头；成功/未识别的结果词不进 chip，失败/未正常结束才保留告警；点开抽屉看结果、选择依据、后续动作和折叠的检查命令。
- 对话进行中、「深度求索中」运行状态下方（`conversation.input.dock` order 25，在 quota-watch order 30 之前）：`Skill 台账 [本轮 · 进行中] · <名称、名称> · 已载入 N 个 · 自动·推断 ↗`；未完成才逐项标 `载入中` / `载入失败`，同名合并；只在该轮有 skill 时出现，回合结束收起。与尾 chip 共用同一块低饱和浅绿、圆角、字号与等宽名字。
- 原「技能地图」入口和 bundle 已移除；其用途分类与说明已并入「全部 skill」。

## 测试

```bash
node --test test/*.test.mjs
```

30 项：原先的 13 项（session 归属 / 手动 `/name` 注入 / 正文 diff / 归因窗口 / checkup CLI 等）+ 10 项实时投影测试（同引用空转、载入中→已载入、失败、手动注入、换轮清零、同名合并优先级、失败后重试、view 引用复用、state/view schema、坏参数与稳定 key）+ 7 项 0.2.1 缓存测试（坏缓存丢弃、seq 优先于 revision、紧凑 usage 抽取、sessionTitleOf 折叠、stat 相同时复用/变化后重读、live seq 的 inclusive cursor 换算、persistence instance 切换清缓存）。
