import http from 'node:http'
import { spawn } from 'node:child_process'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import {
  appendFileSync,
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deriveSnapshot } from './lib/status.js'

export const name = 'dsh-desk-widget'
export const inject = ['webServer', 'sessionController', 'sessionStatus']

const DATA_DIR = join(homedir(), '.dsh', 'desk-widget')
const ENDPOINT_FILE = join(DATA_DIR, 'endpoint.json')
const HOST_LOG = join(DATA_DIR, 'host.log')
const WIDGET_LOG = join(DATA_DIR, 'widget.log')
const BRIDGE_ROUTE = '/dsh-desk-widget/bridge'
const WIDGET_BIN = fileURLToPath(new URL('./native/build/DshDesktopSprite.app/Contents/MacOS/DshDesktopSprite', import.meta.url))

function ensureDataDir() {
  mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 })
  try { chmodSync(DATA_DIR, 0o700) } catch {}
}

function rotateLog(path) {
  try {
    if (existsSync(path) && statSync(path).size > 1024 * 1024) renameSync(path, path + '.1')
  } catch {}
}

function log(level, message) {
  const line = `${new Date().toISOString()} ${level} ${message}\n`
  try {
    ensureDataDir()
    rotateLog(HOST_LOG)
    appendFileSync(HOST_LOG, line, { mode: 0o600 })
  } catch {}
  const method = level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'
  console[method]('[dsh-desk-widget]', message)
}

function sendJson(response, status, value) {
  const body = JSON.stringify(value)
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-content-type-options', 'nosniff')
  response.setHeader('content-length', String(Buffer.byteLength(body)))
  response.end(body)
}

async function readJson(request, limit = 4096) {
  let raw = ''
  for await (const chunk of request) {
    raw += typeof chunk === 'string' ? chunk : chunk.toString('utf8')
    if (raw.length > limit) {
      const error = new Error('请求体过大')
      error.statusCode = 413
      throw error
    }
  }
  if (raw.trim() === '') return null
  try {
    return JSON.parse(raw)
  } catch {
    const error = new Error('请求体不是合法 JSON')
    error.statusCode = 400
    throw error
  }
}

