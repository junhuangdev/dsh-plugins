/**
 * Curated reading aids for the skill map: purpose-scenario groups and one-line
 * Chinese notes for the user-level skills present when this bundle was built.
 *
 * This is presentation data only. Skill bodies, invocation policy and usage are
 * always read live from disk. A skill whose name is absent here is still listed:
 * it lands in the default group and its original description is used as-is.
 */

export const DEFAULT_GROUP = 'other'

export const GROUPS = [
  { id: 'writing', label: '写作与表达' },
  { id: 'think', label: '研究、思考与设计' },
  { id: 'review', label: '审查、诊断与复盘' },
  { id: 'dev', label: '开发流程' },
  { id: 'frontend', label: 'Next.js 与前端' },
  { id: 'vercel', label: 'Vercel 平台' },
  { id: 'local', label: '本机与配置' },
  { id: 'other', label: '未归类' },
]

/**
 * summary: 这一行写清「干什么用、什么时候该用、什么时候别用」。
 * 怎么调用（/名字 或模型自动）由最新 frontmatter 推出，不在文案里重复。
 * group: GROUPS 里的 id。
 */
export const ANNOTATIONS = {
  // ---------------------------------------------------------------- writing
  'writer-styles': {
    group: 'writing',
    summary: '给 Jun 写或改文章、口播、帖文等对外内容时套用默认的刘慈欣文风，或按点名作家风格改写；普通聊天、代码和内部技术文档别用。',
  },
  'humanizer': {
    group: 'writing',
    summary: '把读起来像 AI 写的稿子分层诊断后改得更有“人味”；要去 AI 味或润色对外文字时用，检测器规避和普通聊天别用。',
  },
  'answer-first': {
    group: 'writing',
    summary: '把已有内容改成先说结论、方便扫读的重点版；用户说“说重点 / 整理成重点版”时用，别当默认回复风格或普通扩写。',
  },
  'wait-what': {
    group: 'writing',
    summary: '最近一条消息没听懂时，请对方停下换个说法重讲；只在明确表达没听懂时用，不是常规追问器。',
  },
  'writing-for-agents': {
    group: 'writing',
    summary: '写或改给 agent 看的文档（SKILL.md、AGENTS.md、CLAUDE.md）；新建或修改 skill、agent 规则时用，面向人的文章别用。',
  },
  'pr': {
    group: 'writing',
    summary: '按固定模板写 PR 正文；要写或改 Pull Request 描述时用，普通的 issue 描述或提交信息别套。',
  },

  // ------------------------------------------------------------------ think
  'spec-driven': {
    group: 'think',
    summary: '复杂任务先定版本化 SPEC（决策 / 计划 / 验收），执行按编号并留证据；预计 3 步以上、跨会话、有硬验收或不可逆时用，小任务别套。',
  },
  'prototype': {
    group: 'think',
    summary: '先做一次性可点原型来验证设计问题或状态模型；界面或交互方案拿不准时用，正式实现和写 spec 时别用。',
  },
  'research': {
    group: 'think',
    summary: '按高可信一手来源调查问题，并把结论写成仓库里的 Markdown 报告；要系统查证或做资料研究时用，随手能答的事实问题别用。',
  },
  'grilling': {
    group: 'think',
    summary: '对计划、决策或想法做不留情面的连环追问来压力测试；用户想被“拷问”时用，普通执行任务别用。',
  },
  'grill-me': {
    group: 'think',
    summary: '用一轮不留情的访谈把计划或设计问清楚（精简版）；想被追问打磨时用，要边问边沉淀 ADR 和术语表就改用 grill-with-docs。',
  },
  'grill-with-docs': {
    group: 'think',
    summary: '一边连环追问打磨计划，一边产出 ADR 和术语表；想同时被追问并把设计写下来时用，只提问就用 grill-me。',
  },
  'domain-modeling': {
    group: 'think',
    summary: '打磨项目的领域模型、术语表（GLOSSARY.md）和 ADR；讨论代码术语或记架构决策时用，与领域模型无关的代码改动别用。',
  },
  'codebase-design': {
    group: 'think',
    summary: '用“深模块”这套词汇来设计或改进模块接口；要做架构设计、找模块边界时用，还没到设计层面时别用。',
  },
  'improve-codebase-architecture': {
    group: 'think',
    summary: '扫描代码库里的“加深模块”机会，生成可视化 HTML 报告，再挑一个深入追问；要做整体架构改进时用，改单个 bug 别用。',
  },
  'formal-check': {
    group: 'think',
    summary: '只在用户明确要求“形式化检查 / 验证”时，对业务不变量和操作序列做有限模型核查并报告边界；普通测试和概念问题别用。',
  },
  'wayfinder': {
    group: 'think',
    summary: '把一次会话装不下的大工作规划成 issue tracker 上的决策票地图，逐张解到路清；超大工作规划时用，小项目别用。',
  },
  'teach': {
    group: 'think',
    summary: '在项目里教用户一个新技能或概念；用户明确想学某样东西时用，只是想查资料或派活时别用。',
  },
  'daily-workbench': {
    group: 'think',
    summary: '把当前对话变成跨项目、贯全天的“工作台”（澄清、分派、跟踪、整合）；只有用户明确要进入或切到工作台模式时才用，任务多本身不算理由。',
  },
  'to-questionnaire': {
    group: 'think',
    summary: '把你自己答不了的决策变成一份给他人填的问卷；需要向别人收集信息时用，能自己查证的别麻烦别人。',
  },

  // ----------------------------------------------------------------- review
  'code-review': {
    group: 'review',
    summary: '从固定起点开始，按 Standards（规范）和 Spec（需求）两轴并行审查改动并给报告；要 review 分支、PR 或进行中改动时用，不能把测试当代码审查。',
  },
  'diagnosing-bugs': {
    group: 'review',
    summary: '针对难查的 bug 或性能回归跑系统化诊断循环；遇到“坏了 / 卡 / 慢”且原因不明时用，一眼能修的小毛病别用。',
  },
  'retro': {
    group: 'review',
    summary: '对一次编程会话做复盘，提炼过程与经验；用户想做回顾时用，日常收尾和写进度别用。',
  },
  'handoff': {
    group: 'review',
    summary: '把当前对话压缩成一份交接文档，给另一个 agent 接手；要换会话或换个 agent 继续时用，普通总结别用。',
  },
  'triage': {
    group: 'review',
    summary: '按状态机把 issue 和外部 PR 分诊：分类、核实、必要时追问，并写出 agent-ready 的简报；项目启用这套流程时用，普通 PR 审查别用。',
  },

  // -------------------------------------------------------------------- dev
  'tdd': {
    group: 'dev',
    summary: '按红-绿-重构做测试驱动开发；用户要求先写测试，或做功能、修 bug 时要测试护航时用，不需要测试的小脚本别硬套。',
  },
  'implement': {
    group: 'dev',
    summary: '按一份 spec 或一组票据实现一块工作；用户说“按这个 spec / 票据实现”时用，需求没厘清时别开写。',
  },
  'implement-spec': {
    group: 'dev',
    summary: '把 /to-spec 和 /to-tickets 的产出真正写成代码；已有 spec 或票据要落地时用，还没读 spec 时别用。',
  },
  'to-spec': {
    group: 'dev',
    summary: '把当前对话直接整理成 spec 并发布到项目的 issue tracker（不再采访）；已经讨论透、只差成文时用，还没想清楚时先追问。',
  },
  'to-tickets': {
    group: 'dev',
    summary: '把计划、spec 或当前对话拆成一组带阻塞关系的 tracer-bullet 票据并发布到 tracker；要分派可独立推进的任务时用，一个改动别强拆。',
  },
  'setup-matt-pocock-skills': {
    group: 'dev',
    summary: '一次性配好仓库的 issue tracker、triage 标签词表和领域文档结构；第一次启用 Matt 这套工程技能时用，已配过别重复跑。',
  },
  'wizard': {
    group: 'dev',
    summary: '生成一个交互式 bash 向导，引导人做只有人能做的步骤；要带人配置云资源、凭据或做手工迁移时用，agent 自己能做的别做成向导。',
  },
  'ask-matt': {
    group: 'dev',
    summary: '不知道该用这套技能里的哪个流程或技能时，当路由器帮你挑一个；选技能时用，已经知道用哪个就别多此一问。',
  },

  // --------------------------------------------------------------- frontend
  'nextjs': {
    group: 'frontend',
    summary: 'Next.js App Router 的开发、调试与架构指导；在写或改 Next.js 应用时用，非 Next.js 项目别用。',
  },
  'next-cache-components': {
    group: 'frontend',
    summary: 'Next.js 16 Cache Components（use cache、cacheLife、PPR 等）的用法与迁移；做缓存或局部预渲染时用，老项目或 Pages Router 别用。',
  },
  'next-forge': {
    group: 'frontend',
    summary: 'next-forge（Vercel 的 Turborepo 单仓 SaaS 脚手架）的使用与二次开发；next-forge 项目或 npx next-forge init 时用，普通 Next 项目别用。',
  },
  'next-upgrade': {
    group: 'frontend',
    summary: '按官方迁移指南和 codemod 升级 Next.js 版本；要升 Next 时用，新建项目别用。',
  },
  'turbopack': {
    group: 'frontend',
    summary: 'Turbopack 打包器的配置、HMR、构建问题及与 Webpack 的差异；动 Next.js 的打包或构建时用，跟打包器无关的 Next 问题别用。',
  },
  'shadcn': {
    group: 'frontend',
    summary: 'shadcn/ui 的 CLI、组件安装与组合、主题和 Tailwind 集成；用 shadcn 搭 UI 或排查组件时用，别家设计系统别用。',
  },
  'ai-sdk': {
    group: 'frontend',
    summary: 'Vercel AI SDK：聊天、结构化输出、工具调用、agent、流式、嵌入与重排等；做 AI 功能并用 AI SDK 时用，非 AI 应用别用。',
  },
  'chat-sdk': {
    group: 'frontend',
    summary: '用 Vercel Chat SDK 在一个代码库里搭 Slack、Telegram、Discord 等多平台聊天机器人；做机器人时用，普通 Web 聊天界面别用。',
  },
  'auth': {
    group: 'frontend',
    summary: '在 Next.js 里接 Clerk / Descope / Auth0 等认证（middleware、登录注册、Marketplace 开通）；要做登录鉴权时用，已有认证或普通页面别用。',
  },
  'context7-cli': {
    group: 'frontend',
    summary: '用 ctx7 CLI 查文档、管理 AI coding skills、配置 Context7 MCP；用户提到 ctx7/context7 或要装、搜技能时用，普通查文档用 context7-docs。',
  },
  'context7-docs': {
    group: 'frontend',
    summary: '查任何库或框架的最新官方文档与代码示例；涉及当前版本的 API 语法、配置、迁移或“怎么做”问题时用，纯常识问题别用。',
  },

  // ----------------------------------------------------------------- vercel
  'ai-gateway': {
    group: 'vercel',
    summary: 'Vercel AI Gateway 的模型路由、故障转移、成本追踪和多供应商统一 API；在 Vercel 上配 AI 模型接入时用，自建网关或非 Vercel 方案别用。',
  },
  'bootstrap': {
    group: 'vercel',
    summary: '给依赖 Vercel 资源（数据库、认证、托管集成）的仓库搭项目：link、env pull 和安全的首次运行顺序；新项目初始化或修复链接时用，已有项目改业务别用。',
  },
  'deployments-cicd': {
    group: 'vercel',
    summary: 'Vercel 的部署、提升、回滚、--prebuilt 和 CI/CD 配置；要发布或调部署流水线时用，纯本地开发调试别用。',
  },
  'env-vars': {
    group: 'vercel',
    summary: 'Vercel 环境变量与 .env、vercel env 命令、OIDC token 等配置；在 Vercel 上配环境变量或密钥时用，与 Vercel 环境无关的本地配置别用。',
  },
  'marketplace': {
    group: 'vercel',
    summary: '在 Vercel Marketplace 发现、安装、管理集成（vercel integration CLI，自动配环境变量和统一计费）；消费第三方 Vercel 集成时用，手写 SDK 接服务别用。',
  },
  'microfrontends': {
    group: 'vercel',
    summary: 'Vercel 微前端：多应用多 zone、跨应用路由、共享布局、独立部署与迁移；要拆微前端时用，单体小应用别用。',
  },
  'routing-middleware': {
    group: 'vercel',
    summary: 'Vercel Routing Middleware 与平台层请求拦截、改写、重定向和个性化；需要在平台边缘拦请求时用，普通应用内路由别用。',
  },
  'runtime-cache': {
    group: 'vercel',
    summary: 'Vercel Runtime Cache 的临时区域缓存与基于 tag 的失效；要跨 Function、Middleware、Build 共享缓存时用，浏览器或数据库缓存别用。',
  },
  'vercel-agent': {
    group: 'vercel',
    summary: '配置和使用 Vercel Agent（AI 代码审查、故障调查、自动装 SDK）；在 Vercel 上启用这些能力时用，普通 review 用 code-review。',
  },
  'vercel-cli': {
    group: 'vercel',
    summary: '用 Vercel CLI 部署、管理环境变量、link 项目、看日志、指标和域名；要操作 Vercel 平台时用，网页后台就能完成的小事别硬敲命令。',
  },
  'vercel-connect': {
    group: 'vercel',
    summary: 'Vercel Connect：用 OIDC 安全换第三方 scoped token（Slack、GitHub、Snowflake 等）、给 agent 接外部 API；需要这类代理授权时用，普通 OAuth 登录别用。',
  },
  'vercel-firewall': {
    group: 'vercel',
    summary: 'Vercel Firewall：WAF、DDoS 防护、Attack Mode、bot 管理和 vercel firewall CLI；配平台安全规则时用，应用内鉴权别用。',
  },
  'vercel-functions': {
    group: 'vercel',
    summary: 'Vercel Functions：运行时、流式、Cron、函数配置与本地调试；写或调 Vercel 函数时用，前端页面问题别用。',
  },
  'vercel-sandbox': {
    group: 'vercel',
    summary: 'Vercel Sandbox：在 Firecracker 微虚拟机里安全运行不可信代码（AI agent、代码生成、实验）；需要隔离执行时用，本机可信代码别用。',
  },
  'vercel-storage': {
    group: 'vercel',
    summary: 'Vercel 上选和用存储：Blob、Edge Config、Marketplace 的 Neon Postgres 与 Upstash Redis；要选型或接入存储时用，已有数据库方案别用。',
  },
  'knowledge-update': {
    group: 'vercel',
    summary: '补正对 Vercel 平台的过时认知并介绍新产品（会话开始自动注入）；谈 Vercel 新特性时作参考，非 Vercel 工作别当依据。',
  },

  // ------------------------------------------------------------------ local
  'profile-sync': {
    group: 'local',
    summary: '恢复、检查或推送这台 Mac 的 DSH 配置仓；用户说同步配置、同步插件、换设备或给仓库地址时用，只改一个插件配置别用。',
  },
  'jun-cloned-voice': {
    group: 'local',
    summary: '用 Jun 本机的克隆音（Qwen3-TTS）合成语音，做配音、口播、旁白和 TTS；任何语音合成默认用，只有用户当轮明确要其他音色才换。',
  },
}
