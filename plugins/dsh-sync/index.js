import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir, hostname } from 'node:os'
import { dirname, join } from 'node:path'
import { ensureRepo, fetchChanges, inspectRepo, pushChanges, remoteContainsCredentials } from './lib/git.js'

export const name = 'dsh-sync'
export const inject = ['profileContext', 'webServer', 'connection']

const DEFAULTS = {
  mode: 'manual',
  remote: '',
  branch: 'main',
  intervalMs: 1800000,
  commitPrefix: 'sync',
}

const MIN_INTERVAL_MS = 60000
const FAILURE_ALERT_THRESHOLD = 3
const STARTUP_CATCH_UP_MS = 60000

const STATUS_ROUTE = '/dsh-sync/status'
const PUSH_ROUTE = '/dsh-sync/push'
const FETCH_ROUTE = '/dsh-sync/fetch'
const CONFIG_ROUTE = '/dsh-sync/config'

function normalizeConfig(raw) {
  const input = raw ?? {}
  const config = { ...DEFAULTS, ...input }
  const legacyMode = config.autoPush === false ? 'manual' : 'auto'
  config.mode = config.mode === 'auto' || config.mode === 'manual' ? config.mode : legacyMode
  // `intervalMs` supersedes the old change-debounce `debounceMs`/`pushDelayMs`.
  const requested = input.intervalMs ?? input.debounceMs ?? input.pushDelayMs
  const interval = Number(requested)
  config.intervalMs = requested !== undefined && Number.isFinite(interval) && interval > 0
    ? Math.max(MIN_INTERVAL_MS, interval)
    : DEFAULTS.intervalMs
  // Kept in the public status payload so older client builds keep working.
  config.debounceMs = config.intervalMs
  config.remote = typeof config.remote === 'string' ? config.remote.trim() : ''
  config.branch = typeof config.branch === 'string' && config.branch.trim() ? config.branch.trim() : DEFAULTS.branch
  config.commitPrefix = typeof config.commitPrefix === 'string' && config.commitPrefix.trim() ? config.commitPrefix.trim() : DEFAULTS.commitPrefix
  return config
}

async function readState(path, device) {
  try {
    const stored = JSON.parse(await readFile(path, 'utf8'))
    return { lastPushAt: null, lastError: null, failures: 0, lastVerifiedSha: null, device, ...stored }
  } catch {
    return { lastPushAt: null, lastError: null, failures: 0, lastVerifiedSha: null, device }
  }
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

function admitOwner(peer, response) {
  if (peer?.principal?.kind !== 'owner') {
    sendJson(response, 403, { ok: false, code: 'not-owner' })
    return false
  }
  return true
}

function readJson(request, limit = 8192) {
  return new Promise((resolve, reject) => {
    let body = ''
    request.setEncoding('utf8')
    request.on('data', chunk => {
      body += chunk
      if (body.length > limit) {
        reject(new Error('body-too-large'))
        request.destroy()
      }
    })
    request.on('end', () => {
      if (body.trim() === '') {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(body))
      } catch {
        reject(new Error('invalid-json'))
      }
    })
    request.on('error', reject)
  })
}

