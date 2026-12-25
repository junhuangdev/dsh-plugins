/**
 * Host half of Skill 记录.
 *
 * Read-only over DSH's live records: session events (ctx.sessionQuery) and the
 * layered skill catalog (ctx.skills). The only thing written is this plugin's
 * own observation cache under ~/.dsh/storages/skill-record/observations.json,
 * used to show what changed between two looks. No skill file is touched.
 */
import {
  describeSkill,
  summarizeCatalog,
  summarizeSession,
  createStore,
  loadStore,
  saveStore,
  observeCatalog,
  attributeEvent,
  displayPath,
  usageCallsFromSummary,
  sessionTitleOf,
} from './lib/data.js'
import { GROUPS, ANNOTATIONS, DEFAULT_GROUP } from './lib/annotations.js'
import { z as zod } from 'zod'
import { LIVE_SKILL_KEY, LIVE_SKILL_STATE_VERSION, applyLiveSkills, initLiveSkills, viewLiveSkills } from './lib/live.js'
import { normalizeUsageCache, createEmptyUsageCache, usageRecordMatches, liveCursorOf, resetUsageCacheForInstance } from './lib/usage.js'
import { readFile as readTextFile } from 'node:fs/promises'
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { randomUUID } from 'node:crypto'

export const name = 'dsh-skill-ledger'
export const inject = ['webServer', 'sessionQuery', 'skills', 'sessionProjections']

const ROUTE = '/dsh-skill-record'

const liveStatusSchema = zod.union([zod.literal('loading'), zod.literal('loaded'), zod.literal('error')])
const liveViaSchema = zod.union([zod.literal('auto'), zod.literal('manual')])

const liveSkillSchema = zod.object({
  name: zod.string(),
  via: liveViaSchema,
  callId: zod.string(),
  status: liveStatusSchema,
})

const liveSkillViewSchema = zod.object({
  turn: zod.number().int().nullable(),
  skills: zod.array(zod.object({
    name: zod.string(),
    via: liveViaSchema,
    status: liveStatusSchema,
  }).strict()),
}).strict()

export const liveSkillStateSchema = zod.object({
  turn: zod.number().int().nullable(),
  skills: zod.array(liveSkillSchema),
  view: liveSkillViewSchema,
}).strict()

export const skillRecordLiveProjection = {
  key: LIVE_SKILL_KEY,
  stateSchema: liveSkillStateSchema,
  stateVersion: LIVE_SKILL_STATE_VERSION,
  init: () => initLiveSkills(),
  apply: applyLiveSkills,
  wire: { viewSchema: liveSkillViewSchema, view: viewLiveSkills, summary: false },
}

/* --------------------------------------------------------------- catalogs */

async function cwdForSession(ctx, sessionId) {
  if (!sessionId) return undefined
  try {
    const live = ctx.get('sessions')?.get?.(sessionId)
    if (live && live.header && live.header.cwd) return live.header.cwd
  } catch {}
  try {
    const records = await ctx.sessionQuery.listSessions()
    const found = records.find((r) => r.header && r.header.id === sessionId)
    if (found) return found.header.cwd
  } catch {}
  return undefined
}

function liveAgents(ctx) {
  try { return ctx.get('agents')?.list?.() || [] } catch { return [] }
}

/**
 * The skill registry is layered per agent scope. Reading with no scope only
 * returns the global layer (~/.dsh/skills), not the user-agents / project
 * layers an Agent actually sees. Pass the live Agent for a session, or pick a
 * live Agent as the representative scope for the main page.
 */
async function scopeFor(ctx, sessionId) {
  const agents = liveAgents(ctx)
  let agent = null
  if (sessionId) agent = agents.find((a) => a.id === sessionId) || null
  else agent = agents[agents.length - 1] || null
  let cwd = await cwdForSession(ctx, sessionId)
  if (agent) {
    try {
      if (!cwd && ctx.get('workingDirectory') && agent.session) cwd = ctx.get('workingDirectory').get(agent.session) || cwd
    } catch {}
    if (!cwd) cwd = agent.session?.header?.cwd || agent.header?.cwd
  }
  return { agent, cwd }
}