function reversibleEquals(actual, expected) {
  const a = Buffer.from(String(actual || ''))
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function apply(ctx) {
  ensureDataDir()
  const token = randomBytes(24).toString('hex')
  const bearer = `Bearer ${token}`
  const state = {
    summaries: new Map(),
    reads: new Map(),
    completionTimes: new Map(),
    runningSince: new Map(),
    waitingSince: new Map(),
    listInitialized: false,
    readsInitialized: false,
  }
  const runningStartNeedsHydration = new Set()
  const lastGoodPending = new Map()
  const runningStartHydrationTasks = new Map()
  const runningStartHydrationAttempts = new Map()
  const runningStartRetryAt = new Map()
  const completionTimeNeedsHydration = new Set()
  const completionHydrationTasks = new Map()
  const completionHydrationAttempts = new Map()
  const completionHydrationRetryAt = new Map()
  const completionHydrationFailed = new Map()
  const diagnostics = {
    startedAt: Date.now(),
    lastListAt: 0,
    lastReadAt: 0,
    lastListError: null,
    lastReadError: null,
    pendingReadOk: true,
    readStreamOk: false,
    listErrors: 0,
    readErrors: 0,
  }

  let disposed = false
  let stateServer
  let statePort = 0
  let refreshTimer
  let refreshing = false
  let refreshAgain = false
  let pollTimer
  const commandEpoch = randomBytes(8).toString('hex')
  let commandSeq = Math.floor(Date.now() / 1000) * 1000
  let pendingCommand
  let lastAckSeq = 0
  let clientLastSeenAt = 0
  let widgetChild
  let widgetRestartTimer
  let widgetAttempts = 0
  let stoppingWidget = false
  let lastSelection = null
  let resolveReadsReady
  const readsReady = new Promise((resolve) => { resolveReadsReady = resolve })

  function scheduleRefresh(delay = 80) {
    if (disposed) return
    if (refreshTimer) clearTimeout(refreshTimer)
    refreshTimer = setTimeout(() => {
      refreshTimer = undefined
      void refreshList()
    }, delay)
  }

  async function refreshList() {
    if (disposed) return
    if (refreshing) {
      refreshAgain = true
      return
    }
    refreshing = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    try {
      const result = await ctx.sessionController.list({}, controller.signal)
      const items = Array.isArray(result) ? result : Array.isArray(result?.items) ? result.items : []
      const next = new Map()
      const now = Date.now()
      let archived = new Set()
      try {
        archived = new Set(ctx.get('workspaceRegistry')?.archivedSessionIds ?? [])
      } catch {}
      for (const item of items) {
        if (!item || typeof item.sessionId !== 'string') continue
        if (archived.has(item.sessionId)) continue
        next.set(item.sessionId, item)
        if (item.blank !== true && item.origin !== 'subagent' && item.origin !== 'side' && item.running === true && !state.runningSince.has(item.sessionId)) {
          state.runningSince.set(item.sessionId, now)
          runningStartNeedsHydration.add(item.sessionId)
          log('info', `running start pending session=${item.sessionId} provisional=${now}`)
        }
      }
      for (const id of [...state.runningSince.keys()]) {
        if (!next.get(id)?.running) {
          state.runningSince.delete(id)
          runningStartNeedsHydration.delete(id)
          runningStartRetryAt.delete(id)
          runningStartHydrationAttempts.delete(id)
        }
      }
      for (const id of [...state.completionTimes.keys()]) {
        if (!next.has(id)) state.completionTimes.delete(id)
      }
      state.summaries = next
      state.listInitialized = true
      for (const [sessionId, record] of state.reads) {
        const summary = next.get(sessionId)
        if (!summary || summary.blank === true || summary.origin === 'subagent' || summary.origin === 'side' || summary.running === true) continue
        const turn = record?.completedTurn
        if (!Number.isInteger(turn) || turn <= 0) continue
        if (state.completionTimes.get(sessionId)?.turn === turn) continue
        if (completionHydrationFailed.get(sessionId) === turn) continue
        completionTimeNeedsHydration.add(sessionId)
      }
      if (runningStartNeedsHydration.size > 0) void hydrateRunningStarts()
      if (completionTimeNeedsHydration.size > 0) void hydrateCompletionTimes()
      diagnostics.lastListAt = now
      diagnostics.lastListError = null
    } catch (error) {
      if (!disposed) {
        diagnostics.lastListError = String(error?.message || error)
        diagnostics.listErrors += 1
        log('warn', `list 失败：${diagnostics.lastListError}`)
      }
    } finally {
      clearTimeout(timeout)
      refreshing = false
      if (refreshAgain) {
        refreshAgain = false
        scheduleRefresh(50)
      }
    }
  }

  function pendingBySession() {
    const result = new Map()
    const fallback = () => {
      const copy = new Map()
      for (const [id, kinds] of lastGoodPending) copy.set(id, [...kinds])
      return copy
    }
    try {
      const gateway = ctx.get('typertGateway')
      if (typeof gateway?.getPendingRemoteEvents !== 'function') {
        diagnostics.pendingReadOk = false
        diagnostics.lastReadError = 'pending event gateway unavailable'
        return fallback()
      }
      diagnostics.pendingReadOk = true
      const pending = gateway.getPendingRemoteEvents() || []
      for (const entry of pending) {
        if (!entry || entry.agentId === undefined) continue
        const id = String(entry.agentId)
        const kind = entry.event === 'approval/request' ? 'approval' : entry.event === 'user-questions/request' ? 'question' : 'other'
        const kinds = result.get(id) || []
        if (!kinds.includes(kind)) kinds.push(kind)
        result.set(id, kinds)
      }
      lastGoodPending.clear()
      for (const [id, kinds] of result) lastGoodPending.set(id, [...kinds])
    } catch (error) {
      diagnostics.pendingReadOk = false
      diagnostics.lastReadError = String(error?.message || error)
      return fallback()
    }
    return result
  }

  function buildSnapshot() {
    const now = Date.now()
    const pending = pendingBySession()
    if (diagnostics.pendingReadOk) {
      for (const id of pending.keys()) {
        if (!state.waitingSince.has(id)) state.waitingSince.set(id, now)
      }
      for (const id of [...state.waitingSince.keys()]) {
        if (!pending.has(id)) state.waitingSince.delete(id)
      }
    }
    const snapshot = deriveSnapshot({
      summaries: [...state.summaries.values()],
      reads: state.reads,
      pendingBySession: pending,
      completionTimes: state.completionTimes,
      runningSince: state.runningSince,
      waitingSince: state.waitingSince,
      now,
      bridgeReady: now - clientLastSeenAt < 5000,
    })
    snapshot.listInitialized = state.listInitialized
    snapshot.readsInitialized = state.readsInitialized
    snapshot.readsOk = diagnostics.readStreamOk
    snapshot.pendingReadOk = diagnostics.pendingReadOk
    snapshot.initialized = Boolean(
      state.listInitialized && state.readsInitialized && diagnostics.readStreamOk && diagnostics.pendingReadOk
    )
    snapshot.diagnostics = {
      hostPid: process.pid,
      bridgeReady: snapshot.bridgeReady,
      clientLastSeenAt,
      lastSelection,
      lastListAt: diagnostics.lastListAt,
      lastReadAt: diagnostics.lastReadAt,
      listErrors: diagnostics.listErrors,
      readErrors: diagnostics.readErrors,
    }
    return snapshot
  }

  function queueOpen(sessionId) {
    commandSeq += 1
    pendingCommand = { seq: commandSeq, sessionId, at: Date.now() }
    return pendingCommand.seq
  }

  function pendingFrame() {
    if (pendingCommand && pendingCommand.seq > lastAckSeq) {
      return { epoch: commandEpoch, seq: pendingCommand.seq, sessionId: pendingCommand.sessionId }
    }
    return { epoch: commandEpoch, seq: lastAckSeq, sessionId: null }
  }

  function startReadFollower() {
    const controller = new AbortController()
    let retryTimer
    const run = async () => {
      while (!controller.signal.aborted) {
        try {
          for await (const frame of ctx.sessionStatus.follow(controller.signal)) {
            if (disposed) return
            if (frame.type === 'baseline') {
              state.reads = new Map(frame.items.map((item) => [item.sessionId, item]))
              state.readsInitialized = true
              diagnostics.readStreamOk = true
            } else if (frame.type === 'changed') {
              state.reads.set(frame.state.sessionId, frame.state)
              diagnostics.readStreamOk = true
            }
            if (resolveReadsReady) {
              resolveReadsReady()
              resolveReadsReady = undefined
            }
            scheduleRefresh(30)
            diagnostics.lastReadAt = Date.now()
            diagnostics.lastReadError = null
          }
          if (!disposed && !controller.signal.aborted) {
            diagnostics.readStreamOk = false
            diagnostics.lastReadError = 'read stream closed'
          }
        } catch (error) {
          if (disposed || controller.signal.aborted) return
          diagnostics.readStreamOk = false
          diagnostics.lastReadError = String(error?.message || error)
          diagnostics.readErrors += 1
          log('warn', `sessionStatus.follow 失败：${diagnostics.lastReadError}`)
        }
        if (controller.signal.aborted || disposed) return
        await new Promise((resolve) => {
          retryTimer = setTimeout(resolve, 1000)
        })
      }
    }
    void run()
    return () => {
      controller.abort()
      if (retryTimer) clearTimeout(retryTimer)
    }
  }

  function stopWidget() {
    stoppingWidget = true
    if (widgetRestartTimer) {
      clearTimeout(widgetRestartTimer)
      widgetRestartTimer = undefined
    }
    const child = widgetChild
    widgetChild = undefined
    if (child && child.exitCode === null) {
      try { child.kill('SIGTERM') } catch {}
      const hardStop = setTimeout(() => {
        try { if (child.exitCode === null) child.kill('SIGKILL') } catch {}
      }, 1500)
      hardStop.unref?.()
    }
  }

  function startWidget() {
    if (disposed || stoppingWidget) return
    if (widgetChild && widgetChild.exitCode === null) return
    if (!existsSync(WIDGET_BIN)) {
      log('error', `找不到挂件程序：${WIDGET_BIN}`)
      return
    }
    let child
    try {
      child = spawn(WIDGET_BIN, [], {
        env: { ...process.env },
        stdio: 'ignore',
      })
    } catch (error) {
      log('error', `启动挂件失败：${String(error?.message || error)}`)
      scheduleWidgetRestart()
      return
    }
    widgetChild = child
    child.unref()
    child.once('error', (error) => {
      log('error', `挂件进程错误：${String(error?.message || error)}`)
    })
    child.once('exit', (code, signal) => {
      if (widgetChild === child) widgetChild = undefined
      if (disposed || stoppingWidget) return
      if (code === 0 && signal === null) {
        log('info', '挂件主动退出；不再自动重启')
        return
      }
      log('warn', `挂件进程退出：code=${code} signal=${signal}`)
      scheduleWidgetRestart()
    })
  }

  function scheduleWidgetRestart() {
    if (disposed || stoppingWidget) return
    if (widgetAttempts >= 12) {
      log('error', '挂件连续退出 12 次，停止自动重启')
      return
    }
    widgetAttempts += 1
    const delay = Math.min(5000, 400 * widgetAttempts)
    widgetRestartTimer = setTimeout(() => {
      widgetRestartTimer = undefined
      startWidget()
    }, delay)
    widgetRestartTimer.unref?.()
  }

  async function hydrateRunningStart(sessionId) {
    const provisional = state.runningSince.get(sessionId)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 6000)
    let settled = false
    let latest = null
    try {
      let beforeSeq
      let pages = 0
      let recordCount = 0
      for (let attempt = 0; attempt < 20 && latest === null; attempt += 1) {
        const page = await ctx.sessionController.events({
          address: { kind: 'session', sessionId },
          maxMessages: 50,
          turnWindow: { minMessages: 1, minTurns: 1 },
          ...(beforeSeq === undefined ? {} : { beforeSeq }),
        }, controller.signal)
        const records = Array.isArray(page?.records) ? page.records : []
        pages += 1
        recordCount += records.length
        for (const record of records) {
          const event = record?.event ?? record
          if (event?.type === 'turn/start' && Number.isFinite(event.time)) latest = event.time
        }
        if (latest !== null || page?.hasMore !== true) break
        const firstSeq = records[0]?.event?.seq
        if (!Number.isInteger(firstSeq) || firstSeq === beforeSeq) break
        beforeSeq = firstSeq
      }
      log('info', `hydrate running start session=${sessionId} pages=${pages} records=${recordCount} latest=${latest ?? '-'}`)
      if (latest !== null) {
        const stillSameRun = provisional !== undefined
          && state.runningSince.get(sessionId) === provisional
          && state.summaries.get(sessionId)?.running === true
        settled = true
        runningStartNeedsHydration.delete(sessionId)
        runningStartRetryAt.delete(sessionId)
        runningStartHydrationAttempts.delete(sessionId)
        if (stillSameRun) {
          state.runningSince.set(sessionId, latest)
          scheduleRefresh(0)
        }
      }
    } catch (error) {
      if (!disposed) log('warn', `hydrate running start ${sessionId} failed: ${String(error?.message || error)}`)
    } finally {
      clearTimeout(timeout)
      if (!settled && provisional !== undefined && state.runningSince.get(sessionId) === provisional && state.summaries.get(sessionId)?.running === true) {
        const attempts = (runningStartHydrationAttempts.get(sessionId) ?? 0) + 1
        runningStartHydrationAttempts.set(sessionId, attempts)
        if (attempts >= 6) {
          runningStartNeedsHydration.delete(sessionId)
          runningStartRetryAt.delete(sessionId)
          log('warn', `hydrate running start ${sessionId} gave up after ${attempts} attempts`)
        } else {
          runningStartRetryAt.set(sessionId, Date.now() + Math.min(30000, 1500 * 2 ** (attempts - 1)))
        }
      } else if (state.summaries.get(sessionId)?.running !== true || state.runningSince.get(sessionId) !== provisional) {
        runningStartNeedsHydration.delete(sessionId)
        runningStartRetryAt.delete(sessionId)
        runningStartHydrationAttempts.delete(sessionId)
      }
    }
  }

  async function hydrateRunningStarts() {
    const tasks = []
    for (const sessionId of [...runningStartNeedsHydration]) {
      if (runningStartHydrationTasks.has(sessionId)) {
        tasks.push(runningStartHydrationTasks.get(sessionId))
        continue
      }
      if (state.summaries.get(sessionId)?.running !== true) {
        runningStartNeedsHydration.delete(sessionId)
        runningStartRetryAt.delete(sessionId)
        runningStartHydrationAttempts.delete(sessionId)
        continue
      }
      if ((runningStartRetryAt.get(sessionId) ?? 0) > Date.now()) continue
      const task = hydrateRunningStart(sessionId).finally(() => {
        runningStartHydrationTasks.delete(sessionId)
      })
      runningStartHydrationTasks.set(sessionId, task)
      tasks.push(task)
    }
    await Promise.allSettled(tasks)
  }

  async function hydrateCompletionTime(sessionId) {
    const record = state.reads.get(sessionId)
    const turn = record?.completedTurn
    if (!Number.isInteger(turn) || turn <= 0) {
      completionTimeNeedsHydration.delete(sessionId)
      return
    }
    const baselineCompletion = state.completionTimes.get(sessionId)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 6000)
    let settled = false
    let found = null
    try {
      let beforeSeq
      let pages = 0
      for (let attempt = 0; attempt < 12 && found === null; attempt += 1) {
        const page = await ctx.sessionController.events({
          address: { kind: 'session', sessionId },
          maxMessages: 20,
          ...(beforeSeq === undefined ? {} : { beforeSeq }),
        }, controller.signal)
        const records = Array.isArray(page?.records) ? page.records : []
        pages += 1
        for (const item of records) {
          const event = item?.event ?? item
          if (event?.type === 'turn/end' && event.data?.turn === turn && Number.isFinite(event.time)) {
            found = event.time
          }
        }
        if (found !== null || page?.hasMore !== true) break
        const firstSeq = records[0]?.event?.seq
        if (!Number.isInteger(firstSeq) || firstSeq === beforeSeq) break
        beforeSeq = firstSeq
      }
      log('info', `hydrate completion session=${sessionId} turn=${turn} pages=${pages} time=${found ?? '-'}`)
      if (found !== null) {
        const stillSameTurn = state.reads.get(sessionId)?.completedTurn === turn
          && state.summaries.get(sessionId)?.running !== true
        const hasNewerKnown = state.completionTimes.get(sessionId) !== baselineCompletion
        settled = true
        completionTimeNeedsHydration.delete(sessionId)
        completionHydrationRetryAt.delete(sessionId)
        completionHydrationAttempts.delete(sessionId)
        completionHydrationFailed.delete(sessionId)
        if (stillSameTurn && !hasNewerKnown) {
          state.completionTimes.set(sessionId, { turn, time: found })
          scheduleRefresh(0)
        }
      }
    } catch (error) {
      if (!disposed) log('warn', `hydrate completion ${sessionId} failed: ${String(error?.message || error)}`)
    } finally {
      clearTimeout(timeout)
      if (!settled && state.reads.get(sessionId)?.completedTurn === turn && state.summaries.get(sessionId)?.running !== true) {
        const attempts = (completionHydrationAttempts.get(sessionId) ?? 0) + 1
        completionHydrationAttempts.set(sessionId, attempts)
        if (attempts >= 5) {
          completionHydrationFailed.set(sessionId, turn)
          completionTimeNeedsHydration.delete(sessionId)
          completionHydrationRetryAt.delete(sessionId)
          log('warn', `hydrate completion ${sessionId} turn=${turn} gave up after ${attempts} attempts`)
        } else {
          completionHydrationRetryAt.set(sessionId, Date.now() + Math.min(30000, 1500 * 2 ** (attempts - 1)))
        }
      } else if (state.reads.get(sessionId)?.completedTurn !== turn || state.summaries.get(sessionId)?.running === true) {
        completionTimeNeedsHydration.delete(sessionId)
        completionHydrationRetryAt.delete(sessionId)
        completionHydrationAttempts.delete(sessionId)
      }
    }
  }

  async function hydrateCompletionTimes() {
    const tasks = []
    for (const sessionId of [...completionTimeNeedsHydration]) {
      if (completionHydrationTasks.has(sessionId)) {
        tasks.push(completionHydrationTasks.get(sessionId))
        continue
      }
      if (state.summaries.get(sessionId)?.running === true) {
        completionTimeNeedsHydration.delete(sessionId)
        completionHydrationRetryAt.delete(sessionId)
        completionHydrationAttempts.delete(sessionId)
        continue
      }
      if ((completionHydrationRetryAt.get(sessionId) ?? 0) > Date.now()) continue
      const task = hydrateCompletionTime(sessionId).finally(() => {
        completionHydrationTasks.delete(sessionId)
      })
      completionHydrationTasks.set(sessionId, task)
      tasks.push(task)
    }
    await Promise.allSettled(tasks)
  }

  async function handleStateRequest(request, response, url) {
    if (!reversibleEquals(request.headers.authorization, bearer)) {
      sendJson(response, 401, { ok: false, error: 'unauthorized' })
      return
    }
    if (request.method === 'GET' || request.method === 'HEAD') {
      if (url.pathname !== '/state') {
        sendJson(response, 404, { ok: false, error: 'not-found' })
        return
      }
      const snapshot = buildSnapshot()
      sendJson(response, 200, { ok: true, ...snapshot })
      return
    }
    if (request.method === 'POST' && url.pathname === '/open') {
      let payload
      try {
        payload = await readJson(request, 4096)
      } catch (error) {
        sendJson(response, error.statusCode || 400, { ok: false, error: error.message })
        return
      }
      const sessionId = typeof payload?.sessionId === 'string' ? payload.sessionId.trim() : ''
      if (!sessionId) {
        sendJson(response, 400, { ok: false, error: 'sessionId required' })
        return
      }
      const snapshot = buildSnapshot()
      const exists = snapshot.sessions.some((item) => item.id === sessionId)
      if (!exists) {
        sendJson(response, 404, { ok: false, error: 'session-not-in-snapshot' })
        return
      }
      const seq = queueOpen(sessionId)
      log('info', `open queued session=${sessionId} seq=${seq}`)
      sendJson(response, 200, { ok: true, seq, sessionId })
      return
    }
    sendJson(response, 404, { ok: false, error: 'not-found' })
  }

  async function startStateServer() {
    stateServer = http.createServer((request, response) => {
      let url
      try {
        url = new URL(request.url || '/', 'http://127.0.0.1')
      } catch {
        sendJson(response, 400, { ok: false, error: 'bad-url' })
        return
      }
      void handleStateRequest(request, response, url).catch((error) => {
        log('error', `state server: ${String(error?.message || error)}`)
        if (!response.headersSent) sendJson(response, 500, { ok: false, error: 'internal' })
        else response.end()
      })
    })
    stateServer.on('clientError', (_error, socket) => socket.destroy())
    await new Promise((resolve, reject) => {
      stateServer.once('error', reject)
      stateServer.listen(0, '127.0.0.1', () => {
        stateServer.off('error', reject)
        resolve()
      })
    })
    statePort = stateServer.address().port
    log('info', `state server listening 127.0.0.1:${statePort}`)
  }

  function writeEndpoint() {
    const value = {
      version: 1,
      port: statePort,
      token,
      hostPid: process.pid,
      profile: process.env.DSH_PROFILE || 'desktop',
      startedAt: Date.now(),
    }
    const temp = `${ENDPOINT_FILE}.${process.pid}.tmp`
    writeFileSync(temp, JSON.stringify(value), { mode: 0o600 })
    chmodSync(temp, 0o600)
    renameSync(temp, ENDPOINT_FILE)
    chmodSync(ENDPOINT_FILE, 0o600)
  }

  function removeOwnEndpoint() {
    try {
      const existing = JSON.parse(readFileSync(ENDPOINT_FILE, 'utf8'))
      if (existing?.token === token) unlinkSync(ENDPOINT_FILE)
    } catch {}
  }

  function registerBridge() {
    return ctx.webServer.register({
      kind: 'exact',
      path: BRIDGE_ROUTE,
      handler: async (request, response, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          sendJson(response, 403, { ok: false, error: 'owner-only' })
          return
        }
        if (request.method === 'GET') {
          clientLastSeenAt = Date.now()
          sendJson(response, 200, pendingFrame())
          return
        }
        if (request.method === 'POST') {
          clientLastSeenAt = Date.now()
          let body
          try {
            body = await readJson(request, 2048)
          } catch (error) {
            sendJson(response, error.statusCode || 400, { ok: false, error: error.message })
            return
          }
          const sameEpoch = body?.epoch === commandEpoch
          if (sameEpoch && Number.isInteger(body?.seq) && body.seq > lastAckSeq) {
            lastAckSeq = body.seq
            if (pendingCommand && pendingCommand.seq <= lastAckSeq) pendingCommand = undefined
            log('info', `client ack seq=${body.seq}`)
          }
          if (sameEpoch && body && Object.prototype.hasOwnProperty.call(body, 'selectedSessionId')) {
            lastSelection = {
              seq: Number.isInteger(body.seq) ? body.seq : null,
              selectedSessionId: typeof body.selectedSessionId === 'string' ? body.selectedSessionId : null,
              at: Date.now(),
            }
          }
          sendJson(response, 200, { ok: true, epoch: commandEpoch, seq: lastAckSeq })
          return
        }
        sendJson(response, 405, { ok: false, error: 'method-not-allowed' })
      },
    })
  }

  const cleanups = []

  cleanups.push(ctx.on('api-session/status', (sessionId, running) => {
    if (typeof sessionId !== 'string') return
    if (running === true) {
      if (!state.runningSince.has(sessionId)) state.runningSince.set(sessionId, Date.now())
    } else {
      state.runningSince.delete(sessionId)
      runningStartNeedsHydration.delete(sessionId)
      runningStartRetryAt.delete(sessionId)
      runningStartHydrationAttempts.delete(sessionId)
    }
    scheduleRefresh()
  }))

  cleanups.push(ctx.on('api-session/added', () => scheduleRefresh()))
  cleanups.push(ctx.on('api-session/activity', (sessionId, updatedAt) => {
    const existing = state.summaries.get(sessionId)
    if (existing && Number.isFinite(updatedAt)) existing.updatedAt = updatedAt
    scheduleRefresh()
  }))
  cleanups.push(ctx.on('api-session/removed', (sessionId) => {
    state.summaries.delete(sessionId)
    state.reads.delete(sessionId)
    state.runningSince.delete(sessionId)
    runningStartNeedsHydration.delete(sessionId)
    runningStartRetryAt.delete(sessionId)
    runningStartHydrationAttempts.delete(sessionId)
    completionTimeNeedsHydration.delete(sessionId)
    completionHydrationFailed.delete(sessionId)
    completionHydrationAttempts.delete(sessionId)
    completionHydrationRetryAt.delete(sessionId)
    state.waitingSince.delete(sessionId)
    state.completionTimes.delete(sessionId)
    scheduleRefresh()
  }))
  cleanups.push(ctx.on('session/event', (session, event) => {
    if (event?.type === 'turn/start') {
      if (Number.isFinite(event.time)) state.runningSince.set(session.id, event.time)
      runningStartNeedsHydration.delete(session.id)
      runningStartRetryAt.delete(session.id)
      runningStartHydrationAttempts.delete(session.id)
      scheduleRefresh(30)
      return
    }
    if (event?.type !== 'turn/end') return
    const turn = event.data?.turn
    if (!Number.isInteger(turn)) return
    state.completionTimes.set(session.id, {
      turn,
      time: Number.isFinite(event.time) ? event.time : Date.now(),
    })
    scheduleRefresh(30)
  }))

  ctx.effect(() => {
    stoppingWidget = false
    const stopReads = startReadFollower()
    const releaseBridge = registerBridge()
    const interval = setInterval(() => scheduleRefresh(0), 5000)
    let cancelled = false

    void (async () => {
      try {
        await Promise.race([
          readsReady,
          new Promise((resolve) => { const timer = setTimeout(resolve, 2500); timer.unref?.() }),
        ])
        if (cancelled || disposed) return
        await refreshList()
        if (cancelled || disposed) return
        await hydrateRunningStarts()
        await hydrateCompletionTimes()
        if (cancelled || disposed) return
        await startStateServer()
        if (cancelled || disposed) return
        writeEndpoint()
        startWidget()
        pollTimer = setInterval(() => scheduleRefresh(0), 1000)
        log('info', `plugin active; list=${state.summaries.size} reads=${state.reads.size}`)
      } catch (error) {
        log('error', `启动失败：${String(error?.stack || error)}`)
      }
    })()

    return () => {
      cancelled = true
      disposed = true
      stopReads()
      releaseBridge?.()
      clearInterval(interval)
      if (pollTimer) clearInterval(pollTimer)
      if (refreshTimer) clearTimeout(refreshTimer)
      removeOwnEndpoint()
      stopWidget()
      try { stateServer?.close() } catch {}
      for (const dispose of cleanups) {
        try { dispose?.() } catch {}
      }
    }
  }, 'dsh-desk-widget: host state and widget lifecycle')
}
