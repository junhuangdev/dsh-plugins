import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const FORBIDDEN = ['.credentials', '.env', '.pem', '.key', 'id_rsa', 'id_ed25519', '.netrc']
const MAX_LISTED = 20

const IGNORE = [
  'node_modules/',
  '.plugin-manager/',
  '.dsh-sync/',
  'cache/',
  'sessions/',
  'storages/',
  '*.log',
  '.DS_Store',
  '*.bak',
  '*.bak-*',
  '*.orig',
  '*.rej',
  '*.tmp',
  'cua-application-*.lock',
  '.credentials.yaml',
  '.credentials.yml',
  '.env',
  '.env.*',
  '*.key',
  '*.pem',
  'id_rsa',
  'id_ed25519',
  '.netrc',
]

function run(dir, args, timeout = 120000) {
  return new Promise(resolve => {
    const child = spawn('git', args, { cwd: dir, env: process.env, timeout })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', chunk => { stdout += chunk })
    child.stderr.on('data', chunk => { stderr += chunk })
    child.on('error', error => resolve({ code: -1, stdout, stderr: error.message }))
    child.on('close', code => resolve({ code, stdout, stderr }))
  })
}

function lines(text) {
  return text.split('\n').map(line => line.trim()).filter(Boolean)
}

function forbidden(paths) {
  return paths.filter(path => FORBIDDEN.some(pattern => path.toLowerCase().includes(pattern)))
}

// A remote URL is persisted into cordis.patch.yml (tracked by this very sync).
// Never allow credentials-like userinfo or common token forms in it.
export function remoteContainsCredentials(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return false
  if (/(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{20,})/.test(raw)) return true
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw)
      if (parsed.password) return true
      if (parsed.username && /^(https?|git|ftp):$/i.test(parsed.protocol)) return true
      for (const key of parsed.searchParams.keys()) if (/token|password|passwd|secret|api[_-]?key/i.test(key)) return true
      return false
    } catch {
      return false
    }
  }
  return false
}

async function aheadBehind(dir, branch) {
  const counts = await run(dir, ['rev-list', '--left-right', '--count', `origin/${branch}...HEAD`])
  if (counts.code !== 0) return null
  const parts = lines(counts.stdout).join(' ').split(/\s+/).map(Number)
  return { behind: parts[0] || 0, ahead: parts[1] || 0 }
}

export function isRepo(dir) {
  return existsSync(join(dir, '.git'))
}

export async function ensureRepo(dir) {
  if (!isRepo(dir)) {
    const init = await run(dir, ['init', '-b', 'main'])
    if (init.code !== 0) return { ok: false, code: 'init-failed', reason: init.stderr.trim() }
  }
  const ignorePath = join(dir, '.gitignore')
  const existing = existsSync(ignorePath) ? await readFile(ignorePath, 'utf8') : ''
  const present = new Set(existing.split('\n').map(line => line.trim()).filter(Boolean))
  const missing = IGNORE.filter(pattern => !present.has(pattern))
  if (!existsSync(ignorePath) || missing.length > 0) {
    const base = existing.replace(/\s*$/, '')
    await writeFile(ignorePath, `${base ? `${base}\n` : ''}${missing.join('\n')}\n`)
  }
  return { ok: true }
}

async function ensureOrigin(dir, target) {
  const current = await run(dir, ['remote', 'get-url', 'origin'])
  if (current.code !== 0 || current.stdout.trim() === '') {
    const added = await run(dir, ['remote', 'add', 'origin', target])
    return added.code === 0 ? { ok: true } : { ok: false, code: 'remote-failed', reason: added.stderr.trim() }
  }
  if (current.stdout.trim() !== target) {
    const changed = await run(dir, ['remote', 'set-url', 'origin', target])
    return changed.code === 0 ? { ok: true } : { ok: false, code: 'remote-failed', reason: changed.stderr.trim() }
  }
  return { ok: true }
}