// Parsed SKILL.md facts keyed by exact path. The file's stat tuple is the
// change witness; a changed file is always read again.
const skillFileInfo = new Map()
// Coalesce concurrent builds of the same scope (e.g. /catalog + /usage when the
// 全部 skill tab opens). Nothing is retained after the build settles.
const catalogInFlight = new Map()

async function buildCatalogUncached(ctx, sessionId) {
  let { agent, cwd } = await scopeFor(ctx, sessionId)
  let snap = null
  if (sessionId) {
    const options = cwd ? { cwd } : {}
    if (agent) options.scope = agent
    snap = await ctx.skills.snapshot(options)
  } else {
    // Main page: no single session scope. Use the richest live Agent scope so
    // the personal skills a session sees are not hidden behind the global layer.
    let best = null
    for (const a of liveAgents(ctx)) {
      try {
        const s = await ctx.skills.snapshot({ scope: a, ...(a.session?.header?.cwd ? { cwd: a.session.header.cwd } : {}) })
        if (!best || s.skills.length > best.skills.length) { best = s; agent = a; cwd = a.session?.header?.cwd || cwd }
      } catch {}
    }
    if (best) snap = best
    else {
      snap = await ctx.skills.snapshot(cwd ? { cwd } : {})
      agent = null
    }
  }
  const skills = await Promise.all(snap.skills.map((s) => describeSkill(s, skillFileInfo)))
  const groupLabel = Object.fromEntries(GROUPS.map((g) => [g.id, g.label]))
  for (const skill of skills) {
    const note = ANNOTATIONS[skill.name]
    skill.group = note && note.group ? note.group : DEFAULT_GROUP
    skill.groupLabel = groupLabel[skill.group] || groupLabel[DEFAULT_GROUP] || '未归类'
    skill.summary = note && note.summary ? note.summary : (skill.description || '')
    skill.curated = Boolean(note && note.summary)
  }
  skills.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  const groupCounts = {}
  for (const s of skills) groupCounts[s.group] = (groupCounts[s.group] || 0) + 1
  return {
    generatedAt: Date.now(),
    cwd: cwd || null,
    cwdDisplay: cwd ? displayPath(cwd) : null,
    scopeKind: agent ? 'agent' : 'global',
    complete: Boolean(snap.complete),
    skills,
    groups: GROUPS.map((g) => ({ id: g.id, label: g.label, count: groupCounts[g.id] || 0 })).filter((g) => g.count > 0),
    summary: summarizeCatalog(skills, Boolean(snap.complete)),
  }
}

function buildCatalog(ctx, sessionId) {
  const key = sessionId || '*'
  const pending = catalogInFlight.get(key)
  if (pending) return pending
  const promise = buildCatalogUncached(ctx, sessionId)
  catalogInFlight.set(key, promise)
  promise.then(
    () => { if (catalogInFlight.get(key) === promise) catalogInFlight.delete(key) },
    () => { if (catalogInFlight.get(key) === promise) catalogInFlight.delete(key) },
  )
  return promise
}

/* ---------------------------------------------------------- usage + changes */

function usageCachePath() {
  return process.env.SKILL_RECORD_USAGE_CACHE_PATH || join(homedir(), '.dsh', 'storages', 'skill-record', 'usage-cache.json')
}

let usageStore = null

const USAGE_INSTANCE_REGISTRY = Symbol.for('dsh.skill-record.usage-instances')
const USAGE_INSTANCE_FALLBACK = randomUUID()

/** DSH persistence revisions are opaque and valid only within one service instance. */
function usagePersistenceInstance(persistence) {
  if (!persistence) return 'none'
  // ctx.get returns a fresh service proxy; its documented `identity` symbol is
  // the stable, process-local witness of the underlying instance. Symbols are
  // not JSON, so map one to a persistent UUID for the cache file.
  const identity = persistence.identity
  if (typeof identity !== 'symbol') return USAGE_INSTANCE_FALLBACK
  let registry = globalThis[USAGE_INSTANCE_REGISTRY]
  if (!(registry instanceof Map)) {
    registry = new Map()
    globalThis[USAGE_INSTANCE_REGISTRY] = registry
  }
  let id = registry.get(identity)
  if (!id) {
    id = randomUUID()
    registry.set(identity, id)
  }
  return id
}

