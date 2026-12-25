# DSH 体检记录 · 写法与口径

`Skill 台账` 的「维护 → 体检记录」只读展示 `~/.dsh/storages/skill-record/checkups.json`。**记录由 DSH 写**；台账不自己下结论。

## 谁触发、什么时候

- 用户开口：「给 skill 做一次体检」/「看看哪些 skill 该升级 / 该清理 / 过时了」。
- DSH 自己要动 skill 之前（升级 / 清理 / 改写 / 删除）、动完之后、或某次使用异常之后。
- 没有后台定时器；台账里也没有「开始体检」按钮。若用户明确要求定期（如每月一次），那是一条由用户确认、DSH 执行的定时任务。

## 写什么

一条记录至少要有：**哪个 skill · 问题（upgrade / cleanup / outdated / ok）· 结论 · 依据 · 检查时间 · 会话**。没有依据的结论不要写。

- `upgrade` 需要升级；`cleanup` 可以清理；`outdated` 可能过时；`ok` 查过仍适用。
- `basis` 写对照了什么（文档/版本/具体不一致处/证据）。
- `sources` 可选：标签 + 可点的 https 链接。
- 旧结论被新结论取代时新增一条（不要删旧）；界面按时间倒序显示。这里的“已检查”不是“永远正确”。

## 用脚本追加（推荐）

```bash
cd <你的 dsh-plugins 克隆>/plugins/dsh-skill-ledger

node scripts/checkup.mjs add \
  --skill nextjs --kind upgrade \
  --summary '一句话结论' \
  --basis '对照了什么、发现什么' \
  --basis '第二条依据' \
  --source 'Next.js 文档|https://nextjs.org/docs' \
  --session-id "$DSH_SESSION_ID" --session-title '会话标题'

node scripts/checkup.mjs list
```

`kind` 只能是 `upgrade | cleanup | outdated | ok`。脚本会校验并时间倒序存入 `checkups.json`；界面刷新后显示。

## 文件格式

```json
{
  "version": 1,
  "items": [{
    "id": "chk-1798107000000-nextjs",
    "skill": "nextjs",
    "kind": "upgrade",
    "summary": "一句话结论",
    "basis": ["对照了什么、发现什么"],
    "sources": [{ "label": "Next.js 文档", "url": "https://nextjs.org/docs" }],
    "checkedAt": 1798107000000,
    "sessionId": "session-…",
    "sessionTitle": "会话标题",
    "actor": "DSH"
  }]
}
```
