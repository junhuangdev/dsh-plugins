/**
 * Pure helpers for Skill 记录: fold DSH session events into a small record,
 * describe the skill catalog, and observe changes to skill files.
 *
 * Nothing here talks to the network, writes a skill or calls a model. The Host
 * plugin (index.js) owns I/O; this module is deterministic so it can be tested
 * with node --test.
 */
import { readFileSync, writeFileSync, mkdirSync, renameSync, statSync, readdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, basename } from 'node:path'
import { createHash } from 'node:crypto'

export const STORE_PATH = join(homedir(), '.dsh', 'storages', 'skill-record', 'observations.json')
export const STORE_VERSION = 1

export function displayPath(path) {
  const home = homedir()
  if (!path) return ''
  if (path === home) return '~'
  if (path.startsWith(home + '/')) return '~' + path.slice(home.length)
  return path
}

export function textOfContent(content) {
  if (!Array.isArray(content)) return ''
  return content
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

const SLASH = /(?:^|\s)\/([a-z0-9]+(?:-[a-z0-9]+)*)(?=\s|$|[,，。.;；:)）])/g

/** Names a user typed as `/name` in a plain message. Mirrors DSH's whitespace gesture grammar. */
export function slashGestures(text) {
  const names = []
  if (typeof text !== 'string') return names
  let match
  SLASH.lastIndex = 0
  while ((match = SLASH.exec(text)) !== null) names.push(match[1])
  return names
}

/** Slice around a slash gesture so the UI can quote the user's own words. */
export function gestureQuote(text, name) {
  if (typeof text !== 'string') return ''
  const idx = text.search(new RegExp('(?:^|\\s)/' + escapeRegExp(name) + '(?=\\s|$|[，。,;；])'))
  if (idx < 0) return ''
  const from = Math.max(0, idx - 30)
  const to = Math.min(text.length, idx + name.length + 50)
  return (from > 0 ? '…' : '') + text.slice(from, to).replace(/\s+/g, ' ').trim() + (to < text.length ? '…' : '')
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function firstLine(command) {
  if (typeof command !== 'string') return ''
  const line = command.split('\n').find((l) => l.trim() !== '') || ''
  return line.trim().slice(0, 140)
}

const CHECK = /(^|[;&|]\s*)((npm|pnpm|yarn|bun)\s+(run\s+)?(test|build|lint|check|typecheck)|vitest|jest|pytest|node\s+--test|tsc\b|tsc\s+-|cargo\s+test|go\s+test|make\s+\w*check|npm\s+test)/i

/** Does this bash command look like a check the user can use as evidence? */
export function isVerificationCommand(command) {
  if (typeof command !== 'string') return false
  return CHECK.test(firstLine(command))
}

/** Parse bash's trailing `[exit code: N]` marker. Success has no marker. */
export function exitOfText(text) {
  if (typeof text !== 'string') return null
  const match = /\[exit code:\s*(-?\d+)\]\s*$/.exec(text.trimEnd())
  return match ? Number(match[1]) : null
}

export function tailText(text, max = 220) {
  if (typeof text !== 'string') return ''
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? '…' + flat.slice(-max) : flat
}

/** Pull the `<skill_content>` metadata out of a skill tool result. */
export function parseSkillResult(text) {
  if (typeof text !== 'string') return null
  const name = /<skill_content\s+name="([^"]+)"/.exec(text)
  const base = /Base directory for this skill:\s*([^\n<]+)/.exec(text)
  if (!name && !/<skill_instructions>/.test(text)) return null
  const instructions = /<skill_instructions>([\s\S]*?)<\/skill_instructions>/.exec(text)
  const body = instructions ? instructions[1] : text
  return {
    name: name ? name[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"') : '',
    baseDir: base ? base[1].trim() : null,
    chars: body.length,
    lines: body.split('\n').length,
  }
}

