# API 额度

输入框上方常驻一行当前模型服务商的摘要：例如 `Command Code GOAT ｜ 5 小时 已用 15%  周 已用 6%  月 已用 3%`，或 `DeepSeek 官方 ｜ 充值余额 ¥20.69  赠金余额 ¥0.00`。点一下原地向上展开详情，再点、按 Esc 或点外面收起；不需要离开对话去另一个页面。

当前版本 **0.6.0**。界面采用已确认的 C 版：额度窗口并排（按服务商实际窗口数），或两张余额卡并排，下面一条本机 Token 用量。

## 安装

本插件位于公开合集仓库 `junhuangdev/dsh-plugins` 的 `plugins/dsh-quota-board/` 目录。把下面这段交给你的 DeepSeek Harness：

```text
请安装这个 DeepSeek Harness 插件：https://github.com/junhuangdev/dsh-plugins/tree/main/plugins/dsh-quota-board 。先读 README 并确认当前版本的插件接口，安装到我的当前 profile；完成后告诉我启用了哪些东西、怎么验收、怎么卸载。安装前先说明会改哪些文件。
```

也可以把 README 里的目录地址交给 DSH，让它按当前安装版本的接口为你安装。本项目是社区插件，跟随 DSH 当前接口维护；版本以仓库中的发布记录为准。

如果想从零做一个自己的额度插件，可以把仓库里的 [`PROMPT.md`](./PROMPT.md) 交给 DSH，按当前环境生成自己的版本。

## 看什么

- **常驻只有当前模型服务商**。收起条不会同时列别家，也不显示来源家数；切换模型后整条跟着换。
- **额度型（Command Code GOAT / OpenCode Go / Open Design）**：主读数改成「已用」——`5 小时 已用 17%`、`周 已用 23%`、`月 已用 28%`。前置圆环按已用填充；已用 ≥80% 转琥珀色，到 100% 转红色，正常用主题色。读屏、aria-label 也读「已用」。窗口按服务商实际返回渲染：Command Code GOAT / OpenCode Go 为 5 小时 / 周 / 月三窗，Open Design 只有 5 小时 / 周两窗，不画不存在的月窗。
- **余额型（DeepSeek 官方账号）**：不是限额，不画百分比和进度条。收起条直接列 `充值余额` 与 `赠金余额` 两项金额，前置 `¥` 硬币。
- **展开 C 版**：顶部是当前查看的服务商名，下面一排服务商标签（当前模型的标签排第一并带 `· 当前模型`，其余如 `OpenCode Go`、`DeepSeek 官方`按当前 profile 的 active 顺序），并注明「仅查看，不改当前模型」。
  - 额度型：窗卡按服务商实际窗口并排，分别显示「已用 XX%」、进度条、重置倒计时。Command Code 的窗卡另有官方 `used / cap` 金额，例如 `$2.05 / $14.00`；OpenCode Go 接口没有金额，窗卡下方显示「还剩 XX%」；Open Design 的两张窗卡右侧另有独立的 USD「钱包余额」卡（套餐额度用尽后按量扣费），不把钱包金额和套餐窗口相加。
  - 余额型：`充值余额` 与 `赠金余额` 两张金额卡并排。两项独立显示、不相加，不换算成百分比。
  - 下方固定一块 **本机 Token 用量**：总 tokens、调用次数、输入 / 输出 / 缓存读取。总 tokens 是包含缓存读取的累计量，输入 + 输出 + 缓存读取 = 总量；三列使用与总量相同的 M/K/B 单位，便于直接核对。右上角明确写「累计 · 含缓存读取」。
  - 本机 Token 只累计这台 Mac 的 DSH 会话：不含 OpenCode CLI、网页或其他机器，也不是服务商的官方对账数字；脚注写「只计本机 DSH 会话；服务商账单可能包含其他客户端。」
