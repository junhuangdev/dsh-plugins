# 提示词：让 DSH 创建你自己的「API 额度」插件

复制分隔线下面的整段，交给你的 DeepSeek Harness。建议在新会话里先让它读当前安装版本的文档和源码，再按它给出的方案实施。

这份模板按 2026-12-24 的 DSH Desktop 与 `dsh-quota-board` 0.6.0 的能力整理。不同版本、系统与账号环境要按实际接口调整。

---

我想给当前 DeepSeek Harness 桌面端加一个本地插件：输入框上方常驻当前模型服务商的一行摘要。额度型服务商按实际窗口显示**已用**百分比（Command Code GOAT / OpenCode Go 为 5 小时、周、月三窗，Open Design 为 5 小时、周两窗加独立 USD 钱包）；余额型（DeepSeek 官方账号）显示充值余额与赠金余额，不画百分比。点一下在原地向上展开 C 版详情：按服务商实际窗口并排，或余额 / 钱包卡并排，下方显示本机 Token 累计；再点、按 Esc 或点外面收起。

先读你当前安装版本的文档和源码，确认 Desktop profile、客户端 slot、Host 服务、凭据、SSE 事件接口和主题 token，再开始改。只加本地插件和必要的 profile 配置，保留我已有的其他插件。改 profile 前先告诉我改哪些文件、怎么回滚。

常驻条与展开详情：
- 收起条只显示当前模型所选的 provider；不要同时列别家，也不要显示来源家数。切换模型时跟着换。
- 窗口型：`5 小时 已用 XX% / 周 已用 XX% / 月 已用 XX%`（Open Design 只有 5 小时 / 周）；圆环和进度条按**已用**填充，≥80% 用警告色，100% 用危险色。余额型：`充值余额 ¥xx.xx　赠金余额 ¥xx.xx`，不把两项相加，不换算成百分比。
- 展开 C 版约 590px：标题下放一排 provider 标签，列出有官方数据的 active 服务商。标签用于**手动查看别家详情**，不改当前对话的模型，也不改收起条里的当前 provider；标签要有按下态，并写清「仅查看，不改当前模型」。重新收起再打开，默认回到当前模型的 provider。
- 窗口型展开：按实际窗口数并排窗卡，已用百分比是主读数；进度条、重置倒计时、金额或剩余百分比放下面。Command Code GOAT 官方返回 `used / cap`，显示 `used / cap` 金额；OpenCode Go 没返回金额时显示「还剩 XX%」；Open Design 两窗旁另显示独立的 USD 钱包余额卡，不把钱包和窗口额度相加。
- 余额型展开：充值余额与赠金余额两张金额卡，不出现假的额度条或「已用」。
- 展开底部固定「本机 Token 用量」：累计总 tokens、调用次数、输入 / 输出 / 缓存读取三列。总量必须包含缓存读取（输入 + 输出 + 缓存读取 = 总量），并明确标「累计 · 含缓存读取」。只统计本机 DSH 会话，脚注写「服务商账单可能包含其他客户端」。Token 是单独的本机统计，不能冒充服务商官方用量。
- 收起条对齐和输入框位置沿用现在插件：靠输入框右缘，保留现有间隙；展开层右缘与收起条对齐，底边在收起条上方留 8px。不改成居中弹窗。
- 沿用 DSH 现有主题与中英文文案，支持浅色 / 深色、键盘开关、aria 名称、`aria-pressed` 标签、点外 / Esc 收起。

数据来源：
- Command Code GOAT：用凭据 `COMMANDCODE_API_KEY`，官方 `api.commandcode.ai/alpha/billing/credits` 返回 5 小时 / 周的 used、cap、resetAt 和 monthlyCredits；subscriptions 提供 planId 和 currentPeriodEnd。月度 allowance 按 planId 映射（当前 `individual-goat` 为 70），purchasedCredits / freeCredits 另按实际响应处理；未知 plan 不硬猜百分比。保留请求超时与错误回退，不把 key 写进文件或日志。
- OpenCode Go：用官方 `opencode.ai/zen/go/v1/usage` 与 `OPENCODE_GO_API_KEY`，percent 语义是已用；不要为了好看改成剩余，除非在文字里明确「还剩」。
- Open Design：用官方只读控制面 `https://amr-api.open-design.ai/api/v1`：`/workspaces/current`（可用 `OPENDESIGN_WORKSPACE_ID` 固定）、`/workspaces/{id}/billing/preflight` 与 `/workspaces/{id}/wallet/balance`；凭据 `OPENDESIGN_CONTROL_KEY`，`Authorization: Bearer …` 加 `x-vela-workspace-id`。推理用的 `OPEN_DESIGN_API_KEY` 不能查额度，不要拿它兜底。窗口按 `durationSeconds` 18000 / 604800 映射 5 小时 / 周，BigInt 计算 used/limit 百分比，不生成月窗；钱包 `balanceUsd` 单独返回。校验 workspace / member 身份，无套餐或某一侧失败时保留另一侧真实数据，不编造 0。
- DeepSeek 官方：Host 的 `deepseekAccount.getBalance()`，充值余额与赠金余额分开展示。
- 本机 Token：从 `~/.dsh/sessions` 的 durable assistant usage 汇总；`totalTokens` 缺失时退回 input+output+cacheRead。有独立只读接口，请求凭据和上游取数不能混进来。只有详情展开才扫描日志，额度热路径不扫。
- 火山 `volcengine` 若不展示，Host 和客户端都过滤，也不为它请求上游。未知或无官方数据的 provider 不编造数值。

刷新机制（沿用原来的节奏）：
- 页面可见时每 30 分钟兜底一次额度刷新。任意对话结束（成功、失败、中断）的 `turn/end` 经 SSE 通知页面；1 秒窗口合并多次结束，只发一次 fresh 刷新，不按 step/tool/token 刷。fresh 带事件时间绕过 Host 的 60 秒缓存；Host 同一 provider 同时只发一个上游请求，同一 provider 的 fresh 至少间隔 1 秒。
- 隐藏时停额度计时器、关闭 SSE、abort 在途额度请求；回可见时上次成功超过 5 分钟才补刷，再恢复计时。开详情、回可见用普通缓存路径，事件用 fresh。
- 本机 Token 只在详情打开时加载；详情开着时额度快照成功更新后，它也在同一次事件 / 兜底节奏里再读。收起不读。失败保留上次快照并标「刷新失败，显示上次结果」。
- 客户端请求 15 秒看门狗；OpenCode、Command Code 与 Open Design 各上游请求 6 秒超时、DeepSeek 余额查询 6 秒；错误要释放，后续刷新继续工作。

请先运行测试与真实预览。完成后逐条报告：收起条只用当前模型 provider；窗口型已用 / 余额型余额的区分；展开 C 版与手动切换标签不改模型；本机 Token 总量含缓存且三列可核对；点开 / Esc / 点外 / 键盘；切模型后收起条变、详情关闭；刷新事件、隐藏停表断流、错误保旧；窄宽度和深色可读；以及实际验证过的数据与没验证的部分。没验证的写没验证。

我的环境：macOS，DeepSeek Harness Desktop。版本和可用接口以你当前读到的为准。
