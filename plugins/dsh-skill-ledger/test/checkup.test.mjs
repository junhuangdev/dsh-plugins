import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../scripts/checkup.mjs', import.meta.url))

test('checkup CLI writes a record read back by the ledger', () => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-checkup-'))
  const file = join(dir, 'checkups.json')
  const env = { ...process.env, SKILL_RECORD_CHECKUP_PATH: file }
  execFileSync(process.execPath, [script, 'add', '--skill', 'nextjs', '--kind', 'upgrade', '--summary', 'test summary', '--basis', 'one basis', '--source', 'Docs|https://example.org/docs', '--session-id', 's1', '--session-title', 'a session', '--checked-at', '1798107000000'], { env })
  const data = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(data.version, 1)
  assert.equal(data.items.length, 1)
  assert.equal(data.items[0].skill, 'nextjs')
  assert.equal(data.items[0].kind, 'upgrade')
  assert.deepEqual(data.items[0].basis, ['one basis'])
  assert.deepEqual(data.items[0].sources, [{ label: 'Docs', url: 'https://example.org/docs' }])
  assert.equal(data.items[0].checkedAt, 1798107000000)
  assert.equal(data.items[0].sessionTitle, 'a session')
})

test('checkup CLI rejects an unknown kind', () => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-checkup-'))
  const env = { ...process.env, SKILL_RECORD_CHECKUP_PATH: join(dir, 'checkups.json') }
  assert.throws(() => execFileSync(process.execPath, [script, 'add', '--skill', 'nextjs', '--kind', 'maybe', '--summary', 'x'], { env, stdio: 'ignore' }))
})