- **手动切换看详情**：打开后点服务商标签可查看别家的窗口 / 余额与对应本机 Token，不改变当前对话的模型，也不影响收起条（收起条仍只显示当前模型服务商）。收起后重新打开会回到当前模型服务商。
- **位置**：沿用 `conversation.input.dock` 的现有位置与宽度约束；收起条靠右对齐到输入框右缘，和下方输入框之间有 DSH 现有间隙。展开面板右缘与收起条右缘对齐、底边高度在收起条上方留 8px，不改成居中弹窗，不跳页。
- 颜色不是唯一信号；所有百分比和余额都有文字读数。非常窄的容器（≤420px）下收起条只保留已用最高的一个窗口摘要，仍是一行不溢出；完整三个窗口仍留在展开层和 aria-label。再点条、按 Esc 或点面板外收起，Enter / Space 可开关按钮；标签可键盘操作并有 `aria-pressed`。
- 旧的左侧「API 额度」入口和独立看板已移除。

## 数据来源

| 来源 | 展示形态 | 来源 |
| --- | --- | --- |
| Command Code GOAT | 5 小时 / 周 / 月已用百分比、`used / cap`、重置倒计时 | 官方 `GET https://api.commandcode.ai/alpha/billing/credits` 与 `/alpha/billing/subscriptions`；Provider key `COMMANDCODE_API_KEY` |
| OpenCode Go | 5 小时 / 周 / 月已用百分比、还剩百分比、重置倒计时 | 官方 `GET https://opencode.ai/zen/go/v1/usage`；`OPENCODE_GO_API_KEY` |
| Open Design | 5 小时 / 周已用百分比、重置倒计时、独立 USD 钱包余额 | 官方 `GET https://amr-api.open-design.ai/api/v1/workspaces/{id}/billing/preflight` 与 `/wallet/balance`；只读控制密钥 `OPENDESIGN_CONTROL_KEY`，可用 `OPENDESIGN_WORKSPACE_ID` 固定工作区（留空则读 `/workspaces/current`） |
| DeepSeek 官方（账号登录） | 充值余额 + 赠金余额 | Host 的 `deepseekAccount.getBalance()` |
| 本机 Token | 只读的累计总量、调用数、输入 / 输出 / 缓存读取 | `~/.dsh/sessions` 的 DSH assistant usage，不冒充服务商额度 |
| 火山引擎 Ark | 不展示 | Host 与显示层都过滤 `volcengine`，也不为它请求上游 |
| 其他 / 未提供官方数据的 provider | 不展示 | 不编造额度或余额 |

- Host 的 `/quota-board/data.json` 返回 active、非 internal、非隐藏的 provider 的官方窗口或官方余额；**界面只显示当前模型服务商，但详情标签可以在有真实官方数据（或真实错误）的 active provider 之间切换**。`commandcode-goat` 用 `COMMANDCODE_API_KEY`，`opencode-go` 用 `OPENCODE_GO_API_KEY`；没有 key、HTTP 错或结构变化时显示错误，不写假的 0%。
- Command Code：5 小时和周的 `used` / `cap` / `resetAt` 直接取 `credits.windowLimits`。月度没有直接返回 cap：根据 `subscriptions.data.planId` 映射月 allowance（当前 `individual-goat` 为 70），用 `monthlyCredits + purchasedCredits + freeCredits` 求剩余、`allowance + extras` 求上限；重置时间取订阅 `currentPeriodEnd`。遇到未知 planId 时不显示月度百分比，不硬猜上限。存在 `org.id` 时账单请求带 `orgId`。
- Open Design：`/billing/preflight` 的 `codingPlan.windows[]` 按 `durationSeconds` 识别窗口（18000 → `fiveHour`，604800 → `weekly`），用 `usedCredits / limitCredits` 以 BigInt 求已用百分比、重置时间取同一行的 `resetsAt`；不生成 monthly 假窗。`/wallet/balance` 的 `balanceUsd` 作为独立 USD 钱包卡返回；钱包端点失败而 preflight 有 `balanceUsd` 时用官方 fallback。两侧各自保留成功值/真实错误：无套餐但有钱包只显示钱包，一侧失败另一侧仍显示。**推理用的 `OPEN_DESIGN_API_KEY`（`sk-amr-…`）不能查额度**，必须配置控制密钥 `OPENDESIGN_CONTROL_KEY`；缺凭据、401/403、HTTP 错、结构非法、工作区/成员身份不匹配都显示真实错误，不伪造 0%。
- Open Design 的控制密钥沿用官方 `vela` CLI 的设备授权链路取得：用户在浏览器批准一次，只把 `control key` 存到 DSH 凭据库，不保存 `runtimeKey`、不把密钥写进仓库或日志。未配置时收起条只显示当前模型供应商的「额度暂不可用」与原因；配置后按原有 60 秒缓存 / 单飞 / `fresh=1` 刷新。
- Host 的 `/quota-board/tokens.json` 是独立的只读本机统计接口，不读凭据、不请求上游。每条 assistant usage 的 `totalTokens`（缺失时退回 input+output+cacheRead）计入总量；`cacheRead` 另列、也在总量里。DSH 会话日志若没有 usage 的供应商不出现在这里。它只装备用展示，不进入 `/quota-board/data.json`。
- `/quota-board/data.json` 不扫会话日志；只有展开详情才请求 `/quota-board/tokens.json`。

