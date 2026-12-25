import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, utimesSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  USAGE_CACHE_VERSION, createEmptyUsageCache, normalizeUsageCache, usageRecordMatches, liveCursorOf,
  resetUsageCacheForInstance,
} from '../lib/usage.js'
import { describeSkill, usageCallsFromSummary, sessionTitleOf } from '../lib/data.js'

const call = { turn: 1, skill: 'nextjs', via: 'auto', at: 100, outcome: 'verified' }

test('usage cache: malformed rows are dropped, valid compact rows survive a round trip', () => {
  assert.deepEqual(normalizeUsageCache(null), createEmptyUsageCache())
  assert.deepEqual(normalizeUsageCache({ version: 0, sessions: { a: { calls: [call] } } }), createEmptyUsageCache())
  const cache = normalizeUsageCache({
    version: USAGE_CACHE_VERSION,
    instance: 'persistence-A',
    sessions: {
      good: { seq: 12, revision: 'rev-1', title: 'T', createdAt: 1000, calls: [call] },
      badCall: { seq: 1, revision: 'r', calls: [{ ...call, via: 'unknown' }] },
      noCalls: { seq: 2, revision: 'r' },
    },
  })
  assert.deepEqual(Object.keys(cache.sessions), ['good'])
  assert.deepEqual(cache.sessions.good.calls, [call])
  assert.equal(cache.sessions.good.seq, 12)
  assert.equal(cache.sessions.good.revision, 'rev-1')
  assert.equal(cache.instance, 'persistence-A')
})

test('usage cache: a record matches its live cursor or its persistence revision', () => {
  const record = { seq: 12, revision: 'rev-1', calls: [] }
  assert.equal(usageRecordMatches(record, { seq: 12 }), true)
  assert.equal(usageRecordMatches(record, { seq: 13 }), false)
  assert.equal(usageRecordMatches(record, { seq: 13, revision: 'rev-1' }), false)
  assert.equal(usageRecordMatches(record, { seq: 12, revision: 'rev-2' }), true)
  assert.equal(usageRecordMatches(record, { revision: 'rev-1' }), true)
  assert.equal(usageRecordMatches(record, { revision: 'rev-2' }), false)
  assert.equal(usageRecordMatches(record, {}), false)
  assert.equal(usageRecordMatches(null, { seq: 12 }), false)
})

test('live session.seq is one past the inclusive observation cursor', () => {
  assert.equal(liveCursorOf(0), -1)
  assert.equal(liveCursorOf(1), 0)
  assert.equal(liveCursorOf(1408), 1407)
  assert.equal(liveCursorOf(undefined), null)
})

test('usage cache resets its revision-witnessed rows when the persistence instance changes', () => {
  const cache = normalizeUsageCache({
    version: USAGE_CACHE_VERSION, instance: 'persistence-A',
    sessions: { s1: { seq: 1, revision: 'rev-1', calls: [call] } },
  })
  assert.equal(resetUsageCacheForInstance(cache, 'persistence-A'), false)
  assert.deepEqual(Object.keys(cache.sessions), ['s1'])
  assert.equal(resetUsageCacheForInstance(cache, 'persistence-B'), true)
  assert.deepEqual(cache.sessions, {})
  assert.equal(cache.instance, 'persistence-B')
})

test('usageCallsFromSummary keeps only the compact per-turn skill facts', () => {
  const summary = { turns: [
    { turn: 1, outcome: 'verified', skills: [{ name: 'nextjs', via: 'auto', at: 100 }] },
    { turn: 2, outcome: 'not-used', skills: [] },
    { turn: 3, outcome: 'failed', skills: [{ name: 'tdd', via: 'manual', at: 200 }] },
  ] }
  assert.deepEqual(usageCallsFromSummary(summary), [
    { turn: 1, skill: 'nextjs', via: 'auto', at: 100, outcome: 'verified' },
    { turn: 3, skill: 'tdd', via: 'manual', at: 200, outcome: 'failed' },
  ])
})

test('sessionTitleOf takes the latest logged title from the same event cut', () => {
  assert.equal(sessionTitleOf([]), '')
  assert.equal(sessionTitleOf([
    { type: 'session/title', data: { title: '旧标题' } },
    { type: 'turn/start', data: {} },
    { type: 'session/title', data: { title: '新标题' } },
  ]), '新标题')
  assert.equal(sessionTitleOf([{ type: 'session/title', data: { title: 5 } }]), '')
})

test('describeSkill reuses a stat-matching file cache and rereads on mtime/size change', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-record-describe-'))
  try {
    const path = join(dir, 'SKILL.md')
    writeFileSync(path, 'one\ntwo')
    const cache = new Map()
    const first = await describeSkill({ name: 'x', path }, cache)
    assert.equal(first.chars, 7)
    assert.equal(first.lines, 2)
    assert.equal(cache.size, 1)

    // Make the cached values distinguishable from the bytes on disk: a stat
    // hit must return the cached values and not silently re-read the file.
    const cachedEntry = cache.get(path)
    cachedEntry.chars = 42
    cachedEntry.lines = 9
    cachedEntry.hash = 'cached-hash'
    cachedEntry.body = 'cached-only'
    const same = await describeSkill({ name: 'x', path }, cache)
    assert.equal(same.chars, 42)
    assert.equal(same.lines, 9)
    assert.equal(same.hash, 'cached-hash')
    assert.equal(same.body, 'cached-only')
    Object.assign(cachedEntry, { chars: first.chars, lines: first.lines, hash: first.hash, body: first.body })

    writeFileSync(path, 'one\ntwo\nthree')
    utimesSync(path, new Date(Date.now() + 2000), new Date(Date.now() + 2000))
    const changed = await describeSkill({ name: 'x', path }, cache)
    assert.equal(changed.chars, 13)
    assert.equal(changed.lines, 3)
    assert.notEqual(changed.hash, first.hash)
    assert.equal(changed.body, 'one\ntwo\nthree')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