export async function inspectRepo(dir, { remote, branch }) {
  if (!isRepo(dir)) {
    return { ok: false, code: 'no-repo', reason: `No Git repository at ${dir}.` }
  }
  const configured = (remote || '').trim()
  const status = await run(dir, ['status', '--porcelain'])
  const changes = lines(status.stdout)
  const originResult = await run(dir, ['remote', 'get-url', 'origin'])
  const origin = originResult.code === 0 ? originResult.stdout.trim() : ''
  const headResult = await run(dir, ['log', '-1', '--format=%cI%n%h%n%s'])
  const head = headResult.code === 0 ? headResult.stdout.trim().split('\n') : []
  const upstream = await run(dir, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'])
  const hasUpstream = upstream.code === 0 && upstream.stdout.trim() !== ''
  let ahead = 0
  let behind = 0
  let aheadBehindKnown = false
  if (hasUpstream) {
    const counts = await aheadBehind(dir, branch || 'main')
    if (counts) {
      ahead = counts.ahead
      behind = counts.behind
      aheadBehindKnown = true
    }
  }
  return {
    ok: true,
    digest: {
      dir,
      repo: true,
      remote: configured || origin,
      origin,
      branch: branch || 'main',
      upstream: hasUpstream ? upstream.stdout.trim() : null,
      dirty: changes.length,
      changes: changes.slice(0, MAX_LISTED),
      truncated: changes.length > MAX_LISTED,
      ahead,
      behind,
      aheadBehindKnown,
      lastCommit: head.length >= 3
        ? { at: head[0], hash: head[1], subject: head.slice(2).join('\n') }
        : head.length === 2
          ? { at: head[0], hash: null, subject: head[1] }
          : null,
      forbidden: forbidden(changes.map(line => line.replace(/^[A-Z?]{1,2}\s+/, ''))),
    },
  }
}

export async function pushChanges(dir, { remote, branch, message }) {
  const target = (remote || '').trim()
  if (!target) return { ok: false, code: 'no-remote', reason: 'No remote repository configured yet.' }
  if (remoteContainsCredentials(target)) {
    return { ok: false, code: 'remote-credentials', reason: 'The remote URL contains credentials. Use SSH or a Git credential helper instead.' }
  }
  const prepared = await ensureRepo(dir)
  if (!prepared.ok) return prepared
  if (existsSync(join(dir, '.git', 'index.lock'))) {
    return { ok: false, code: 'git-busy', reason: 'Another Git process holds the profile repository.' }
  }
  const wired = await ensureOrigin(dir, target)
  if (!wired.ok) return wired
  const name = branch || 'main'
  const fetched = await run(dir, ['fetch', 'origin', name])
  if (fetched.code === 0) {
    const counts = await aheadBehind(dir, name)
    if (counts !== null && counts.behind > 0) {
      const base = await run(dir, ['merge-base', 'HEAD', `origin/${name}`])
      if (base.code !== 0) {
        return { ok: false, code: 'unrelated-history', reason: `origin/${name} shares no history with this checkout; clone it instead of initializing a new repository.` }
      }
      return {
        ok: false,
        code: 'remote-ahead',
        behind: counts.behind,
        reason: `origin/${name} has ${counts.behind} commit(s) this checkout does not have; syncing only pushes.`,
      }
    }
  }
  const before = await run(dir, ['status', '--porcelain'])
  const dirty = lines(before.stdout)
  if (dirty.length > 0) {
    const added = await run(dir, ['add', '-A'])
    if (added.code !== 0) return { ok: false, code: 'add-failed', reason: added.stderr.trim() }
    const staged = await run(dir, ['diff', '--cached', '--name-only'])
    const stagedPaths = lines(staged.stdout)
    const blocked = forbidden(stagedPaths)
    if (blocked.length > 0) {
      await run(dir, ['reset'])
      return { ok: false, code: 'blocked-path', reason: `Refused to commit sensitive paths: ${blocked.join(', ')}` }
    }
    const committed = await run(dir, ['commit', '-m', message || 'sync'])
    if (committed.code !== 0) return { ok: false, code: 'commit-failed', reason: committed.stderr.trim() }
  }
  const pushed = await run(dir, ['push', '-u', 'origin', `HEAD:${name}`])
  if (pushed.code !== 0) return { ok: false, code: 'push-failed', reason: pushed.stderr.trim() }
  // A push that exits 0 is not proof the remote holds our commit: hooks, mirrors
  // and force-pushes elsewhere can all leave the branch pointing at something else.
  const local = await run(dir, ['rev-parse', 'HEAD'])
  const localSha = local.stdout.trim()
  const remoteRef = await run(dir, ['ls-remote', 'origin', `refs/heads/${name}`])
  const remoteSha = lines(remoteRef.stdout)[0]?.split(/\s+/)[0] ?? ''
  if (remoteRef.code !== 0 || remoteSha === '') {
    return { ok: false, code: 'verify-failed', reason: `Could not read origin/${name} after push.`, localSha }
  }
  if (remoteSha !== localSha) {
    return {
      ok: false,
      code: 'sha-mismatch',
      reason: `origin/${name} is ${remoteSha.slice(0, 8)} but local HEAD is ${localSha.slice(0, 8)}.`,
      localSha,
      remoteSha,
    }
  }
  return { ok: true, committed: dirty.length > 0, pushed: true, sha: localSha, remoteSha }
}

export async function fetchChanges(dir, { remote, branch }) {
  if (!isRepo(dir)) return { ok: false, code: 'no-repo', reason: `No Git repository at ${dir}.` }
  const name = branch || 'main'
  const originResult = await run(dir, ['remote', 'get-url', 'origin'])
  const origin = originResult.code === 0 ? originResult.stdout.trim() : ''
  const target = (remote || '').trim() || origin
  if (target === '') {
    return { ok: false, code: 'no-remote', reason: 'No remote repository configured yet.' }
  }
  if (remoteContainsCredentials(target)) {
    return { ok: false, code: 'remote-credentials', reason: 'The remote URL contains credentials. Use SSH or a Git credential helper instead.' }
  }
  const wired = await ensureOrigin(dir, target)
  if (!wired.ok) return wired
  const fetched = await run(dir, ['fetch', 'origin', name])
  if (fetched.code !== 0) return { ok: false, code: 'fetch-failed', reason: fetched.stderr.trim() }
  const counts = await aheadBehind(dir, name)
  const diff = await run(dir, ['diff', '--name-status', `HEAD...origin/${name}`])
  const files = lines(diff.stdout).slice(0, MAX_LISTED)
  return {
    ok: true,
    incoming: counts?.behind ?? 0,
    outgoing: counts?.ahead ?? 0,
    files,
    applied: false,
  }
}