function loadUsageCache() {
  if (usageStore) return usageStore
  let raw = null
  try { raw = JSON.parse(readFileSync(usageCachePath(), 'utf8')) } catch {}
  usageStore = normalizeUsageCache(raw) || createEmptyUsageCache()
  return usageStore
}

function saveUsageCache(ctx) {
  try {
    const path = usageCachePath()
    mkdirSync(dirname(path), { recursive: true })
    const tmp = path + '.tmp-' + process.pid
    writeFileSync(tmp, JSON.stringify(usageStore || createEmptyUsageCache()))
    renameSync(tmp, path)
  } catch (error) {
    try { ctx.logger?.warn?.(`skill-record: usage cache save failed: ${errorMessage(error)}`) } catch {}
  }
}

function disposeObservation(observation) {
  try {
    if (observation && typeof observation[Symbol.dispose] === 'function') observation[Symbol.dispose]()
    else if (observation && typeof observation.dispose === 'function') observation.dispose()
  } catch {}
}

/** One observation gives the header, events, cursor and persistence revision together. */
async function observeSessionSnapshot(ctx, id) {
  const query = ctx.sessionQuery
  if (query && typeof query.observeSession === 'function') {
    try {
      const observation = await query.observeSession(id, { projectionMode: 'none' })
      try {
        return {
          header: observation.header,
          events: observation.events || [],
          seq: observation.cursor,
          revision: observation.revision ?? null,
        }
      } finally {
        disposeObservation(observation)
      }
    } catch (error) {
      // A composition without every message-projection producer can reject the
      // stricter prepared-open replay while readSession (the older path) still
      // works. Fall back there rather than losing this session's usage rows.
      if (typeof query.readSession !== 'function') throw error
    }
  }
  const snapshot = await query.readSession(id)
  const events = snapshot.events || []
  return {
    header: snapshot.session,
    events,
    seq: events.length > 0 ? events[events.length - 1].seq : -1,
    revision: null,
  }
}

/**
 * sessionQuery.listSessions() lists every persisted session again (~42ms on
 * this machine); sessionPersistence.list() already carries revisions (~7ms).
 * Live sessions are merged from ctx.sessions, mirroring the corpus precedence.
 */
async function listUsageCorpus(ctx) {
  let liveSessions = []
  try { liveSessions = ctx.get?.('sessions')?.list?.() || [] } catch {}
  const liveById = new Map(liveSessions.map((s) => [s.id, s]))
  const persistence = ctx.get?.('sessionPersistence')
  let snapshots = null
  if (persistence && typeof persistence.list === 'function') {
    try { snapshots = await persistence.list() } catch {}
  }
  if (Array.isArray(snapshots)) {
    const byId = new Map()
    for (const snap of snapshots) {
      const header = snap && snap.header
      if (!header || !header.id) continue
      const liveSession = liveById.get(header.id) || null
      byId.set(header.id, {
        header, live: Boolean(liveSession),
        revision: snap.revision ?? null, liveSession,
      })
    }
    for (const [id, session] of liveById) {
      if (byId.has(id)) continue
      byId.set(id, { header: session.header, live: true, revision: null, liveSession: session })
    }
    const records = Array.from(byId.values())
    records.sort((a, b) => b.header.createdAt - a.header.createdAt || String(a.header.id).localeCompare(String(b.header.id)))
    return records
  }
  const records = await ctx.sessionQuery.listSessions()
  return records.map((r) => {
    const liveSession = liveById.get(r.header.id) || null
    return {
      header: r.header, live: Boolean(r.live) || Boolean(liveSession), revision: null, liveSession,
    }
  })
}

async function readSessionSummary(ctx, id, catalog) {
  const snap = await observeSessionSnapshot(ctx, id)
  return summarizeSession({
    id, title: sessionTitleOf(snap.events), header: snap.header, events: snap.events, catalog: catalog || {},
  })
}