## 刷新与降级

- **额度刷新节奏没有变**：客户端共享一个额度 feed，页面可见时每 **30 分钟**兜底；任意对话的 durable `turn/end`（成功 / 失败 / 中断）经 `/quota-board/events` SSE 驱动刷新；1 秒窗口合并短时爆发，同一窗口多个结束事件只刷一次，不按 step/tool/token 刷。事件触发的 `/quota-board/data.json?fresh=1&since=<事件时间>` 绕过 Host 60 秒缓存；普通定时 / 回可见 / 打开详情仍可用缓存。Host 同一 provider 同一时刻只做一次上游 load，同一 provider 的强制刷新至少间隔 1 秒；不同来源可并行。SSE 断开后 30 秒延迟重连，重连成功补一次 fresh；客户端单次请求 15 秒看门狗；各上游请求 6 秒超时。
- 页面隐藏时清额度定时器、关闭 SSE、abort 在途额度请求，零额度请求；重新可见时上次成功不足 5 分钟不请求，满 5 分钟只补刷一次并恢复计时；点开详情同理。
- **本机 Token 跟随同一组刷新事件，但只在详情打开时读**：展开时加载一次 `/quota-board/tokens.json`；详情开着时，每次额度快照成功更新（含 `turn/end` fresh 与 30 分钟兜底）再读一次；收起后不扫日志。切换详情标签不再请求，因为这份本机汇总已按 provider 分好，界面按标签过滤。
- 当前模型的 provider 变了，收起条立即换成新 provider；详情自动收起，重新打开默认是当前模型的服务商。
- 额度取数失败保留上次成功结果并标「上次结果」/「刷新失败，显示 HH:mm 的结果」；首次失败显示「额度暂不可用」与原因。本机 Token 读取失败时保留上次结果并在脚注下加一行「本机 Token 刷新失败，显示上次结果」；没有缓存则显示「本机 Token 统计暂不可用」。
- 界面全用 DSH 主题 token 与现有 locale；正常 / 警告 / 危险由 token 与主题色混合，支持浅色与深色。展开窗卡在容器 ≤620px 改为单列，变得更窄时仍可读；布局不靠窗口宽度猜。`prefers-reduced-motion` 下不播动画。
- 展开面板宽 590px（容器不足时取可用宽），头部、三窗 / 两张余额卡、Token 卡、页脚依次排列；圆环以已用填充；`windowStale` / `balanceStale` 由客户端把上次成功窗口 / 余额和最新错误对齐，不是 Host 的数据。

## 文件与测试

- Host：`index.js`（`/quota-board/data.json` 额度与余额、`/quota-board/tokens.json` 本机 Token、`/quota-board/events` SSE）
- Client：`client.js`（`conversation.input.dock`，id `quota-watch`，order 30）
- 测试：`npm test`，覆盖已用口径与阈值、Command Code 真实响应结构 / plan allowance / extras、Open Design preflight / wallet 解析（BigInt 百分比、按 duration 识别窗口、身份校验、无套餐 / 部分失败 / 缺控制密钥）、本机 Token 汇总与独立 feed、余额、错误保旧、原复合刷新与 Host 单飞。
- 版本：`0.6.0`

## 许可证

MIT，见 `LICENSE`。
