// Public smoke checks for the open-source dsh-sync package.
// The full 0.3.1 browser console verification lives with the DSH profile evidence.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { remoteContainsCredentials } from '../lib/git.js'

test('rejects credential-like remote URLs without false positives on normal Git forms', () => {
  assert.equal(remoteContainsCredentials('https://user:pass@github.com/me/repo.git'), true)
  assert.equal(remoteContainsCredentials('https://ghp_' + 'a'.repeat(24) + '@github.com/me/repo.git'), true)
  assert.equal(remoteContainsCredentials('https://github.com/me/repo.git?token=abc'), true)
  assert.equal(remoteContainsCredentials('https://github.com/me/repo.git?api_key=abc'), true)
  assert.equal(remoteContainsCredentials(''), false)
  assert.equal(remoteContainsCredentials('https://github.com/me/repo.git'), false)
  assert.equal(remoteContainsCredentials('git@github.com:me/repo.git'), false)
  assert.equal(remoteContainsCredentials('ssh://git@github.com/me/repo.git'), false)
})

test('public package identifies itself and points at the collection repository', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(pkg.name, 'dsh-sync')
  assert.equal(pkg.version, '0.3.1')
  assert.equal(pkg.license, 'MIT')
  assert.equal(pkg.repository.directory, 'plugins/dsh-sync')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  const host = await readFile(new URL('../index.js', import.meta.url), 'utf8')
  const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  assert.match(host, /export const name = 'dsh-sync'/)
  assert.match(client, /id: 'dsh-sync'/)
  assert.doesNotMatch(client, /@dsh-local\/dsh-sync/)
})
