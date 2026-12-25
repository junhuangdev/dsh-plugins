# Skill 台账 · 细节

- 名称：**Skill 台账**（用户 2026-12-24 定名）；包名/id 仍是 `dsh-skill-ledger`，资产目录 id 是 `DSH-SKILL-RECEIPT`。
- 版本：0.2.1，私有、未公开。
- 只读：不写任何 skill，不改 profile 配置；只写自己的观察缓存 `observations.json`、用量摘要 `usage-cache.json` 和（由 DSH 写的）体检记录 `checkups.json`。
- 合并：旧「技能地图」插件的入口/bundle 已移除；它的场景分类 + 中文说明（62 条）并进 `lib/annotations.js`，成为「全部 skill」的呈现数据。目录现在包含 DSH 当前可见的全部 71 个（不只是旧地图的三处用户级目录）。

## 加载性能（0.2.1）

- 用量：`buildUsage` 不再每 45 秒失效后重读 54 场会话的全部日志。每个会话存一条紧凑摘要（`seq`、persistence `revision`、`title`、`createdAt`、每轮 `{turn,skill,via,at,outcome}`）在 `usage-cache.json`。活会话只用 `seq`（inclusive cursor）验证、冷会话用 persistence `revision`；任一不匹配才发现重读：`observeSession(id,{projectionMode:'none'})` + `summarizeSession`。revision 按 DSH 合同只在同一 service instance 有效：缓存顶层记 `instance`（由 `persistence.identity` 的进程内稳定身份映射出的 UUID）；DSH 重启后 instance 变，直接重建（首次约 1.7s）；同进程插件重载 instance 不变、usage cache 命中保留，但首次仍需重建目录快照（约 0.7s），之后才全热。`sessionPersistence.list()`（约 7ms）+ `ctx.sessions.list()` 代替重新 `listSessions()`（约 42ms）；没有 persistence 时回退旧 `listSessions`。`observeSession` 因组合缺 message projection 失败时回退 `readSession`。
- 标题：从这次 `observeSessionSnapshot` 返回的同一事件切面取最后一个 `session/title` 的 `title`（与 DSH title projection 同一 fold，且不会把更早切面的标题配到更晚的 seq 上）。`/session` 与改动归因也共用这一个一次读的 `observeSessionSnapshot`，不再 `readSession` + `readTitle` 两次。
- 目录：`describeSkill` 的第二参数是 path→`{mtimeMs,ctimeMs,size,ino,chars,lines,hash,body}` 的内存 Map；文件 stat 未变就不重读 SKILL.md。并发 `/catalog` + `/usage` 对同一 session scope 的 `buildCatalog` promise 合并；结束后不留缓存（每次仍调 `ctx.skills.snapshot`，来源仍是它）。
- 观察：`observations.json` 的 store 只在首次用时 `loadStore()` 进内存；`observeNow` 仍每次比较 `snapshot`，但只在 fresh 变化、首次基线或缺 hash 的迁移时 `saveStore`。`observedAt` 另写一个 tiny `observed-at` sidecar（每次观察都写，避免重启后归因窗口回退）；`/catalog` 与 `/changes` 的 `observeNow` 串行执行，避免半归因事件被另一请求读到。
- 口径没变：`scannedSessions` 仍是被纳入统计的候选会话数（缓存命中同样计入）；`candidateSessions`、`top/recent/unused`、`days`、`cwd` 与旧实现同一份 frozen 会话数据逐字段相等。

## 判定口径