async function buildUsage(ctx, { days, sessionId }) {
  const safeDays = Math.min(30, Math.max(1, Number(days) || 7))
  const catalog = await buildCatalog(ctx, sessionId)
  const catalogMap = Object.fromEntries(catalog.skills.map((s) => [s.name, s]))
  // The main page (no session id) counts across all workspaces; a session-scoped
  // request stays in that session's workspace.
  const cwd = sessionId ? catalog.cwd : null
  const now = Date.now()
  const since = now - safeDays * 24 * 60 * 60 * 1000
  let records = []
  try {
    records = await listUsageCorpus(ctx)
  } catch (error) {
    return { error: 'list-failed', message: errorMessage(error), days: safeDays }
  }
  const candidates = records.filter((r) => {
    const h = r.header || {}
    if (h.createdAt < since) return false
    if (h.origin === 'subagent' || h.origin === 'side' || h.parentSession) return false
    if (cwd && h.cwd && h.cwd !== cwd) return false
    return true
  })
  const targets = candidates.slice(0, 80)
  const cache = loadUsageCache()
  const instance = usagePersistenceInstance(ctx.get?.('sessionPersistence'))
  const cacheReset = resetUsageCacheForInstance(cache, instance)
  const cacheHits = new Set()
  for (const r of targets) {
    const cached = cache.sessions[r.header.id]
    const live = r.liveSession
    // Session.seq is the exclusive next cursor; a SessionObservation.cursor
    // (what we stored) is the inclusive last event seq.
    const liveCursor = live ? liveCursorOf(live.seq) : null
    const witness = { seq: liveCursor, revision: r.revision ?? null }
    if (cached && usageRecordMatches(cached, witness)) cacheHits.add(r.header.id)
  }
  const entries = []
  const failures = []
  let scanned = 0
  let dirty = cacheReset
  for (const r of targets) {
    const h = r.header
    const id = h.id
    const live = r.liveSession
    const revision = r.revision ?? null
    const cached = cache.sessions[id]
    let calls = cacheHits.has(id) ? cached.calls : null
    if (!calls) {
      try {
        const snap = await observeSessionSnapshot(ctx, id)
        // The title comes from the exact event cut this record's seq describes.
        // Projection caches can trail that cut; folding here costs no extra read.
        const title = sessionTitleOf(snap.events)
        const summary = summarizeSession({ id, title, header: snap.header || h, events: snap.events, catalog: catalogMap })
        calls = usageCallsFromSummary(summary)
        cache.sessions[id] = {
          seq: Number.isFinite(snap.seq) ? snap.seq : null,
          // A record computed from a live log only trusts its cursor: the
          // persistence revision in the same listing can trail live events.
          revision: snap.revision ?? (r.live ? null : revision),
          title,
          createdAt: Number.isFinite(h.createdAt) ? h.createdAt : null,
          calls,
        }
        dirty = true
      } catch (error) {
        failures.push({ sessionId: id, message: errorMessage(error) })
        continue
      }
    }
    scanned += 1
    const sessionTitle = cache.sessions[id]?.title || '未命名会话'
    for (const call of calls) {
      entries.push({
        sessionId: id,
        sessionTitle,
        turn: call.turn,
        skill: call.skill,
        via: call.via,
        at: call.at,
        outcome: call.outcome,
      })
    }
  }
  entries.sort((a, b) => b.at - a.at)
  const bySkill = new Map()
  for (const e of entries) {
    const row = bySkill.get(e.skill) || { name: e.skill, count: 0, lastAt: 0, manual: 0, auto: 0 }
    row.count += 1
    if (e.at > row.lastAt) row.lastAt = e.at
    if (e.via === 'manual') row.manual += 1
    else row.auto += 1
    bySkill.set(e.skill, row)
  }
  const catalogNames = catalog.skills.map((s) => s.name)
  const used = new Set(bySkill.keys())
  const unused = catalogNames.filter((n) => !used.has(n))
  const value = {
    days: safeDays,
    generatedAt: now,
    cwd: cwd || null,
    totalCalls: entries.length,
    usedCount: bySkill.size,
    unusedCount: unused.length,
    totalSkills: catalog.skills.length,
    top: Array.from(bySkill.values()).sort((a, b) => b.count - a.count),
    recent: entries.slice(0, 40),
    unused,
    scannedSessions: scanned,
    candidateSessions: candidates.length,
    failures: failures.slice(0, 5),
    note: '按会话 header.createdAt 落在时间范围内的主会话来统计；子会话（subagent/side）不计；更早创建但最近仍在使用的会话不在内。',
  }
  // Forget sessions that disappeared from the corpus; never let the file grow
  // without bound on deleted or moved histories. A session older than the
  // longest usage range (30 days) can never be a candidate again.
  const knownIds = new Set(records.map((r) => r.header.id))
  const retainSince = now - 31 * 24 * 60 * 60 * 1000
  let pruned = false
  for (const id of Object.keys(cache.sessions)) {
    const cached = cache.sessions[id]
    if (!knownIds.has(id) || (cached && typeof cached.createdAt === 'number' && cached.createdAt < retainSince)) {
      delete cache.sessions[id]
      pruned = true
    }
  }
  if (dirty || pruned) saveUsageCache(ctx)
  return value
}

