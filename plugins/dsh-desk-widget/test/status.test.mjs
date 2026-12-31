import test from 'node:test'
import assert from 'node:assert/strict'
import { deriveSnapshot, STATUS_ORDER } from '../lib/status.js'

const summary = (id, extra = {}) => ({
  sessionId: id,
  updatedAt: 1_000,
  running: false,
  blank: false,
  projections: { kind: 'sequenced', asOfSeq: 10, values: { title: `会话 ${id}` } },
  ...extra,
})

const read = (id, extra = {}) => ({ sessionId: id, completedTurn: 0, failed: false, readTurn: 0, manualUnread: false, ...extra })

test('no sessions means idle empty state', () => {
  const snap = deriveSnapshot({ now: 42 })
  assert.equal(snap.mood, 'idle')
  assert.equal(snap.headline, '空闲')
  assert.equal(snap.attention, 0)
  assert.deepEqual(snap.counts, { waiting: 0, blocked: 0, ready: 0, running: 0, seen: 0 })
  assert.deepEqual(snap.sessions, [])
  assert.equal(snap.generatedAt, 42)
  assert.equal(snap.bridgeReady, false)
})

test('five states come from the same DSH reading records', () => {
  const summaries = [
    summary('waited', { running: true, updatedAt: 300 }),
    summary('failed'),
    summary('fresh'),
    summary('working', { running: true, updatedAt: 800 }),
    summary('old'),
  ]
  const reads = new Map([
    ['waited', read('waited', { completedTurn: 3, failed: false })],
    ['failed', read('failed', { completedTurn: 1, failed: true })],
    ['fresh', read('fresh', { completedTurn: 2, failed: false })],
    ['old', read('old', { completedTurn: 4, failed: false, readTurn: 4 })],
  ])
  const pendingBySession = new Map([['waited', ['approval']]])
  const completionTimes = new Map([
    ['waited', { turn: 3, time: 4_000 }],
    ['failed', { turn: 1, time: 3_000 }],
    ['fresh', { turn: 2, time: 5_000 }],
  ])
  const runningSince = new Map([['working', 1_500]])
  const waitingSince = new Map([['waited', 2_500]])
  const snap = deriveSnapshot({ summaries, reads, pendingBySession, completionTimes, runningSince, waitingSince, now: 6_000 })

  assert.deepEqual(snap.counts, { waiting: 1, blocked: 1, ready: 1, running: 1, seen: 1 })
  assert.equal(snap.mood, 'waiting')
  assert.equal(snap.headline, '1 个等你确认')
  assert.equal(snap.attention, 3)
  assert.deepEqual(snap.sessions.map((item) => item.id), ['waited', 'failed', 'fresh', 'working', 'old'])
  const byId = Object.fromEntries(snap.sessions.map((item) => [item.id, item]))
  assert.deepEqual(byId.waited.pending, ['approval'])
  assert.equal(byId.waited.status, 'waiting')
  assert.equal(byId.waited.since, 2_500)
  assert.equal(byId.failed.status, 'blocked')
  assert.equal(byId.failed.failed, true)
  assert.equal(byId.failed.since, 3_000)
  assert.equal(byId.fresh.status, 'ready')
  assert.equal(byId.fresh.since, 5_000)
  assert.equal(byId.working.status, 'running')
  assert.equal(byId.working.since, 1_500)
  assert.equal(byId.old.status, 'seen')
  assert.equal(byId.old.since, 1_000)
  assert.equal(byId.fresh.unread, true)
  assert.equal(byId.old.unread, false)
  assert.equal(snap.sessions[0].status, STATUS_ORDER[0])
})

test('main state falls through priority order when the top group is empty', () => {
  const base = {
    summaries: [summary('b'), summary('c'), summary('r', { running: true }), summary('c2', { running: true })],
    reads: new Map([
      ['b', read('b', { completedTurn: 1, failed: true })],
      ['c', read('c', { completedTurn: 1 })],
    ]),
  }
  assert.equal(deriveSnapshot(base).mood, 'blocked')
  assert.equal(deriveSnapshot(base).headline, '1 个出错')
  const onlyReady = { summaries: base.summaries, reads: new Map([['c', read('c', { completedTurn: 1 })]]) }
  assert.equal(deriveSnapshot(onlyReady).mood, 'ready')
  assert.equal(deriveSnapshot(onlyReady).headline, '1 个新完成')
  const onlyRunning = { summaries: [summary('r', { running: true })], reads: new Map() }
  assert.equal(deriveSnapshot(onlyRunning).mood, 'running')
  assert.equal(deriveSnapshot(onlyRunning).headline, '1 个进行中')
  const waitingBeatsEverything = {
    summaries: [summary('w'), ...base.summaries],
    reads: base.reads,
    pendingBySession: new Map([['w', ['question']]]),
  }
  assert.equal(deriveSnapshot(waitingBeatsEverything).mood, 'waiting')
})