function parseArgs(raw) {
  if (typeof raw !== 'string') return raw && typeof raw === 'object' ? raw : {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function pushTurn(turns, byId, turn) {
  const existing = byId.get(turn)
  if (existing) return existing
  const state = {
    turn,
    startAt: null,
    endAt: null,
    endKind: null,
    userMessages: [],
    skills: [],
    actions: [],
    checks: [],
    anyError: false,
    firstSkillSeq: null,
  }
  byId.set(turn, state)
  turns.push(state)
  return state
}

/**
 * Fold one session's raw events into turns. `catalog` is an object keyed by
 * skill name (already normalized by buildCatalog), used only for the current
 * description quote.
 */
export function summarizeSession({ id, title, header, events, catalog, now = Date.now() }) {
  const turns = []
  const byId = new Map()
  let current = null
  const calls = new Map()

  for (const event of events || []) {
    const data = event.data || {}
    if (event.type === 'turn/start') {
      current = pushTurn(turns, byId, data.turn)
      current.startAt = event.time
      continue
    }
    if (event.type === 'turn/end') {
      const target = byId.get(data.turn) || current
      if (target) {
        target.endAt = event.time
        target.endKind = data.reason && data.reason.kind ? data.reason.kind : 'unknown'
      }
      continue
    }
    if (!current) {
      if (!('turn' in data)) continue
      current = pushTurn(turns, byId, data.turn)
    }
    if (event.type === 'user/message') {
      const text = textOfContent(data.content)
      const sourceKind = data.source && data.source.kind
      const sourceName = data.source && data.source.name
      if (sourceKind === 'skill-invocation' && typeof sourceName === 'string' && sourceName !== '') {
        // DSH injects the full <skill_content> body as a user message for a
        // user-typed /name; the model is not expected to call the skill tool.
        if (current.firstSkillSeq === null) current.firstSkillSeq = event.seq
        current.skills.push({
          name: sourceName, callId: 'injection-' + event.seq, at: event.time, seq: event.seq,
          via: 'manual', quote: '', description: '', loaded: parseSkillResult(text),
          resultSeen: true, resultError: false, fromInjection: true,
        })
      }
      current.userMessages.push({ text, sourceKind, sourceName, at: event.time })
      continue
    }
    if (event.type === 'tool/call') {
      const args = parseArgs(data.arguments)
      calls.set(data.callId, { name: data.name, args, at: event.time, seq: event.seq })
      if (data.name === 'skill') {
        const name = typeof args.name === 'string' ? args.name : ''
        if (name) {
          if (current.firstSkillSeq === null) current.firstSkillSeq = event.seq
          current.skills.push({
            name, callId: data.callId, at: event.time, seq: event.seq,
            via: 'auto', quote: '', description: '', loaded: null, resultSeen: false, resultError: false,
          })
        }
        continue
      }
      const action = describeAction(data.name, args)
      if (action) {
        action.at = event.time
        action.seq = event.seq
        action.callId = data.callId
        current.actions.push(action)
      }
      continue
    }
    if (event.type === 'tool/result') {
      const msg = data.message || {}
      const text = textOfContent(msg.content)
      const callId = msg.toolCallId
      const call = calls.get(callId)
      if (!call) continue
      const skill = current.skills.find((s) => s.callId === callId)
      if (skill) {
        skill.resultSeen = true
        skill.resultError = Boolean(msg.isError)
        const parsed = parseSkillResult(text)
        if (parsed) skill.loaded = parsed
      } else if (call.name === 'bash') {
        const command = typeof call.args.command === 'string' ? call.args.command : ''
        const exit = exitOfText(text)
        const ok = !msg.isError && (exit === null || exit === 0)
        const action = current.actions.find((a) => a.callId === callId)
        if (action) { action.ok = ok; action.exit = exit }
        if (isVerificationCommand(command)) {
          current.checks.push({
            command: firstLine(command), ok, exit, at: event.time, seq: event.seq,
            tail: tailText(text),
          })
        }
      }
      if (msg.isError) current.anyError = true
    }
  }

  for (const turn of turns) {
    // Invocation mode. A `skill-invocation` user message is the durable mark of
    // a manual /name; the original user message with the gesture supplies the
    // quote. The injected body itself is NEVER quoted as the user's words.
    for (const skill of turn.skills) {
      if (skill.fromInjection) { skill.via = 'manual'; delete skill.fromInjection }
      const hit = turn.userMessages.find((m) => m.sourceKind === 'user' && slashGestures(m.text).includes(skill.name))
      if (hit) { skill.via = 'manual'; skill.quote = gestureQuote(hit.text, skill.name) }
    }
    const firstUser = turn.userMessages.find((m) => m.sourceKind === 'user')
    turn.userText = firstUser ? firstUser.text.slice(0, 600) : ''
    turn.triggerKind = turn.userMessages.length > 0 && !firstUser ? (turn.userMessages[0].sourceKind || 'unknown') : null

    for (const skill of turn.skills) {
      const entry = catalog && catalog[skill.name]
      skill.description = entry ? entry.description : ''
    }

    // Mark, but keep, every action so management attribution can also see
    // turns that wrote skill files without loading a skill. The UI shows only
    // actions after the first skill call as "same turn, afterwards" — never as
    // caused by the skill.
    for (const action of turn.actions) {
      action.afterSkill = turn.firstSkillSeq !== null && action.seq > turn.firstSkillSeq
    }

    turn.abnormalEnd = turn.endKind !== null && turn.endKind !== 'completed'
    // For a skill-using turn, a check only counts as a result of that turn if
    // it ran after the skill was loaded.
    if (turn.firstSkillSeq !== null) turn.checks = turn.checks.filter((c) => c.seq > turn.firstSkillSeq)

    if (turn.skills.length === 0) turn.outcome = 'not-used'
    else if (turn.endKind === null) turn.outcome = 'running'
    else if (turn.endKind !== 'completed') turn.outcome = 'incomplete'
    else if (turn.checks.length === 0) turn.outcome = 'unverified'
    else if (!turn.checks[turn.checks.length - 1].ok) turn.outcome = 'failed'
    else turn.outcome = 'verified'
    turn.hadFailures = turn.checks.some((c) => !c.ok) || turn.anyError
    delete turn.anyError
    delete turn.firstSkillSeq
  }

  return {
    id: id || (header && header.id) || '',
    title: title || '',
    cwd: header && header.cwd || '',
    createdAt: header && header.createdAt || null,
    readAt: now,
    turns,
    skills: Array.from(new Set(turns.flatMap((t) => t.skills.map((s) => s.name)))).sort(),
  }
}

function describeAction(name, args) {
  if (!name) return null
  if (name === 'read' || name === 'read_image' || name === 'read_file') {
    return { kind: name === 'read_image' ? 'image' : 'read', name, target: String(args.file_path || args.path || '') }
  }
  if (name === 'write' || name === 'edit' || name === 'apply_patch') {
    return { kind: 'write', name, target: String(args.file_path || args.path || args.file || '') }
  }
  if (name === 'bash') {
    const command = String(args.command || '')
    return { kind: 'bash', name, target: firstLine(command), command: command.slice(0, 4000) }
  }
  if (name === 'grep' || name === 'glob') {
    return { kind: 'search', name, target: String(args.pattern || args.query || '') }
  }
  const label = typeof args.description === 'string' ? args.description : ''
  return { kind: 'tool', name, target: label.slice(0, 120) }
}

/* ------------------------------------------------------------------ catalog */

function sameFileStat(a, b) {
  return Boolean(a && b) && a.mtimeMs === b.mtimeMs && a.ctimeMs === b.ctimeMs &&
    a.size === b.size && a.ino === b.ino
}

export async function describeSkill(summary, fileCache) {
  const path = summary.path || ''
  let statInfo = null
  if (path) {
    try { statInfo = statSync(path) } catch {}
  }
  let chars = 0
  let lines = 0
  let raw = null
  let hash = null
  if (path) {
    const cached = fileCache && typeof fileCache.get === 'function' && statInfo ? fileCache.get(path) : null
    if (sameFileStat(cached, statInfo)) {
      raw = cached.body
      chars = cached.chars
      lines = cached.lines
      hash = cached.hash
    } else {
      try {
        raw = await readFile(path, 'utf8')
        chars = raw.length
        lines = raw.split('\n').length
        hash = createHash('sha1').update(raw).digest('hex')
      } catch {}
      if (fileCache && typeof fileCache.set === 'function' && statInfo && raw !== null) {
        try {
          // A read can race with an edit. Cache the parsed facts only when the
          // file identity is still the same after the read.
          const after = statSync(path)
          if (sameFileStat(after, statInfo)) {
            fileCache.set(path, {
              mtimeMs: statInfo.mtimeMs, ctimeMs: statInfo.ctimeMs,
              size: statInfo.size, ino: statInfo.ino,
              chars, lines, hash, body: raw,
            })
          }
        } catch {}
      }
    }
  }
  const resourceBase = summary.resourceBase && summary.resourceBase.kind === 'directory' ? summary.resourceBase.path : null
  const out = {
    name: summary.name,
    description: summary.description || '',
    whenToUse: summary.whenToUse || '',
    invocation: { modelInvocable: Boolean(summary.invocation && summary.invocation.modelInvocable), userInvocable: Boolean(summary.invocation && summary.invocation.userInvocable) },
    source: summary.source || '',
    provider: summary.provider || '',
    path,
    displayPath: displayPath(path),
    resourceBase: resourceBase ? displayPath(resourceBase) : null,
    descriptionChars: (summary.description || '').length,
    bytes: statInfo ? statInfo.size : (raw ? Buffer.byteLength(raw) : 0),
    chars,
    lines,
    mtime: statInfo ? statInfo.mtimeMs : null,
    hash: hash === null ? createHash('sha1').update('').digest('hex') : hash,
  }
  // Keep the raw body for the local observation diff only; JSON responses ignore
  // non-enumerable properties so the browser payload stays small.
  Object.defineProperty(out, 'body', { value: raw || '', enumerable: false })
  return out
}

/** The per-turn skill facts the usage page needs; enough to rebuild it without keeping the whole transcript. */
export function usageCallsFromSummary(summary) {
  const calls = []
  for (const turn of (summary && summary.turns) || []) {
    for (const skill of turn.skills || []) {
      calls.push({ turn: turn.turn, skill: skill.name, via: skill.via, at: skill.at, outcome: turn.outcome })
    }
  }
  return calls
}

/** DSH's title projection is a latest-wins fold of `session/title` events. */
export function sessionTitleOf(events) {
  const list = Array.isArray(events) ? events : []
  for (let i = list.length - 1; i >= 0; i--) {
    const event = list[i]
    if (event && event.type === 'session/title' && event.data && typeof event.data.title === 'string') {
      return event.data.title
    }
  }
  return ''
}

export const CATALOG_DESCRIPTION_MAX = 500

export function summarizeCatalog(skills, complete = true) {
  const model = skills.filter((s) => s.invocation.modelInvocable).length
  const manual = skills.filter((s) => !s.invocation.modelInvocable && s.invocation.userInvocable).length
  // Only model-invocable skills enter the model-facing catalog, and DSH clips
  // their description to the catalog maximum (default 500 chars).
  const modelDescChars = skills.filter((s) => s.invocation.modelInvocable)
    .reduce((sum, s) => sum + Math.min(s.descriptionChars, CATALOG_DESCRIPTION_MAX), 0)
  const bySource = {}
  for (const s of skills) bySource[s.source] = (bySource[s.source] || 0) + 1
  return { complete, counts: { total: skills.length, model, manual, modelDescChars }, bySource, catalogDescriptionMax: CATALOG_DESCRIPTION_MAX }
}

/* --------------------------------------------------------------- observations */

function snapOfSkill(skill) {
  return {
    description: skill.description,
    whenToUse: skill.whenToUse || '',
    modelInvocable: skill.invocation.modelInvocable,
    userInvocable: skill.invocation.userInvocable,
    source: skill.source,
    provider: skill.provider,
    path: skill.path,
    hash: skill.hash || '',
    body: skill.body || '',
  }
}

export function createStore() {
  return { version: STORE_VERSION, baselineAt: null, observedAt: null, snapshots: {}, events: [], dropped: 0 }
}

export function loadStore(path = STORE_PATH) {
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8'))
    if (!raw || raw.version !== STORE_VERSION) return createStore()
    raw.snapshots = raw.snapshots && typeof raw.snapshots === 'object' ? raw.snapshots : {}
    raw.events = Array.isArray(raw.events) ? raw.events : []
    return raw
  } catch {
    return createStore()
  }
}

export function saveStore(store, path = STORE_PATH) {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = path + '.tmp-' + process.pid
  writeFileSync(tmp, JSON.stringify(store, null, 2))
  renameSync(tmp, path)
}

/**
 * Compare the live catalog to the last observation. Only state an observation
 * can honestly claim: the file changed between two looks. Who changed it and
 * why are set by the Host only when a session record shows the writing tool.
 */
export function observeCatalog(store, skills, now = Date.now()) {
  const nextSnapshots = {}
  const changes = []
  for (const skill of skills) {
    const snap = snapOfSkill(skill)
    nextSnapshots[skill.name] = snap
    const before = store.snapshots[skill.name]
    if (!before) {
      if (store.baselineAt) changes.push({ kind: 'added', name: skill.name, changes: [] })
      continue
    }
    const fields = ['description', 'whenToUse', 'modelInvocable', 'userInvocable', 'source', 'path']
    const diffs = []
    for (const field of fields) {
      if (JSON.stringify(before[field]) !== JSON.stringify(snap[field])) {
        diffs.push({ field, before: before[field], after: snap[field] })
      }
    }
    // Body-only edits (the most common skill change) are caught by the content
    // hash. Snapshots that predate hashes are migrated silently, never reported
    // as changes.
    if (before.hash !== undefined && before.hash !== snap.hash) {
      diffs.push({ field: 'body', before: before.body || '', after: snap.body || '' })
    }
    if (diffs.length > 0) changes.push({ kind: 'changed', name: skill.name, changes: diffs })
  }
  if (store.baselineAt) {
    for (const name of Object.keys(store.snapshots)) {
      if (!nextSnapshots[name]) changes.push({ kind: 'removed', name, changes: [] })
    }
  }
  const events = []
  for (const change of changes) {
    events.push({
      id: 'obs-' + now + '-' + change.name,
      at: now,
      name: change.name,
      kind: change.kind,
      changes: change.changes,
      actor: 'unknown',
      actorNote: '没有找到同一时间段内改写该 skill 的会话工具记录',
      attribution: null,
    })
  }
  if (events.length > 0) {
    store.events = [...events, ...store.events].slice(0, 200)
  }
  store.snapshots = nextSnapshots
  if (!store.baselineAt) store.baselineAt = now
  store.observedAt = now
  return events
}

/**
 * Attach a session as the actor when that session's tool calls actually wrote
 * this skill's SKILL.md. This is evidence, not speculation: only `write`/`edit`
 * or a shell command that writes the file counts.
 */
export function attributeEvent(event, sessions, options = {}) {
  const path = options.path || ''
  const from = options.from === undefined ? -Infinity : options.from
  const to = options.to === undefined ? Infinity : options.to
  const wantPath = path || ''
  for (const s of sessions || []) {
    for (const t of s.turns || []) {
      for (const a of t.actions || []) {
        if (a.kind !== 'write' && a.kind !== 'bash') continue
        if (typeof a.at === 'number' && (a.at < from || a.at > to)) continue
        const target = String(a.target || '')
        let hit = false
        if (a.kind === 'write') {
          // Exact instruction file only. Another file in the skill directory
          // (notes.md, scripts/…) does not explain a SKILL.md change.
          hit = wantPath ? target === wantPath : target.endsWith('/' + event.name + '/SKILL.md')
        } else {
          // A shell command writes the exact file only if a redirect's target
          // or a writer command's path argument is that SKILL.md. Merely
          // reading the path and redirecting elsewhere (grep … > /tmp/out) is
          // not a write to the skill.
          const cmd = String(a.command || a.target || '')
          const wanted = wantPath || ('/' + event.name + '/SKILL.md')
          const hasPath = wantPath ? cmd.includes(wantPath) : cmd.includes(wanted)
          let redirects = false
          for (const m of cmd.matchAll(/>>?\s*(?:"([^"]+)"|'([^']+)'|([^\s;&|]+))/g)) {
            const dest = (m[1] || m[2] || m[3] || '').trim()
            if (!dest) continue
            if (wantPath ? dest === wantPath : dest.endsWith('/' + event.name + '/SKILL.md')) redirects = true
          }
          const direct = hasPath && /(^|[\s;&|])(tee(\s+-a)?|sed\s+-i|mv|cp|install)\b/.test(cmd)
          hit = redirects || direct
        }
        if (hit) {
          return { sessionId: s.id, sessionTitle: s.title, turn: t.turn, at: a.at, callId: a.callId || null, tool: a.name || null, target }
        }
      }
    }
  }
  return null
}

export function fmtTime(ms) {
  if (!ms) return ''
  const d = new Date(ms)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/* Used only in the local unit test to make a synthetic skill directory. */
export function observeDirectory(dir) {
  try { return readdirSync(dir) } catch { return [] }
}

export { basename }