export async function apply(ctx, rawConfig) {
  const config = normalizeConfig(rawConfig)
  const dir = ctx.profileContext.dir
  const statePath = join(dir, '.dsh-sync', 'state.json')
  const state = await readState(statePath, hostname())

  const persist = async () => {
    try {
      await mkdir(join(dir, '.dsh-sync'), { recursive: true })
      await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`)
    } catch {}
  }

  let running = false
  let nextAutoAt = null
  const alertPath = join(homedir(), 'Library', 'Logs', 'dsh-backup', 'dsh-sync-alert.txt')

  // Silent failure is what cost two days of work: a push that keeps failing looks
  // exactly like a push with nothing to do. Surface it after N consecutive misses.
  const writeAlert = async (result) => {
    try {
      await mkdir(dirname(alertPath), { recursive: true })
      await writeFile(
        alertPath,
        `${new Date().toISOString()} 连续 ${state.failures} 次同步失败\ncode: ${result.code}\nreason: ${result.reason}\n`,
      )
    } catch {}
  }

  const clearAlert = async () => {
    try {
      await rm(alertPath, { force: true })
    } catch {}
  }

  const status = async () => {
    try {
      const result = await inspectRepo(dir, config)
      const common = {
        mode: config.mode,
        remote: config.remote,
        branch: config.branch,
        intervalMs: config.intervalMs,
        debounceMs: config.intervalMs,
        lastPushAt: state.lastPushAt,
        lastError: state.lastError,
        lastErrorCode: state.lastErrorCode ?? null,
        failures: state.failures ?? 0,
        lastVerifiedSha: state.lastVerifiedSha ?? null,
        nextAutoAt: nextAutoAt === null ? null : new Date(nextAutoAt).toISOString(),
        device: state.device,
        tools: state.tools ?? null,
      }
      if (!result.ok) return { ok: false, ...common, ...result }
      return {
        ok: true,
        ...common,
        ...result.digest,
        changes: result.digest.changes,
      }
    } catch (error) {
      return { ok: false, code: 'status-failed', reason: String(error?.message ?? error) }
    }
  }

  const push = async (message) => {
    if (running) return { ok: false, code: 'busy', reason: 'A push is already running.' }
    running = true
    const recordFailure = async result => {
      const code = result?.code || 'push-failed'
      const reason = (typeof result?.reason === 'string' && result.reason.trim()) || code
      state.lastError = reason
      state.lastErrorCode = code
      state.failures = (state.failures ?? 0) + 1
      await persist()
      if (state.failures >= FAILURE_ALERT_THRESHOLD) await writeAlert({ ...result, code, reason })
    }
    try {
      const result = await pushChanges(dir, {
        remote: config.remote,
        branch: config.branch,
        message: message || `${config.commitPrefix}: ${state.device} ${new Date().toISOString()}`,
      })
      if (result.ok) {
        // A successful sync with nothing to push still counts as a sync.
        state.lastPushAt = new Date().toISOString()
        state.lastError = null
        state.lastErrorCode = null
        state.failures = 0
        state.lastVerifiedSha = result.sha ?? null
        await persist()
        await clearAlert()
      } else {
        await recordFailure(result)
      }
      return result
    } catch (error) {
      const result = { ok: false, code: 'push-crashed', reason: String(error?.message ?? error) }
      await recordFailure(result)
      return result
    } finally {
      running = false
    }
  }

  ctx.effect(() => {
    if (config.mode !== 'auto' || !config.remote) {
      nextAutoAt = null
      return () => { nextAutoAt = null }
    }
    nextAutoAt = Date.now() + config.intervalMs
    // Catch-up on startup: push anything left over from the previous session
    // instead of waiting a full interval.
    const kick = setTimeout(() => {
      push().catch(() => {})
    }, STARTUP_CATCH_UP_MS)
    kick.unref?.()
    const tick = setInterval(() => {
      nextAutoAt = Date.now() + config.intervalMs
      push().catch(() => {})
    }, config.intervalMs)
    tick.unref?.()
    return () => {
      clearTimeout(kick)
      clearInterval(tick)
      nextAutoAt = null
    }
  })

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATUS_ROUTE,
    handler: (request, response, peer) => {
      if (!admitOwner(peer, response)) return
      if (request.method !== 'GET') {
        sendJson(response, 405, { ok: false, code: 'method-not-allowed' })
        return
      }
      status()
        .then(value => sendJson(response, 200, value))
        .catch(() => sendJson(response, 500, { ok: false, code: 'status-failed' }))
    },
  }), 'dsh-sync: status route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: PUSH_ROUTE,
    handler: (request, response, peer) => {
      if (!admitOwner(peer, response)) return
      if (request.method !== 'POST') {
        sendJson(response, 405, { ok: false, code: 'method-not-allowed' })
        return
      }
      request.resume()
      push()
        .then(value => sendJson(response, 200, value))
        .catch(() => sendJson(response, 500, { ok: false, code: 'push-failed' }))
    },
  }), 'dsh-sync: push route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: FETCH_ROUTE,
    handler: (request, response, peer) => {
      if (!admitOwner(peer, response)) return
      if (request.method !== 'POST') {
        sendJson(response, 405, { ok: false, code: 'method-not-allowed' })
        return
      }
      request.resume()
      fetchChanges(dir, config)
        .then(value => sendJson(response, 200, value))
        .catch(() => sendJson(response, 500, { ok: false, code: 'fetch-failed' }))
    },
  }), 'dsh-sync: fetch route')

  const changeConfig = async (patch) => {
    const entry = ctx.fiber.entry
    const editor = ctx.get('configEditor')
    if (entry === undefined || editor === undefined) {
      return { ok: false, code: 'config-locked', reason: 'This profile cannot save plugin configuration.' }
    }
    const next = {}
    if (patch.mode === 'manual' || patch.mode === 'auto') next.mode = patch.mode
    if (typeof patch.remote === 'string') {
      const remote = patch.remote.trim()
      if (remoteContainsCredentials(remote)) {
        return { ok: false, code: 'remote-credentials', reason: 'The remote URL contains credentials. Use SSH or a Git credential helper instead.' }
      }
      next.remote = remote
    }
    if (typeof patch.branch === 'string' && patch.branch.trim() !== '') next.branch = patch.branch.trim()
    const interval = Number(patch.intervalMs ?? patch.debounceMs)
    if (Number.isFinite(interval) && interval > 0) next.intervalMs = Math.max(MIN_INTERVAL_MS, interval)
    try {
      await editor.edit(entry, current => ({ ...current, ...next }))
      return { ok: true, saved: next }
    } catch (error) {
      return { ok: false, code: 'config-rejected', reason: String(error?.message ?? error) }
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: CONFIG_ROUTE,
    handler: (request, response, peer) => {
      if (!admitOwner(peer, response)) return
      if (request.method !== 'POST') {
        sendJson(response, 405, { ok: false, code: 'method-not-allowed' })
        return
      }
      readJson(request)
        .then(patch => changeConfig(patch))
        .then(value => sendJson(response, 200, value))
        .catch(() => sendJson(response, 400, { ok: false, code: 'invalid-request' }))
    },
  }), 'dsh-sync: config route')

  const tools = ctx.get('tools')
  if (tools !== undefined) {
    let defineTool
    let toolError = null
    try {
      ;({ defineTool } = await import('@deepseek-ai/dsh-tools'))
    } catch (error) {
      toolError = String(error?.message ?? error)
    }
    state.tools = typeof defineTool === 'function' ? 'registered' : 'unavailable'
    state.toolError = toolError
    await persist()
    if (typeof defineTool === 'function') {
      tools.register(defineTool({
        name: 'profile_sync',
        description: 'Inspect or operate the Git synchronization of this DSH profile, which carries installed plugin sources, the profile manifest, and the user configuration layer. Use status first; push commits and uploads local changes; fetch reports incoming remote changes without applying them, since applying a pulled profile is done by restarting DSH from the prepared checkout.',
        parameters: {
          action: { type: 'string', required: true, description: 'One of status, push, fetch, remote.' },
          url: { type: 'string', description: 'Git repository URL. Required by action=remote.' },
          message: { type: 'string', description: 'Commit message for action=push.' },
        },
        output: {
          schema: { type: 'string' },
          render: (_args, value) => [{ type: 'text', text: value }],
        },
        async execute(args) {
          switch (args.action) {
            case 'status':
              return JSON.stringify(await status(), null, 2)
            case 'push':
              return JSON.stringify(await push(args.message), null, 2)
            case 'fetch':
              try {
                return JSON.stringify(await fetchChanges(dir, config), null, 2)
              } catch (error) {
                return JSON.stringify({ ok: false, code: 'fetch-failed', reason: String(error?.message ?? error) }, null, 2)
              }
            case 'remote': {
              if (!args.url) return JSON.stringify({ ok: false, code: 'missing-url' }, null, 2)
              return JSON.stringify(await changeConfig({ remote: args.url }), null, 2)
            }
            default:
              return JSON.stringify({ ok: false, code: 'unknown-action', reason: 'Use status, push, fetch, or remote.' }, null, 2)
          }
        },
      }))
    }
  }

}