test('pending input wins even when the session is also running and unread', () => {
  const snap = deriveSnapshot({
    summaries: [summary('s', { running: true })],
    reads: new Map([['s', read('s', { completedTurn: 1, failed: true })]]),
    pendingBySession: new Map([['s', ['approval', 'approval']]]),
  })
  assert.equal(snap.sessions[0].status, 'waiting')
  assert.deepEqual(snap.sessions[0].pending, ['approval'])
  assert.equal(snap.sessions[0].failed, true)
  assert.equal(snap.mood, 'waiting')
})

test('manual unread and read positions both keep a completion pending', () => {
  const manual = deriveSnapshot({
    summaries: [summary('m')],
    reads: new Map([['m', read('m', { completedTurn: 5, readTurn: 5, manualUnread: true })]]),
  })
  assert.equal(manual.sessions[0].status, 'ready')
  const advanced = deriveSnapshot({
    summaries: [summary('a')],
    reads: new Map([['a', read('a', { completedTurn: 4, readTurn: 2 })]]),
  })
  assert.equal(advanced.sessions[0].status, 'ready')
  const equal = deriveSnapshot({
    summaries: [summary('e')],
    reads: new Map([['e', read('e', { completedTurn: 4, readTurn: 4 })]]),
  })
  assert.equal(equal.sessions[0].status, 'seen')
})

test('failed only becomes blocked while unread; once read it is seen', () => {
  const unread = deriveSnapshot({ summaries: [summary('f')], reads: new Map([['f', read('f', { completedTurn: 1, failed: true })]]) })
  assert.equal(unread.sessions[0].status, 'blocked')
  const seen = deriveSnapshot({ summaries: [summary('f')], reads: new Map([['f', read('f', { completedTurn: 1, readTurn: 1, failed: true })]]) })
  assert.equal(seen.sessions[0].status, 'seen')
  assert.equal(seen.sessions[0].failed, false)
})

test('completion time requires the matching completed turn and falls back to updatedAt', () => {
  const rt = new Map([['s', { turn: 4, time: 9_000 }]])
  const matched = deriveSnapshot({
    summaries: [summary('s', { updatedAt: 7_000 })],
    reads: new Map([['s', read('s', { completedTurn: 4 })]]),
    completionTimes: rt,
    now: 10_000,
  }).sessions[0]
  assert.equal(matched.since, 9_000)
  assert.equal(matched.completedAt, 9_000)
  const stale = deriveSnapshot({
    summaries: [summary('z', { updatedAt: 7_000 })],
    reads: new Map([['z', read('z', { completedTurn: 2 })]]),
    completionTimes: rt,
    now: 10_000,
  }).sessions[0]
  assert.equal(stale.since, 7_000)
})

test('titles are normalized, blank, subagent and side sessions are hidden, missing title has a fallback', () => {
  const snap = deriveSnapshot({
    summaries: [
      summary('blank', { blank: true, running: true }),
      summary('child', { origin: 'subagent', running: true }),
      summary('side', { origin: 'side', running: true }),
      summary('whitespace', { running: true, projections: { values: { title: '  一段\n  很长的    标题  ' } } }),
      summary('untitled', { running: true, projections: undefined }),
      summary('objectTitle', { running: true, projections: { values: { title: { val: '对象标题' } } } }),
    ],
  })
  assert.deepEqual(snap.sessions.map((item) => item.id), ['whitespace', 'untitled', 'objectTitle'])
  assert.equal(snap.sessions[0].title, '一段 很长的 标题')
  assert.equal(snap.sessions[1].title, '未命名会话')
  assert.equal(snap.sessions[2].title, '对象标题')
})

test('ordering is by status group priority then recency', () => {
  const snap = deriveSnapshot({
    summaries: [summary('r1', { running: true, updatedAt: 100 }), summary('w1'), summary('r2', { running: true, updatedAt: 900 }), summary('b1')],
    reads: new Map([['b1', read('b1', { completedTurn: 1, failed: true })]]),
    pendingBySession: new Map([['w1', ['other']]]),
    now: 1_000,
  })
  assert.deepEqual(snap.sessions.map((item) => item.id), ['w1', 'b1', 'r2', 'r1'])
})

test('empty read objects do not fabricate a seen row', () => {
  const snap = deriveSnapshot({ summaries: [summary('nothing')], reads: new Map([['nothing', read('nothing')]]) })
  assert.equal(snap.sessions.length, 0)
})