- 手动 / 自动：`skill-invocation` user message 是 DSH 手写 `/name` 的持久标记；用户消息里的 `/name` gesture 也归手动；否则记作「自动（推断，未发现 /name）」。自动不是对模型选择过程的证明。
- 实时条（`sessionProjections` key `skillRecordLive`，stateVersion 2）：只看最近一次 `turn/start` 之后的事件；`tool/call` 的 `name=skill` 先记 `载入中`，对应 `tool/result` 返回且带 `<skill_content>` / `<skill_instructions>` 记 `已载入`，`isError` 或无正文记 `载入失败`；`user/message` 的 `source.kind=skill-invocation` 直接记手动 `已载入`。`turn/start` 清掉上一轮；host state 里存 `view`，按名称合并为一个（优先级 `已载入` > `载入中` > `载入失败`，只传名称/状态/来源，不传正文或 callId）；view 无变化时复用旧引用，避免无谓广播。Client 用 `useProjection('skillRecordLive')` 与 `useSession(running)`；回合结束实时条自动收起（无 live dock 不占位），但已打开的 live 抽屉保留到关闭；实时条自身不轮询、不扫事件，只有用户打开的 live 抽屉每 2 秒 refresh `/session`（turn 的 endKind 非 null 即停）。UI 在 `conversation.input.dock` order 25（「深度求索中」运行状态下方、quota order 30 上方），与回合尾 chip 同用低饱和浅绿（`#f1f6ee` / `#cfdfce` / `#31513e`），标题 `Skill 台账` + `本轮 · 进行中`；已载入只列名字并汇总 `已载入 N 个` 与方式，未完成才逐项标状态；`title` 说明已载入只代表调用返回指令正文。它不证明模型遵循，也不代表跨轮/压缩后仍在上下文。
- 回合尾 chip（v5）：与进行中条同一低饱和浅绿壳，显示 `本轮 · 已结束`、名字、`已载入 N 个`、方式与 ↗；`OUTCOME` 的通过/未识别文案只进抽屉，chip 只对 `failed` / `incomplete` 显示告警。右抽屉按 v5 排版：浅绿概览、本轮 skill 白卡（选择依据与载入信息默认折叠）、后续动作（默认折叠）、结果（检查命令默认折叠）；字号 11.5–23，留白 16–24。抽屉的 `<style>` 自挂 `CSS+CSS4+CSS5`，避免空闲会话没有实时条时无样式（P6 曾把 `v4d-*` 样式误放进仅在 live dock 挂载时注入的 `CSS_LIVE`）。
- 对抗审查修复（P8）：live 抽屉有焦点陷阱（初始焦点在 dialog 本体时 Tab→first、Shift+Tab→last；首尾循环）、Esc 关闭后回到打开它的 chip（若 turn 结束已移除 live 按钮，则回退到最新尾 chip），并用稳定的 `role=status` 文本做首次播报。`ensureSession` 在 loading 时把 force 排队而非丢弃；15 秒缓存里有 `endKind=null` 的未结束快照会强制重取；V4 chip 对本轮无记录时单次 retry（并在 running→false 重取）。live 抽屉打开后按 2 秒刷新 `/session`，结束后停；点 live 抽屉的 skill 名会 `pendingSkill` + `selectPanel` 打开主页面详情。`v5-soft` 改为 `#5b7064`、`v5-faint` 为 `#5f7267`（浅色纸面/白底 ≥4.5:1），`CSS_LIVE` 同样用 `#5b7064`（`#f1f6ee` 4.85:1，hover 4.59:1）；live chip 增 hover/focus-visible，长 skill 名用逐名称 `nowrap`、名字间换行。error 时旧 rec 不盖住“读取失败”；未注册 old `SkillRecordChip` 的 `names` 仅补回。 第三轮复核后：running→false 只对缺本轮记录或仍 `endKind=null` 的 chip retry；焦点回退先要求元素可见，若导航到 skill 详情则短暂重试并聚焦“← 全部 skill”。 第四轮把进行中判断统一为 `endKind===null`（`outcome` 仍是 `not-used` 而 `endKind:null` 的轮也算 running，用于 stale/poll/retry/phase），并给 detail 的 loading/error/missing 分支补 back。
- 验证：同轮 skill 调用之后的 `bash` 工具调用，其首行像测试/构建命令（`npm test`、`npm run build`、`pytest`、`vitest`、`tsc` 等）。成功没有 `[exit code]` 标记，非零退出有；`isError` 也算失败。
- 结果：`verified` 文本「最后检查命令通过」；`failed`「最后检查命令未通过」；`unverified`「未识别到检查命令」（有 skill 但未识别到检查）；`incomplete` 回合没有正常完成；`running` 未写入 turn/end；`not-used` 文本「本轮未记录到 skill 调用」（不代表未沿用之前载入的 skill）。文案只说记录到的范围和证据，不把检查命令通过说成任务正确。
- 管理：读时快照比对 `description / whenToUse / modelInvocable / userInvocable / source / path + SKILL.md 正文 hash/body`；`added / changed / removed`，正文差异行级 −/+。归因只在 [上次观察, 本次观察] 时间窗内、主会话里找到写入**精确 SKILL.md 路径**的 `write`/`edit` 或写入型 bash 时成立；其他文件、旧写入不算。
- 用量：主路径用 `sessionPersistence.list()` + `ctx.sessions.list()`（约 7ms；没有 persistence 时回退 `ctx.sessionQuery.listSessions()`）里 `createdAt` 在近 N 天内的主会话（不含 subagent/side）。更早创建但最近仍在用的会话不在内；界面脚注明示。
- 分类/说明：`lib/annotations.js` 的 `ANNOTATIONS[name]`；没有条目的 skill 归「未归类」、用原 description 兜底（`curated:false`）。
- 维护页：
  - `ageDays` = 本地 `SKILL.md` mtime 距今天数（仅本地文件；provider 的 null）。
  - 「线索」：超过 180 天没改的数量；清理候选 = 近 7 天没用 + 超过 180 天没改 + 本机目录文件。候选不是建议删除。
  - 「体检记录」：`checkups.json` 的 items；每条 = skill / kind / summary / basis / sources / checkedAt / session / actor。没有记录时显示“还没有体检记录”，不是“没问题”。
  - 触发：用户开口；或 DSH 在要动 skill 前、改动之后、使用异常之后自己检查。没有后台定时，也没有“开始体检”按钮。
- 搜索：`name + description` 字面分词匹配（`tokenize`：空白/中英文标点，长度≥2、lowercase）；名称命中加 0.5 分。和之前一样不是语义检索。
- 体检记录写入：`scripts/checkup.mjs`（见 `docs/CHECKUP.md`）。host 的 `/checkups` 只读；`SKILL_RECORD_CHECKUP_PATH` 可以改路径（测试用）。

## 已知未验 / 限制

- 常驻成本按模型目录口径：只算 `modelInvocable` 的 description、每个最多 500 字符裁剪；这是按 DSH 默认上限的估算，用户若改 `catalogDescriptionMaxLength` 应随之调整。
- 主页面不绑定当前会话：「全部 skill」范围是一个活动会话的目录。
- 手动识别是启发式（DSH `skill-invocation` 注入为准 + `/name` gesture）。
- 管理活动只有插件装好后的观察；之前历史不回溯。
- 体检记录的实际产生还没有实跑：当前 devices 的 checkups.json 为空（2026-12-24 真窗口测试后已恢复为空）。只做过一条标了【临时测试】的记录以验证渲染并清除；不能用它当真实体检。
- 「需要升级 / 已经过时」的正式结论只能等 DSH 体检；维护页的线索只是“180 天没改”，旧 ≠ 需要升级。
- 这是一个私人插件，没有公开仓库、MIT 许可证或 PROMPT.md。