let observationStore = null
let observationQueue = Promise.resolve()
let observationNeedsSave = false
let observationWatermarkInvalid = false

function observationClockPath() {
  return process.env.SKILL_RECORD_OBSERVATION_CLOCK_PATH || join(homedir(), '.dsh', 'storages', 'skill-record', 'observed-at')
}

function loadObservationStore() {
  if (observationStore) return observationStore
  observationStore = loadStore()
  const wallNow = Date.now()
  if (Number.isFinite(observationStore.observedAt) && observationStore.observedAt > wallNow + 60_000) {
    observationStore.observedAt = 0
    observationWatermarkInvalid = true
  }
  // observedAt is the attribution lower bound. Save it as a tiny sidecar on
  // every observation so a restart cannot widen that window back to an old
  // snapshot write (which would let an already-used write attribute a new edit).
  try {
    const clock = Number(readFileSync(observationClockPath(), 'utf8').trim())
    // Only advance an existing baseline. A missing/corrupt store has no
    // observedAt; seeding it from the sidecar would suppress the first baseline
    // save because prevObservedAt would look non-zero.
    if (Number.isFinite(clock) && clock > wallNow + 60_000) {
      // Fail closed: an implausible watermark cannot bound an attribution
      // window, so skip attribution for the next observed change.
      observationStore.observedAt = 0
      observationWatermarkInvalid = true
    } else if (Number.isFinite(clock) && clock > (observationStore.observedAt || 0) &&
        (observationStore.observedAt || 0) > 0) {
      observationStore.observedAt = clock
    }
  } catch {}
  return observationStore
}

function writeObservationClock(when) {
  try {
    const path = observationClockPath()
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, String(when))
  } catch {}
}

async function observeNowBody(ctx, catalog, when) {
  const store = loadObservationStore()
  const before = store.events.length
  const prevObservedAt = store.observedAt || 0
  const watermarkInvalid = observationWatermarkInvalid
  // A wall-clock rollback must not move the watermark backwards.
  const now = Math.max(Number.isFinite(when) ? when : Date.now(), prevObservedAt)
  const hadMissingHash = Object.values(store.snapshots || {}).some((s) => !s || s.hash === undefined)
  const fresh = observeCatalog(store, catalog.skills, now)
  const pathByName = Object.fromEntries(catalog.skills.map((s) => [s.name, s.path || '']))
  if (fresh.length > 0 && !watermarkInvalid) {
    // Attribute only when a session's tool calls actually wrote the changed file.
    let candidates = []
    try {
      const records = await ctx.sessionQuery.listSessions()
      candidates = records
        .filter((r) => {
          const h = r.header || {}
          return h.origin !== 'subagent' && h.origin !== 'side' && h.createdAt >= now - 7 * 24 * 60 * 60 * 1000
        })
        .slice(0, 12)
    } catch {}
    const recentSessions = []
    if (candidates.length > 0) {
      const map = Object.fromEntries(catalog.skills.map((s) => [s.name, s]))
      for (const r of candidates) {
        try { recentSessions.push(await readSessionSummary(ctx, r.header.id, map)) } catch {}
      }
    }
    for (const event of fresh) {
      // Only a write inside [previous observation, this observation] that targets
      // the exact SKILL.md can attribute the change. Anything else stays unknown.
      const hit = attributeEvent(event, recentSessions, {
        path: pathByName[event.name] || '',
        from: prevObservedAt > 0 ? prevObservedAt - 1500 : now - 10 * 60 * 1000,
        to: now + 1500,
      })
      if (hit) {
        event.actor = 'DSH'
        event.attribution = hit
        event.actorNote = '该时间窗内有会话工具写入了同一个 SKILL.md'
      }
    }
  }
  // Do not read and rewrite the ~580KB observation store on every request.
  // In-memory it is always current; disk only needs a write when something
  // actually changed, the baseline was just created, or a legacy snapshot was
  // migrated to carry content hashes.
  if (observationNeedsSave || fresh.length > 0 || prevObservedAt === 0 || hadMissingHash || store.events.length !== before) {
    observationNeedsSave = true
    saveStore(store)
    observationNeedsSave = false
  }
  writeObservationClock(now)
  observationWatermarkInvalid = false
  return { fresh, store }
}

