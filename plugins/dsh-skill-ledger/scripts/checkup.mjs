#!/usr/bin/env node
// Write a DSH skill checkup record into ~/.dsh/storages/skill-record/checkups.json.
// DSH is the author; the Skill 台账 plugin only reads this file.
import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const KINDS = ['upgrade', 'cleanup', 'outdated', 'ok']
const outPath = process.env.SKILL_RECORD_CHECKUP_PATH || join(homedir(), '.dsh', 'storages', 'skill-record', 'checkups.json')

function usage() {
  return [
    '用法：',
    '  node scripts/checkup.mjs list',
    '  node scripts/checkup.mjs add --skill <name> --kind upgrade|cleanup|outdated|ok --summary <一句话结论>',
    '      [--basis <依据>]... [--source "标签|https://…"]... [--session-id <id>] [--session-title <标题>] [--checked-at <毫秒>]',
    '',
    '一条体检记录必须写清：哪个 skill、问题、结论、依据、检查时间。没有依据的结论不要写。',
  ].join('\n')
}

function parse(argv) {
  const r = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--') continue
    if (!a.startsWith('--')) { r._.push(a); continue }
    const key = a.slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) { r[key] = true; continue }
    if (key === 'basis' || key === 'source') { (r[key] ||= []).push(next) } else r[key] = next
    i++
  }
  return r
}

async function readStore() {
  try {
    const d = JSON.parse(await readFile(outPath, 'utf8'))
    return { version: 1, items: Array.isArray(d) ? d : (Array.isArray(d.items) ? d.items : []) }
  } catch (e) {
    if (e.code === 'ENOENT') return { version: 1, items: [] }
    throw new Error('读不到或读不懂 ' + outPath + '：' + e.message)
  }
}

const a = parse(process.argv.slice(2))
const cmd = a._[0]
if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') { console.log(usage()); process.exit(0) }

if (cmd === 'list') {
  const d = await readStore()
  console.log(JSON.stringify(d.items, null, 2))
  process.exit(0)
}

if (cmd !== 'add') { console.error(usage()); process.exit(2) }
const skill = String(a.skill || '').trim()
const kind = String(a.kind || '').trim()
const summary = String(a.summary || '').trim()
if (!skill || !KINDS.includes(kind) || !summary) { console.error('缺少 --skill / --kind（' + KINDS.join('|') + '）/ --summary'); console.error(usage()); process.exit(2) }
const basis = (a.basis || []).map(String).filter(Boolean)
const sources = (a.source || []).map((x) => { const i = String(x).indexOf('|'); return i < 0 ? { label: String(x), url: String(x) } : { label: String(x).slice(0, i), url: String(x).slice(i + 1) } }).filter((s) => /^https?:\/\//.test(s.url))
const checkedAt = a['checked-at'] ? Number(a['checked-at']) : Date.now()
if (!Number.isFinite(checkedAt)) { console.error('--checked-at 必须是毫秒时间戳'); process.exit(2) }
const item = { id: 'chk-' + checkedAt + '-' + skill, skill, kind, summary, basis, sources, checkedAt, sessionId: a['session-id'] || '', sessionTitle: a['session-title'] || '', actor: 'DSH' }
const d = await readStore()
d.items = d.items.filter((x) => x && x.id !== item.id).concat(item).sort((x, y) => (y.checkedAt || 0) - (x.checkedAt || 0))
await mkdir(dirname(outPath), { recursive: true })
const tmp = outPath + '.tmp-' + process.pid
await writeFile(tmp, JSON.stringify({ version: 1, items: d.items }, null, 2) + '\n')
await rename(tmp, outPath)
console.log(JSON.stringify(item, null, 2))