/** Serialize observations: catalogue and changes routes must not publish half-attributed events. */
function observeNow(ctx, catalog, when = Date.now()) {
  const task = observationQueue.then(() => observeNowBody(ctx, catalog, when))
  observationQueue = task.then(() => {}, () => {})
  return task
}

/* ------------------------------------------------------------- checkups */


const CHECKUP_PATH = '~/.dsh/storages/skill-record/checkups.json'
const CHECKUP_KINDS = new Set(['upgrade', 'cleanup', 'outdated', 'ok'])

function checkupPath() {
  return process.env.SKILL_RECORD_CHECKUP_PATH || join(homedir(), '.dsh', 'storages', 'skill-record', 'checkups.json')
}

function normaliseCheckup(item) {
  if (!item || typeof item !== 'object') return null
  const skill = typeof item.skill === 'string' ? item.skill.trim() : ''
  if (!skill) return null
  if (!CHECKUP_KINDS.has(item.kind)) return null
  return {
    id: item.id || ('chk-' + skill + '-' + (item.checkedAt || '')),
    skill,
    kind: item.kind,
    summary: typeof item.summary === 'string' ? item.summary : '',
    basis: Array.isArray(item.basis) ? item.basis.filter((x) => typeof x === 'string') : (typeof item.basis === 'string' ? [item.basis] : []),
    sources: Array.isArray(item.sources) ? item.sources.filter((x) => x && typeof x === 'object' && typeof x.url === 'string' && /^https?:\/\//i.test(x.url)).map((x) => ({ label: typeof x.label === 'string' ? x.label : x.url, url: x.url })) : [],
    checkedAt: Number.isFinite(item.checkedAt) ? item.checkedAt : (Number.isFinite(item.at) ? item.at : null),
    sessionId: typeof item.sessionId === 'string' ? item.sessionId : '',
    sessionTitle: typeof item.sessionTitle === 'string' ? item.sessionTitle : '',
    actor: typeof item.actor === 'string' ? item.actor : 'DSH',
  }
}

async function loadCheckups() {
  let raw = null
  try { raw = await readTextFile(checkupPath(), 'utf8') } catch (error) {
    if (error && error.code === 'ENOENT') return { version: 1, items: [] }
    return { version: 1, items: [], error: errorMessage(error) }
  }
  try {
    const data = JSON.parse(raw)
    const list = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : [])
    return { version: 1, items: list.map(normaliseCheckup).filter(Boolean).sort((a, b) => (b.checkedAt || 0) - (a.checkedAt || 0)) }
  } catch (error) {
    return { version: 1, items: [], error: 'checkups.json 不是有效 JSON: ' + errorMessage(error) }
  }
}

/* ----------------------------------------------------------------- HTTP */

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload)
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-content-type-options', 'nosniff')
  response.end(body)
}

function refuse(response, status) {
  response.statusCode = status
  response.setHeader('cache-control', 'no-store')
  response.end(status === 403 ? 'forbidden' : 'method not allowed')
}

export async function apply(ctx) {
  const route = (path, handler) => ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE + path,
    handler: (request, response, peer) => {
      if (!peer || peer.principal?.kind !== 'owner') { refuse(response, 403); return }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.statusCode = 405
        response.setHeader('allow', 'GET, HEAD')
        response.end()
        return
      }
      void (async () => {
        try {
          const payload = await handler(request)
          if (request.method === 'HEAD') { response.statusCode = 200; response.end(); return }
          sendJson(response, 200, payload)
        } catch (error) {
          try { ctx.logger?.warn?.(`skill-record failed: ${errorMessage(error)}`) } catch {}
          sendJson(response, 500, { error: 'read-failed', message: errorMessage(error) })
        }
      })()
    },
  }), 'skill-record: ' + path)

  route('/catalog', async (req) => {
    const url = new URL(req.url || '/', 'http://localhost')
    const sessionId = url.searchParams.get('sessionId') || undefined
    const catalog = await buildCatalog(ctx, sessionId)
    try { await observeNow(ctx, catalog) } catch (error) { catalog.observeError = errorMessage(error) }
    return catalog
  })

  route('/session', async (req) => {
    const url = new URL(req.url || '/', 'http://localhost')
    const id = url.searchParams.get('id')
    if (!id) return { error: 'missing-id' }
    const catalog = await buildCatalog(ctx, id)
    const map = Object.fromEntries(catalog.skills.map((s) => [s.name, s]))
    const rec = await readSessionSummary(ctx, id, map)
    // A session that is no longer live has no agent scope; the global-only
    // catalog can miss user-agent skills. Fill missing descriptions from the
    // richest live scope so an old record still shows the name-based basis.
    if (rec.skills.some((name) => !map[name] || !map[name].description)) {
      try {
        const rich = await buildCatalog(ctx)
        const richMap = Object.fromEntries(rich.skills.map((s) => [s.name, s]))
        for (const turn of rec.turns) for (const skill of turn.skills) {
          if (!skill.description && richMap[skill.name]) skill.description = richMap[skill.name].description
        }
      } catch {}
    }
    return rec
  })

  route('/usage', async (req) => {
    const url = new URL(req.url || '/', 'http://localhost')
    return buildUsage(ctx, {
      days: url.searchParams.get('days') || 7,
      sessionId: url.searchParams.get('sessionId') || undefined,
    })
  })

  route('/changes', async (req) => {
    const url = new URL(req.url || '/', 'http://localhost')
    const sessionId = url.searchParams.get('sessionId') || undefined
    const catalog = await buildCatalog(ctx, sessionId)
    const { store } = await observeNow(ctx, catalog)
    return {
      generatedAt: Date.now(),
      baselineAt: store.baselineAt,
      observedAt: store.observedAt,
      events: store.events,
      total: store.events.length,
      trackedSkills: Object.keys(store.snapshots || {}).length,
      note: '从插件首次观察开始记录。两次观察之间的变化才会出现；谁改的只认“会话里确实写入了该文件”。',
    }
  })

  route('/skill-content', async (req) => {
    const url = new URL(req.url || '/', 'http://localhost')
    const name = url.searchParams.get('name') || ''
    if (!name) return { error: 'missing-name' }
    const catalog = await buildCatalog(ctx)
    const skill = catalog.skills.find((s) => s.name === name)
    if (!skill) return { error: 'not-found' }
    return {
      name: skill.name,
      displayPath: skill.displayPath,
      content: skill.body || '',
      chars: skill.chars,
      lines: skill.lines,
      bytes: skill.bytes,
      available: Boolean(skill.body),
    }
  })

  route('/checkups', async () => {
    const data = await loadCheckups()
    return {
      generatedAt: Date.now(),
      version: data.version,
      items: data.items,
      total: data.items.length,
      ...(data.error ? { error: 'checkups-read-failed', message: data.error } : {}),
      note: '体检记录由 DSH 在对话里做过检查后写入 ~/.dsh/storages/skill-record/checkups.json；这里只读展示。',
    }
  })

  await ctx.sessionProjections.register(skillRecordLiveProjection)
}
