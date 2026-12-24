import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
let definition
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(input) {
        definition = input
      },
    },
  },
  console,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  AbortController,
  Date,
  Intl,
}
vm.runInNewContext(source, sandbox, { filename: 'client.js' })
assert.equal(definition.id, 'dsh-quota-board')

const react = {
  createElement() { return null },
  Fragment: Symbol('Fragment'),
  useEffect() {},
  useId() { return 'quota-watch-panel' },
  useRef() { return { current: null } },
  useState() { return [false, () => {}] },
  useSyncExternalStore() { return null },
}
const plugin = definition.factory((name) => {
  assert.equal(name, 'react')
  return react
})
const t = plugin.__test
assert.ok(t)

const tr = (key, values) => t.formatText(t.DICT.zh[key] || key, values)
const plain = (value) => JSON.parse(JSON.stringify(value))

{
  assert.deepEqual(plain(t.remainingOfWindow({ percent: 27 })), { used: 27, remaining: 73, tone: 'ok' })
  assert.deepEqual(plain(t.remainingOfWindow({ percent: 79.6 })), { used: 80, remaining: 20, tone: 'warn' })
  assert.deepEqual(plain(t.remainingOfWindow({ percent: 80 })), { used: 80, remaining: 20, tone: 'warn' })
  assert.deepEqual(plain(t.remainingOfWindow({ percent: 99.5 })), { used: 100, remaining: 0, tone: 'danger' })
  assert.deepEqual(plain(t.remainingOfWindow({ percent: 100 })), { used: 100, remaining: 0, tone: 'danger' })
  assert.deepEqual(plain(t.remainingOfWindow({ percent: -4 })), { used: 0, remaining: 100, tone: 'ok' })
  assert.deepEqual(plain(t.remainingOfWindow({ percent: 140 })), { used: 100, remaining: 0, tone: 'danger' })
  assert.equal(t.remainingOfWindow(null), null)
  assert.equal(t.remainingOfWindow({}), null)
  assert.equal(t.remainingOfWindow({ percent: '27' }), null)
}

{
  const now = Date.UTC(2026, 11, 20, 8, 0, 0)
  const inMinutes = (minutes) => new Date(now + minutes * 60000).toISOString()
  assert.equal(t.resetPhrase(inMinutes(138), now, tr, false), '2 小时 18 分钟后重置')
  assert.equal(t.resetPhrase(inMinutes(4 * 24 * 60), now, tr, false), '4 天后重置')
  assert.equal(t.resetPhrase(inMinutes(60 + 32), now, tr, true), '已用尽 · 1 小时 32 分钟后恢复')
  assert.equal(t.resetPhrase(inMinutes(-1), now, tr, false), '即将重置')
  assert.equal(t.resetPhrase(inMinutes(-1), now, tr, true), '已用尽')
  assert.equal(t.resetPhrase(null, now, tr, false), null)
  assert.equal(t.resetPhrase(null, now, tr, true), '已用尽')
}

{
  const groups = t.balanceGroups({
    wallets: [{ currency: 'CNY', balance: '12.3' }],
    bonusWallets: [{ currency: 'CNY', balance: '2' }],
  })
  assert.deepEqual(plain(groups), [
    { key: 'recharge', labelKey: 'rechargeBalance', value: '¥12.30' },
    { key: 'bonus', labelKey: 'bonusBalance', value: '¥2.00' },
  ])
}

{
  const windows = { fiveHour: { percent: 27 }, weekly: null, monthly: undefined }
  const provider = { id: 'opencode-go', name: 'OpenCode Go', windows }
  assert.equal(t.hasWindowData(windows), true)
  assert.equal(t.hasWindowData({ fiveHour: null }), false)
  assert.equal(t.providerKind(provider), 'windows')
  assert.equal(t.providerKind({ windows: null, balance: null, windowsError: 'HTTP 503' }), 'error')
  assert.equal(t.providerKind({ windows: null, balance: null, windowsError: null }), null)
  assert.equal(
    t.providerKind({ windows: null, balance: { wallets: [{ currency: 'CNY', balance: '1' }], bonusWallets: [] } }),
    'balance',
  )
}

{
  const oldWindows = { fiveHour: { percent: 27, resetsAt: '2026-12-20T10:00:00.000Z' } }
  const oldBalance = { wallets: [{ currency: 'CNY', balance: '12.34' }], bonusWallets: [] }
  const previous = {
    receivedAt: 2000,
    providers: [
      { id: 'opencode-go', windows: oldWindows, windowAt: 1800 },
      { id: 'deepseek-account', balance: oldBalance, balanceAt: 1800 },
    ],
  }
  const next = {
    providers: [
      { id: 'opencode-go', windows: null, windowsError: 'HTTP 503' },
      { id: 'deepseek-account', balance: null, balanceError: '未登录' },
      { id: 'fresh', windows: null, windowsError: 'HTTP 500' },
    ],
  }
  const merged = t.mergeProviderPayload(previous, next, 3000)
  assert.deepEqual(plain(merged.providers[0].windows), oldWindows)
  assert.equal(merged.providers[0].windowStale, true)
  assert.equal(merged.providers[0].windowsError, 'HTTP 503')
  assert.equal(merged.providers[0].windowAt, 1800)
  assert.deepEqual(plain(merged.providers[1].balance), oldBalance)
  assert.equal(merged.providers[1].balanceStale, true)
  assert.equal(merged.providers[1].balanceAt, 1800)
  assert.equal(merged.providers[2].windows, null)
  assert.equal(merged.providers[2].windowStale, undefined)

  const fresh = t.mergeProviderPayload(previous, {
    providers: [{ id: 'fresh', windows: { fiveHour: { percent: 10 } } }],
  }, 3000)
  assert.equal(fresh.providers[0].windowAt, 3000)
  assert.equal(fresh.providers[0].windowStale, undefined)

  const recovered = t.mergeProviderPayload(previous, {
    providers: [{ id: 'opencode-go', windows: { fiveHour: { percent: 40 } } }],
  }, 3000)
  assert.equal(recovered.providers[0].windowAt, 3000)
  assert.equal(recovered.providers[0].windowStale, undefined)
}

{
  const states = t.buildWindowStates(
    { windows: { fiveHour: { percent: 27 }, weekly: { percent: 80, resetsAt: '2026-12-23T08:00:00.000Z' }, monthly: null } },
    Date.UTC(2026, 11, 20, 8, 0, 0),
    tr,
  )
  assert.equal(states[0].reset, '重置时间未知')
  assert.equal(states[1].reset, '3 天后重置')
  assert.equal(states[1].tone, 'warn')
  assert.equal(states[2].available, false)
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const response = (payload, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  async json() { return payload },
})

function makeVisibilityDocument() {
  const listeners = new Set()
  return {
    visibilityState: 'visible',
    addEventListener(type, listener) {
      if (type === 'visibilitychange') listeners.add(listener)
    },
    removeEventListener(type, listener) {
      if (type === 'visibilitychange') listeners.delete(listener)
    },
    emit() {
      for (const listener of [...listeners]) listener()
    },
    listenerCount: () => listeners.size,
  }
}

function makeEventSourceClass() {
  const sources = []
  class FakeEventSource {
    constructor(url) {
      this.url = url
      this.closed = false
      this.onerror = null
      this.listeners = new Map()
      sources.push(this)
    }
    addEventListener(type, listener) {
      if (!this.listeners.has(type)) this.listeners.set(type, new Set())
      this.listeners.get(type).add(listener)
    }
    emit(type, payload) {
      const data = payload === undefined ? undefined : JSON.stringify(payload)
      for (const listener of [...(this.listeners.get(type) || [])]) listener({ type, data })
    }
    close() {
      this.closed = true
    }
  }
  return { FakeEventSource, sources }
}

{
  let nowValue = 1000
  let calls = 0
  let mode = 'first'
  const first = { providers: [{ id: 'opencode-go', windows: { fiveHour: { percent: 27 } } }] }
  const second = { providers: [{ id: 'opencode-go', windows: { fiveHour: { percent: 40 } } }] }
  const feed = t.createQuotaFeed({
    intervalMs: 60000,
    now: () => nowValue,
    fetchImpl: async () => {
      calls += 1
      if (mode === 'fail') return response({}, 503)
      return response(mode === 'second' ? second : first)
    },
  })
  let seenA = 0
  let seenB = 0
  const offA = feed.subscribe(() => { seenA += 1 })
  const offB = feed.subscribe(() => { seenB += 1 })
  await wait(0)
  assert.equal(calls, 1)
  assert.equal(feed.getSnapshot().status, 'ok')
  assert.equal(feed.getSnapshot().data.providers[0].windows.fiveHour.percent, 27)
  assert.equal(feed.getSnapshot().receivedAt, 1000)
  assert.equal(feed.getSnapshot().data.providers[0].windowAt, 1000)
  assert.equal(seenA, 1)
  assert.equal(seenB, 1)

  const previousData = feed.getSnapshot().data
  mode = 'fail'
  nowValue = 2000
  await feed.refresh()
  assert.equal(calls, 2)
  assert.equal(feed.getSnapshot().status, 'stale')
  assert.equal(feed.getSnapshot().data, previousData)
  assert.equal(feed.getSnapshot().receivedAt, 1000)
  assert.match(feed.getSnapshot().error, /HTTP 503/)
  assert.equal(seenA, 2)
  assert.equal(seenB, 2)

  mode = 'second'
  nowValue = 3000
  await feed.refresh()
  assert.equal(calls, 3)
  assert.equal(feed.getSnapshot().status, 'ok')
  assert.equal(feed.getSnapshot().error, null)
  assert.equal(feed.getSnapshot().data.providers[0].windows.fiveHour.percent, 40)
  assert.equal(feed.getSnapshot().receivedAt, 3000)
  assert.equal(feed.getSnapshot().data.providers[0].windowAt, 3000)

  offA()
  await feed.refresh()
  assert.equal(seenA, 3)
  assert.equal(seenB, 4)
  offB()
  feed.dispose()
}

{
  let calls = 0
  const feed = t.createQuotaFeed({
    intervalMs: 15,
    fetchImpl: async () => {
      calls += 1
      return response({ providers: [] })
    },
  })
  const off = feed.subscribe(() => {})
  await wait(55)
  assert.ok(calls >= 2, `polling should refresh, got ${calls}`)
  feed.dispose()
  const afterDispose = calls
  await wait(35)
  assert.equal(calls, afterDispose)
  off()
}

{
  let fetches = 0
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    fetchTimeoutMs: 20,
    fetchImpl: (url, init) => {
      fetches += 1
      if (fetches === 1) {
        return new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
        })
      }
      return Promise.resolve(response({ providers: [] }))
    },
  })
  const off = feed.subscribe(() => {})
  await wait(0)
  assert.equal(fetches, 1)
  await wait(50)
  assert.equal(feed.getSnapshot().status, 'error', 'a hung fetch should time out instead of freezing the feed')
  assert.equal(feed.getSnapshot().error, 'Request timed out')
  await feed.refresh()
  assert.equal(fetches, 2, 'the next refresh works after the timeout')
  assert.equal(feed.getSnapshot().status, 'ok')
  feed.dispose()
  off()
}

{
  const doc = makeVisibilityDocument()
  const { FakeEventSource, sources } = makeEventSourceClass()
  let nowValue = 1000000
  let fetches = 0
  const urls = []
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    signalCoalesceMs: 1,
    signalRetryMs: 25,
    document: doc,
    EventSource: FakeEventSource,
    now: () => nowValue,
    fetchImpl: async (url) => {
      fetches += 1
      urls.push(url)
      return response({ providers: [] })
    },
  })
  const off = feed.subscribe(() => {})
  await wait(0)
  sources[0].onerror()
  doc.visibilityState = 'hidden'
  doc.emit()
  await wait(40)
  assert.equal(sources.length, 1, 'hiding clears the pending reconnect timer')
  nowValue += 300000
  doc.visibilityState = 'visible'
  doc.emit()
  assert.equal(sources.length, 2)
  await wait(0)
  assert.equal(fetches, 2, 'stale visible data refreshes exactly once after an earlier stream error')
  assert.equal(urls[1], '/quota-board/data.json')
  sources[1].onopen()
  await wait(0)
  assert.equal(fetches, 2, 'the hidden-period stream error must not cause an extra catch-up fresh')
  feed.dispose()
  off()
}

{
  assert.equal(t.providerKind({
    id: 'deepseek-account',
    name: 'DeepSeek 官方',
    balance: null,
    balanceError: '未登录',
  }), 'error')
  assert.equal(t.providerKind({
    id: 'deepseek-account',
    name: 'DeepSeek 官方',
    balance: { wallets: [{ currency: 'CNY', balance: '1' }], bonusWallets: [] },
    balanceError: '刷新失败',
  }), 'balance')
}

const { __test: hostTest } = await import('../index.js')
{
  const existing = { calls: 3 }
  const merged = new Map([['opencode-go', existing]])
  hostTest.seedActiveProviders(merged, [
    { id: 'opencode-go' },
    { id: 'deepseek-account' },
    { id: 'session-title' },
  ])
  assert.equal(merged.get('opencode-go'), existing)
  assert.deepEqual(merged.get('deepseek-account'), {
    calls: 0,
    input: 0,
    output: 0,
    cache: 0,
    total: 0,
    models: new Map(),
    first: null,
    last: null,
    events: [],
  })
  assert.equal(merged.has('session-title'), false)
}

{
  assert.equal(t.refreshIntervalMs, 1800000)
  assert.equal(t.staleAfterMs, 300000)
  assert.equal(t.requestTimeoutMs, 15000)
  assert.equal(t.shouldRefreshOnDemand(1000, 1000 + 299999), false)
  assert.equal(t.shouldRefreshOnDemand(1000, 1000 + 300000), true)
  assert.equal(t.shouldRefreshOnDemand(0, 1), true)
  assert.equal(t.signalEvent, 'quota-changed')
}

{
  let nowValue = 1_000_000
  const doc = makeVisibilityDocument()
  let calls = 0
  const feed = t.createQuotaFeed({
    intervalMs: 40,
    staleAfterMs: 300000,
    document: doc,
    now: () => nowValue,
    fetchImpl: async () => {
      calls += 1
      return response({ providers: [] })
    },
  })
  const off = feed.subscribe(() => {})
  assert.equal(calls, 1)
  await wait(90)
  assert.ok(calls >= 2, `visible feed should poll, got ${calls}`)

  doc.visibilityState = 'hidden'
  doc.emit()
  const hiddenAt = calls
  await wait(110)
  assert.equal(calls, hiddenAt, 'hidden document should stop polling')

  nowValue += 300000
  doc.visibilityState = 'visible'
  doc.emit()
  await wait(0)
  assert.equal(calls, hiddenAt + 1, 'visible with stale data should refresh once')
  await wait(90)
  assert.ok(calls >= hiddenAt + 2, 'visible again should restart polling')
  feed.dispose()
  assert.equal(doc.listenerCount(), 0)
  const stoppedAt = calls
  await wait(80)
  assert.equal(calls, stoppedAt, 'dispose should stop polling after resume')
  off()
}

{
  let nowValue = 1_000_000
  let calls = 0
  const doc = makeVisibilityDocument()
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    document: doc,
    now: () => nowValue,
    fetchImpl: async () => {
      calls += 1
      return response({ providers: [] })
    },
  })
  const off = feed.subscribe(() => {})
  await wait(0)
  assert.equal(calls, 1)

  doc.visibilityState = 'hidden'
  doc.emit()
  nowValue += 299999
  doc.visibilityState = 'visible'
  doc.emit()
  await wait(0)
  assert.equal(calls, 1, 'returning to visible without stale data must not refresh')

  doc.visibilityState = 'hidden'
  doc.emit()
  nowValue += 1
  doc.visibilityState = 'visible'
  doc.emit()
  await wait(0)
  assert.equal(calls, 2, 'returning to visible at exactly five minutes refreshes once')
  feed.dispose()
  assert.equal(doc.listenerCount(), 0)
  off()
}

{
  let calls = 0
  const urls = []
  const doc = makeVisibilityDocument()
  const { FakeEventSource, sources } = makeEventSourceClass()
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    signalCoalesceMs: 20,
    signalRetryMs: 25,
    document: doc,
    EventSource: FakeEventSource,
    fetchImpl: async (url) => {
      calls += 1
      urls.push(url)
      return response({ providers: [] })
    },
  })
  const off = feed.subscribe(() => {})
  await wait(0)
  assert.equal(calls, 1)
  assert.equal(sources.length, 1)
  assert.equal(sources[0].url, '/quota-board/events')
  sources[0].onopen()
  await wait(0)
  assert.equal(calls, 1, 'initial SSE open should not duplicate the startup fetch')

  for (let i = 0; i < 50; i += 1) sources[0].emit(t.signalEvent, { at: 4242 })
  assert.equal(calls, 1, 'signals stay inside the one-second window')
  await wait(35)
  assert.equal(calls, 2, 'fifty signals in one window should produce one refresh')
  assert.equal(urls[1], '/quota-board/data.json?fresh=1&since=4242')

  sources[0].emit(t.signalEvent, { at: 5000 })
  doc.visibilityState = 'hidden'
  doc.emit()
  assert.equal(sources[0].closed, true, 'hidden should close the signal stream')
  const hiddenAt = calls
  await wait(40)
  assert.equal(calls, hiddenAt, 'hidden must discard pending signals and refresh nothing')

  doc.visibilityState = 'visible'
  doc.emit()
  assert.equal(sources.length, 2, 'visible should reconnect the signal stream')
  await wait(0)
  assert.equal(calls, hiddenAt, 'fresh visible data should not refetch immediately')

  sources[1].onerror()
  assert.equal(sources[1].closed, true)
  await wait(35)
  assert.equal(sources.length, 3, 'stream error should reconnect after the retry delay')
  assert.equal(calls, hiddenAt)
  sources[2].onopen()
  await wait(0)
  assert.equal(calls, hiddenAt + 1, 'a successful reconnect should catch up with one fresh refresh')
  assert.equal(urls.at(-1), '/quota-board/data.json?fresh=1', 'reconnect catch-up omits since so Host uses its own clock')
  feed.dispose()
  assert.equal(sources[2].closed, true)
  assert.equal(doc.listenerCount(), 0)
  off()
}

{
  const doc = makeVisibilityDocument()
  const { FakeEventSource, sources } = makeEventSourceClass()
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const urls = []
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    signalCoalesceMs: 1,
    document: doc,
    EventSource: FakeEventSource,
    fetchImpl: async (url) => {
      urls.push(url)
      if (urls.length === 1) await gate
      return response({ providers: [] })
    },
  })
  const off = feed.subscribe(() => {})
  await wait(0)
  assert.equal(urls.length, 1)
  sources[0].emit(t.signalEvent, { at: 9000 })
  await wait(10)
  assert.equal(urls.length, 1, 'fresh request during an ordinary in-flight must queue, not overlap')
  release()
  await wait(10)
  assert.equal(urls.length, 2)
  assert.equal(urls[1], '/quota-board/data.json?fresh=1&since=9000')
  feed.dispose()
  off()
}

{
  let calls = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    fetchImpl: async () => {
      calls += 1
      await gate
      return response({ providers: [] })
    },
  })
  const first = feed.refresh()
  const second = feed.refresh()
  assert.equal(first, second)
  assert.equal(calls, 1)
  release()
  await first
  assert.equal(calls, 1)
  feed.dispose()
}

{
  let calls = 0
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    fetchImpl: () => {
      calls += 1
      if (calls === 1) throw new Error('synchronous transport failure')
      return Promise.resolve(response({ providers: [] }))
    },
  })
  await feed.refresh()
  assert.equal(feed.getSnapshot().status, 'error')
  assert.match(feed.getSnapshot().error, /synchronous transport failure/)
  await feed.refresh()
  assert.equal(calls, 2)
  assert.equal(feed.getSnapshot().status, 'ok')
  feed.dispose()
}

{
  const doc = makeVisibilityDocument()
  const { FakeEventSource, sources } = makeEventSourceClass()
  let fetches = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const urls = []
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    signalCoalesceMs: 1,
    document: doc,
    EventSource: FakeEventSource,
    fetchImpl: async (url) => {
      fetches += 1
      urls.push(url)
      if (fetches === 2) await gate
      return response({ providers: [] })
    },
  })
  const off = feed.subscribe(() => {})
  await wait(0)
  assert.equal(fetches, 1)
  sources[0].emit(t.signalEvent, { at: 111 })
  await wait(10)
  assert.equal(fetches, 2, 'the first fresh request is now in flight')
  sources[0].emit(t.signalEvent, { at: 222 })
  await wait(10)
  assert.equal(fetches, 2, 'a newer event during fresh in flight waits instead of overlapping')
  release()
  await wait(10)
  assert.equal(fetches, 3, 'the newer event gets one queued follow-up after the first fresh')
  assert.equal(urls[2], '/quota-board/data.json?fresh=1&since=222')
  feed.dispose()
  assert.equal(sources[0].closed, true)
  off()
}

{
  const doc = makeVisibilityDocument()
  const { FakeEventSource, sources } = makeEventSourceClass()
  let fetches = 0
  const urls = []
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    signalCoalesceMs: 1,
    document: doc,
    EventSource: FakeEventSource,
    fetchImpl: async (url) => {
      fetches += 1
      urls.push(url)
      if (fetches === 2) await new Promise(() => {})
      return response({ providers: [] })
    },
  })
  const keep = feed.subscribe(() => {})
  const offA = feed.subscribe(() => {})
  await wait(0)
  sources[0].emit(t.signalEvent, { at: 333 })
  await wait(10)
  offA()
  const offB = feed.subscribe(() => {})
  await wait(10)
  assert.equal(sources.length, 1, 'a retained feed keeps its signal stream across a dock remount')
  assert.equal(fetches, 2, 'the pending fresh survives a session switch')
  assert.equal(urls[1], '/quota-board/data.json?fresh=1&since=333')
  const callsAtRemount = fetches
  offB()
  const offC = feed.subscribe(() => {})
  await wait(10)
  assert.equal(fetches, callsAtRemount, 'a remount with a retained feed must not refetch')
  feed.dispose()
  offC()
  offB()
  keep()
}

{
  let fetches = 0
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    fetchImpl: async () => {
      fetches += 1
      return response({ providers: [] })
    },
  })
  const off = feed.subscribe(() => {})
  await wait(0)
  assert.equal(fetches, 1)
  off()
  await wait(0)
  const offAgain = feed.subscribe(() => {})
  await wait(0)
  assert.equal(fetches, 1, 'resubscribing with a completed fresh snapshot must not refetch')
  feed.dispose()
  offAgain()
}

{
  const doc = makeVisibilityDocument()
  const { FakeEventSource, sources } = makeEventSourceClass()
  let fetches = 0
  let aborted = false
  const feed = t.createQuotaFeed({
    intervalMs: 600000,
    document: doc,
    EventSource: FakeEventSource,
    fetchImpl: (url, init) => {
      fetches += 1
      if (fetches === 1) {
        return new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            aborted = true
            reject(new Error('aborted'))
          }, { once: true })
        })
      }
      return Promise.resolve(response({ providers: [] }))
    },
  })
  const off = feed.subscribe(() => {})
  await wait(0)
  doc.visibilityState = 'hidden'
  doc.emit()
  await wait(0)
  assert.equal(aborted, true, 'hiding should abort the in-flight quota request')
  assert.equal(feed.getSnapshot().status, 'idle')
  assert.equal(sources[0].closed, true)
  doc.visibilityState = 'visible'
  doc.emit()
  await wait(0)
  assert.equal(fetches, 2, 'visible again with no successful snapshot should refresh')
  assert.equal(feed.getSnapshot().status, 'ok')
  feed.dispose()
  assert.equal(doc.listenerCount(), 0)
  off()
}

{
  const cache = new Map()
  const inFlight = new Map()
  let calls = 0
  const load = async () => {
    calls += 1
    return { n: calls }
  }
  assert.equal((await hostTest.cachedRemote(cache, inFlight, 'x', 1000, false, load)).n, 1)
  assert.equal((await hostTest.cachedRemote(cache, inFlight, 'x', 1000 + 59999, false, load)).n, 1)
  assert.equal(calls, 1)
  assert.equal((await hostTest.cachedRemote(cache, inFlight, 'x', 1000 + 60000, false, load)).n, 2)
  assert.equal((await hostTest.cachedRemote(cache, inFlight, 'x', 63000, true, load, 62000)).n, 3)

  const sharedCache = new Map()
  const sharedFlight = new Map()
  let loadCalls = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const shared = async () => {
    loadCalls += 1
    await gate
    return { shared: true }
  }
  const one = hostTest.cachedRemote(sharedCache, sharedFlight, 'y', 1000, true, shared)
  const two = hostTest.cachedRemote(sharedCache, sharedFlight, 'y', 1000, true, shared)
  await wait(0)
  assert.equal(loadCalls, 1, 'concurrent fresh loads share one upstream call')
  assert.equal(sharedFlight.size, 1)
  release()
  const together = await Promise.all([one, two])
  assert.equal(together[0].shared, true)
  assert.equal(together[1].shared, true)
  assert.equal(loadCalls, 1)
  assert.equal(sharedFlight.size, 0)
}

{
  const cache = new Map()
  const inFlight = new Map()
  let calls = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const load = async () => {
    calls += 1
    if (calls === 1) await gate
    return { n: calls }
  }
  const normal = hostTest.cachedRemote(cache, inFlight, 'z', 1000, false, load)
  await wait(0)
  assert.equal(calls, 1)
  const freshOne = hostTest.cachedRemote(cache, inFlight, 'z', 2000, true, load, 1500)
  const freshTwo = hostTest.cachedRemote(cache, inFlight, 'z', 2000, true, load, 1500)
  const normalDuringQueue = hostTest.cachedRemote(cache, inFlight, 'z', 2000, false, load)
  await wait(0)
  assert.equal(calls, 1, 'fresh arriving during an older normal read waits for one follow-up')
  release()
  const [first, second, third, fourth] = await Promise.all([normal, freshOne, freshTwo, normalDuringQueue])
  assert.equal(calls, 2, 'two pages reporting the same event share one follow-up')
  assert.equal(first.n, 1)
  assert.equal(second.n, 2)
  assert.equal(third.n, 2)
  assert.equal(fourth.n, 2, 'a normal caller arriving while a fresh is queued joins the fresh result')
  assert.equal(cache.get('z').value.n, 2)
  assert.equal(inFlight.size, 0)
}

{
  const cache = new Map()
  const inFlight = new Map()
  let calls = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const load = async () => {
    calls += 1
    if (calls === 1) await gate
    return { n: calls }
  }
  const one = hostTest.cachedRemote(cache, inFlight, 'q', 5000, true, load, 4000)
  await wait(0)
  assert.equal(calls, 1)
  const two = hostTest.cachedRemote(cache, inFlight, 'q', 5100, true, load, 4000)
  await wait(0)
  assert.equal(calls, 1, 'another page with the same event reuses the post-event load')
  release()
  await Promise.all([one, two])
  assert.equal(calls, 1)
}

{
  const cache = new Map()
  const inFlight = new Map()
  let calls = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const load = async () => {
    calls += 1
    if (calls === 1) await gate
    return { n: calls }
  }
  const one = hostTest.cachedRemote(cache, inFlight, 'r', 5000, true, load, 4000)
  await wait(0)
  assert.equal(calls, 1)
  const two = hostTest.cachedRemote(cache, inFlight, 'r', 5500, true, load, 5200)
  await wait(0)
  assert.equal(calls, 1, 'a newer event queues after the in-flight fresh load')
  release()
  assert.equal((await one).n, 1)
  assert.equal((await two).n, 2)
  assert.equal(calls, 2)
  assert.equal(inFlight.size, 0)
}

{
  const cache = new Map()
  const inFlight = new Map()
  let calls = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const load = async () => {
    calls += 1
    if (calls === 1) await gate
    return { n: calls }
  }
  const started = Date.now()
  const one = hostTest.cachedRemote(cache, inFlight, 'gap', started, true, load, started)
  await wait(0)
  assert.equal(calls, 1)
  const eventAt = Math.max(started + 1, Date.now())
  const two = hostTest.cachedRemote(cache, inFlight, 'gap', eventAt, true, load, eventAt)
  release()
  assert.equal((await one).n, 1)
  assert.equal((await two).n, 2)
  assert.ok(Date.now() - started >= 800, 'queued follow-up also respects the one-second load spacing')
  assert.equal(inFlight.size, 0)
}

{
  const cache = new Map()
  const inFlight = new Map()
  let calls = 0
  const load = async () => ({ n: (calls += 1) })
  const startedAt = Date.now() - 10
  assert.equal((await hostTest.cachedRemote(cache, inFlight, 'cool', startedAt, false, load)).n, 1)
  const waitStart = Date.now()
  const fresh = await hostTest.cachedRemote(cache, inFlight, 'cool', waitStart, true, load, waitStart)
  assert.equal(fresh.n, 2)
  assert.ok(Date.now() - waitStart >= 700, 'Host caps forced loads to one per coalescing second')
}

{
  const windowsCalls = []
  const balanceCalls = []
  const result = await hostTest.quotaSummary(4242, true, {
    sources: [
      { id: 'opencode-go', name: 'OpenCode Go' },
      { id: 'volcengine', name: '火山引擎 Ark' },
      { id: 'session-title', name: 'hidden internal' },
      { id: 'dormant', name: 'dormant', active: false },
      { id: 'deepseek-account', name: 'DeepSeek 官方' },
      { id: 'opencode-go', name: 'duplicate' },
    ],
    windowsFor: async (id, now, fresh, since) => {
      windowsCalls.push({ id, now, fresh, since })
      return { error: null, windows: { fiveHour: { percent: 10 }, weekly: null, monthly: null } }
    },
    balanceFor: async (now, fresh, since) => {
      balanceCalls.push({ now, fresh, since })
      return { error: null, balance: { wallets: [{ currency: 'CNY', balance: '1' }], bonusWallets: [] } }
    },
  }, 4000)
  assert.deepEqual(result.providers.map((provider) => provider.id), ['opencode-go', 'deepseek-account'])
  assert.deepEqual(windowsCalls, [{ id: 'opencode-go', now: 4242, fresh: true, since: 4000 }])
  assert.deepEqual(balanceCalls, [{ now: 4242, fresh: true, since: 4000 }])
  assert.equal(result.providers[0].windows.fiveHour.percent, 10)
  assert.equal(result.providers[1].balance.wallets[0].balance, '1')
  assert.equal('totals' in result, false)
  for (const removed of ['local', 'models', 'calls', 'total']) {
    assert.equal(removed in result.providers[0], false, `quota-only payload must not include ${removed}`)
  }
}

{
  const makeRes = () => ({
    code: 0,
    headers: null,
    chunks: [],
    ended: false,
    close: null,
    writeHead(code, headers) { this.code = code; this.headers = headers },
    write(chunk) { this.chunks.push(chunk) },
    end() { this.ended = true },
    on(type, listener) { if (type === 'close') this.close = listener },
  })
  const hub = hostTest.createSignalHub({ keepAliveMs: 10, now: () => 42 })
  const res = makeRes()
  hub.attach({ method: 'GET' }, res)
  assert.equal(hub.size(), 1)
  assert.equal(res.code, 200)
  assert.match(res.headers['content-type'], /^text\/event-stream/)
  hub.broadcast()
  assert.match(res.chunks.join(''), /event: quota-changed\n/)
  assert.match(res.chunks.join(''), /"at":42/)
  await wait(25)
  assert.match(res.chunks.join(''), /: keep-alive/)
  res.close()
  assert.equal(hub.size(), 0)
  const before = res.chunks.length
  hub.broadcast()
  assert.equal(res.chunks.length, before)

  const second = makeRes()
  hub.attach({ method: 'GET' }, second)
  hub.closeAll()
  assert.equal(hub.size(), 0)
  assert.equal(second.ended, true)

  const slowHub = hostTest.createSignalHub({ keepAliveMs: 0 })
  const slow = makeRes()
  slow.write = () => false
  slowHub.attach({ method: 'GET' }, slow)
  assert.equal(slowHub.size(), 0, 'a backed-up stream should be closed instead of buffering')
  assert.equal(slow.ended, true)

  assert.equal(hostTest.isFreshRequest({ url: '/quota-board/data.json?fresh=1' }), true)
  assert.equal(hostTest.isFreshRequest({ url: '/quota-board/data.json' }), false)
  assert.equal(hostTest.isFreshRequest(null), false)
  assert.equal(hostTest.freshSinceOf({ url: '/quota-board/data.json?fresh=1&since=1766000000000' }), 1766000000000)
  assert.equal(hostTest.freshSinceOf({ url: '/quota-board/data.json?fresh=1&since=nope' }), null)
  assert.equal(hostTest.freshSinceOf(null), null)
  assert.equal(await hostTest.withTimeout(Promise.resolve(7), 100, 'slow'), 7)
  await assert.rejects(hostTest.withTimeout(new Promise(() => {}), 20, 'slow'), /slow/)
  assert.throws(() => hostTest.activeQuotaProviders(() => { throw new Error('providers unavailable') }), /providers unavailable/)
}

{
  assert.equal(t.toneForUsed(0), 'ok')
  assert.equal(t.toneForUsed(79), 'ok')
  assert.equal(t.toneForUsed(80), 'warn')
  assert.equal(t.toneForUsed(99), 'warn')
  assert.equal(t.toneForUsed(100), 'danger')
  assert.equal(t.toneForUsed(null), 'ok')
  assert.equal(t.compactTokens(54_909_219), '54.909M')
  assert.equal(t.compactTokens(5_167_358, 54_909_219), '5.167M')
  assert.equal(t.compactTokens(120_741, 54_909_219), '0.121M')
  assert.equal(t.compactTokens(49_621_120, 54_909_219), '49.621M')
  assert.equal(t.compactTokens(4_192_378_925), '4.192B')
  assert.equal(t.compactTokens(142_358_145, 4_192_378_925), '0.142B')
  assert.equal(t.compactTokens(15_738_906, 4_192_378_925), '0.016B')
  assert.equal(t.compactTokens(4_034_281_874, 4_192_378_925), '4.034B')
  assert.equal(t.compactTokens(4_965_813), '4.966M')
  assert.equal(t.compactTokens(181_121, 4_965_813), '0.181M')
  assert.equal(t.compactTokens(52_020, 4_965_813), '0.052M')
  assert.equal(t.compactTokens(4_732_672, 4_965_813), '4.733M')
  assert.equal(t.compactTokens(0), '0')
  assert.equal(t.compactTokens(NaN), '—')
}

{
  const amount = { used: 1.89, limit: 14, currency: 'USD' }
  assert.equal(t.windowAmountText({ amount }), '$1.89 / $14.00')
  assert.equal(t.windowAmountText({}), null)
  assert.equal(t.windowAmountText(null), null)
  const states = t.buildWindowStates({
    windows: {
      fiveHour: { percent: 13.5, amount, resetsAt: 1000 },
      weekly: { percent: 5.4, resetsAt: 2000 },
      monthly: null,
    },
  }, 0, tr)
  assert.equal(states[0].amount, '$1.89 / $14.00')
  assert.equal(states[0].tone, 'ok')
  assert.equal(states[1].amount, null)
  assert.equal(states[2].available, false)
}

{
  const payload = {
    credits: {
      monthlyCredits: 68.343100441,
      purchasedCredits: 0,
      freeCredits: 0,
    },
    windowLimits: {
      fiveHour: { used: 1.657, cap: 14, resetAt: 1797861438959, exceeded: false },
      weekly: { used: 1.657, cap: 35, resetAt: 1798448238959, exceeded: false },
    },
  }
  const subscription = {
    data: { planId: 'individual-goat', currentPeriodEnd: '2027-01-21T08:43:44.000Z' },
  }
  assert.equal(hostTest.commandCodeAllowance('individual-goat'), 70)
  assert.equal(hostTest.commandCodeAllowance('individual-goat-yearly'), null)
  assert.equal(hostTest.commandCodeAllowance('individual-goatx'), null)
  assert.equal(hostTest.commandCodeAllowance(null), null)
  assert.equal(hostTest.commandCodeWindow({ used: 1, cap: 0 }), null)
  assert.equal(hostTest.commandCodeWindow({ used: -1, cap: 10 }).amount.used, 0)
  const parsed = hostTest.commandCodeWindows(payload, subscription)
  assert.equal(parsed.error, null)
  assert.ok(Math.abs(parsed.windows.fiveHour.percent - (1.657 / 14) * 100) < 0.0001)
  assert.deepEqual(plain(parsed.windows.fiveHour.amount), {
    used: 1.657, limit: 14, remaining: 12.343, currency: 'USD',
  })
  assert.equal(parsed.windows.fiveHour.resetsAt, 1797861438959)
  assert.equal(parsed.windows.weekly.resetsAt, 1798448238959)
  assert.equal(parsed.windows.monthly.resetsAt, Date.parse('2027-01-21T08:43:44.000Z'))
  assert.ok(Math.abs(parsed.windows.monthly.percent - (1.656899559 / 70) * 100) < 0.0001)
  assert.equal(parsed.windows.monthly.amount.limit, 70)
  assert.equal(parsed.windows.monthly.amount.remaining, 68.343100441)
  assert.ok(Math.abs(parsed.windows.monthly.amount.used - 1.656899559) < 1e-8)

  const extras = hostTest.commandCodeWindows({
    ...payload,
    credits: { monthlyCredits: 66, purchasedCredits: 2, freeCredits: 1 },
  }, subscription)
  assert.equal(extras.windows.monthly.amount.limit, 73)
  assert.equal(extras.windows.monthly.amount.remaining, 69)
  assert.ok(Math.abs(extras.windows.monthly.amount.used - 4) < 0.0001)

  const unknownPlan = hostTest.commandCodeWindows(payload, { data: { planId: 'unknown' } })
  assert.equal(unknownPlan.windows.monthly, null)
  assert.equal(unknownPlan.error, null)
  assert.equal(hostTest.commandCodeWindows({ credits: {}, windowLimits: {} }, {}).error, '返回结构无法识别')
}

{
  const data = {
    providers: [
      { id: 'opencode-go', calls: 2, input: 10, output: 5, cacheRead: 85, total: 100 },
      { id: 'commandcode-goat', calls: 1, input: 10, output: 5, cacheRead: 0 },
    ],
  }
  assert.deepEqual(plain(t.tokenNumbers('opencode-go', data)), {
    calls: 2, input: 10, output: 5, cacheRead: 85, total: 100,
  })
  assert.deepEqual(plain(t.tokenNumbers('commandcode-goat', data)), {
    calls: 1, input: 10, output: 5, cacheRead: 0, total: 15,
  })
  assert.deepEqual(plain(t.tokenNumbers('missing', data)), {
    calls: 0, input: 0, output: 0, cacheRead: 0, total: 0,
  })
  assert.equal(t.tokenNumbers('opencode-go', null), null)
  for (const usage of [
    { inputTokens: 10, outputTokens: 5, cacheReadTokens: 85, totalTokens: 100 },
    { inputTokens: 10, outputTokens: 5, cacheReadTokens: 85 },
    { inputTokens: 10, outputTokens: 5, cacheReadTokens: 85, totalTokens: 0 },
  ]) assert.equal(hostTest.tokenTotalOfUsage(usage), 100)
}

{
  const merged = new Map([
    ['commandcode-goat', { calls: 2, input: 100, output: 20, cache: 200, total: 320, first: 10, last: 20 }],
    ['deepseek-account', { calls: 1, input: 2, output: 1, cache: 7, total: 10, first: null, last: 12 }],
    ['volcengine', { calls: 99, input: 99, output: 99, cache: 99, total: 297, first: 1, last: 1 }],
    ['session-title-x', { calls: 99, input: 99, output: 99, cache: 99, total: 297, first: 1, last: 1 }],
  ])
  const result = hostTest.tokenUsageSummary(5000, {
    scan: () => ({ fileCount: 7, unreadable: 1, merged }),
  })
  assert.deepEqual(result, {
    generatedAt: 5000,
    scope: 'local-dsh-sessions',
    scanned: { files: 7, unreadable: 1 },
    providers: [
      {
        id: 'commandcode-goat', name: 'Command Code GOAT', calls: 2,
        input: 100, output: 20, cacheRead: 200, total: 320, firstUsed: 10, lastUsed: 20,
      },
      {
        id: 'deepseek-account', name: 'DeepSeek 官方', calls: 1,
        input: 2, output: 1, cacheRead: 7, total: 10, firstUsed: null, lastUsed: 12,
      },
    ],
  })
}

{
  let calls = 0
  const urls = []
  const inits = []
  const feed = t.createTokenFeed({
    now: () => 5000,
    fetchImpl: async (url, init) => {
      calls += 1
      urls.push(url)
      inits.push(init)
      return response({ providers: [{ id: 'opencode-go', calls: 1 }] })
    },
  })
  assert.equal(feed.getSnapshot().status, 'idle')
  const off = feed.subscribe(() => {})
  const [one, two] = await Promise.all([feed.refresh(), feed.refresh()])
  assert.equal(calls, 1, 'concurrent token refreshes share one request')
  assert.equal(urls[0], '/quota-board/tokens.json')
  assert.equal(inits[0].cache, 'no-store')
  assert.equal(one.status, 'ok')
  assert.equal(two.receivedAt, 5000)
  assert.equal(feed.getSnapshot().data.providers[0].id, 'opencode-go')
  off()
  feed.dispose()
}

{
  let calls = 0
  const feed = t.createTokenFeed({
    now: () => 6000,
    fetchImpl: async () => {
      calls += 1
      if (calls === 1) return response({ providers: [{ id: 'opencode-go', total: 9 }] })
      if (calls === 2) throw new Error('offline')
      return response({ providers: [{ id: 'opencode-go', total: 11 }] })
    },
  })
  await feed.refresh()
  const good = feed.getSnapshot()
  assert.equal(good.status, 'ok')
  await feed.refresh()
  const failed = feed.getSnapshot()
  assert.equal(failed.status, 'error')
  assert.equal(failed.error, 'offline')
  assert.equal(failed.data, good.data, 'failed token refresh keeps the previous snapshot')
  await feed.refresh()
  assert.equal(feed.getSnapshot().status, 'ok')
  assert.equal(feed.getSnapshot().data.providers[0].total, 11)
  assert.equal(feed.getSnapshot().error, null)
  feed.dispose()
}

{
  const read = (values) => async (name) => (
    Object.prototype.hasOwnProperty.call(values, name) ? values[name] : undefined
  )
  const preflight = {
    workspaceId: 'ws_123',
    workspaceMemberId: 'member_1',
    balanceUsd: '12.34',
    codingPlan: {
      eligible: true,
      windows: [
        {
          policyId: 'policy_week',
          durationSeconds: 604800,
          usedCredits: '1234',
          remainingCredits: '48766',
          limitCredits: '50000',
          resetsAt: '2027-01-01T00:00:00.000Z',
        },
        {
          policyId: 'policy_five',
          durationSeconds: 18000,
          usedCredits: '10000',
          remainingCredits: '40000',
          limitCredits: '50000',
          resetsAt: '2026-12-24T20:00:00.000Z',
        },
      ],
    },
  }
  const wallet = {
    billingScopeVersion: 2,
    workspaceId: 'ws_123',
    workspaceMemberId: 'member_1',
    balanceUsd: '12.34',
  }

  assert.equal(hostTest.openDesignControlKey(' Bearer vela_ctrl_live '), 'vela_ctrl_live')
  assert.equal(hostTest.openDesignControlKey('sk-amr-inference-key'), null)
  assert.equal(hostTest.openDesignControlKey('has whitespace'), null)

  const parsed = hostTest.parseOpenDesignPreflight(preflight, 'ws_123')
  assert.ok(parsed)
  assert.equal(parsed.eligible, true)
  assert.equal(parsed.memberId, 'member_1')
  assert.equal(parsed.windows.fiveHour.percent, 20)
  assert.equal(parsed.windows.fiveHour.status, null)
  assert.equal(parsed.windows.fiveHour.resetsAt, Date.parse('2026-12-24T20:00:00.000Z'))
  assert.equal(parsed.windows.weekly.percent, 2.468)
  assert.equal(parsed.windows.weekly.resetsAt, Date.parse('2027-01-01T00:00:00.000Z'))
  assert.equal(Object.hasOwn(parsed.windows, 'monthly'), false, 'OpenDesign has no monthly window')
  assert.equal(parsed.balance.kind, 'wallet')
  assert.equal(parsed.balance.wallets[0].currency, 'USD')
  assert.equal(parsed.balance.wallets[0].balance, '12.34')

  const exhausted = hostTest.parseOpenDesignPreflight({
    ...preflight,
    codingPlan: {
      eligible: true,
      windows: [{
        policyId: 'policy_five',
        durationSeconds: 18000,
        usedCredits: '60000',
        remainingCredits: '0',
        limitCredits: '50000',
        resetsAt: null,
      }],
    },
  }, 'ws_123')
  assert.equal(exhausted.windows.fiveHour.percent, 100)
  assert.equal(exhausted.windows.fiveHour.status, 'exhausted')
  assert.equal(exhausted.windows.fiveHour.resetsAt, null)
  assert.equal(exhausted.windows.weekly, null, 'a missing weekly window stays visible as no data')

  const unknownDuration = hostTest.parseOpenDesignPreflight({
    ...preflight,
    codingPlan: {
      eligible: true,
      windows: [
        preflight.codingPlan.windows[1],
        { ...preflight.codingPlan.windows[1], policyId: 'policy_other', durationSeconds: 86400 },
      ],
    },
  }, 'ws_123')
  assert.equal(unknownDuration.windows.fiveHour.percent, 20)
  assert.equal(unknownDuration.windows.weekly, null)

  const noSubscription = hostTest.parseOpenDesignPreflight({
    ...preflight,
    codingPlan: { eligible: false, windows: [] },
  }, 'ws_123')
  assert.equal(noSubscription.eligible, false)
  assert.equal(noSubscription.windows, null)

  const invalidPreflights = [
    [{ ...preflight, workspaceId: 'other' }, 'outer workspace mismatch'],
    [{ ...preflight, codingPlan: { ...preflight.codingPlan, workspaceId: 'other' } }, 'inner workspace mismatch'],
    [{ ...preflight, workspaceMemberId: 'member_2', codingPlan: { ...preflight.codingPlan, workspaceMemberId: 'member_1' } }, 'member mismatch'],
    [{ ...preflight, codingPlan: { ...preflight.codingPlan, windows: [{ ...preflight.codingPlan.windows[0], remainingCredits: '1' }] } }, 'inconsistent credits'],
    [{ ...preflight, codingPlan: { ...preflight.codingPlan, windows: [{ ...preflight.codingPlan.windows[0], durationSeconds: 18000 }, { ...preflight.codingPlan.windows[0], policyId: 'policy_dup_duration', durationSeconds: 18000 }] } }, 'duplicate duration'],
    [{ ...preflight, codingPlan: { ...preflight.codingPlan, windows: [{ ...preflight.codingPlan.windows[0], resetsAt: 'not-a-date' }] } }, 'bad reset time'],
    [{ ...preflight, codingPlan: { eligible: true, windows: [] } }, 'eligible without windows'],
    [{ ...preflight, codingPlan: { eligible: false, windows: preflight.codingPlan.windows } }, 'ineligible with windows'],
    [{ ...preflight, codingPlan: { ...preflight.codingPlan, windows: [{ ...preflight.codingPlan.windows[0], policyId: '' }] } }, 'empty policy id'],
    [{ ...preflight, codingPlan: { ...preflight.codingPlan, windows: [{ ...preflight.codingPlan.windows[0], usedCredits: 'not-digits' }] } }, 'non-integer credits'],
  ]
  for (const [payload, label] of invalidPreflights) {
    assert.equal(hostTest.parseOpenDesignPreflight(payload, 'ws_123'), null, `reject ${label}`)
  }

  const parsedWallet = hostTest.parseOpenDesignWallet(wallet, 'ws_123')
  assert.equal(parsedWallet.memberId, 'member_1')
  assert.deepEqual(plain(parsedWallet.balance), {
    kind: 'wallet',
    wallets: [{ currency: 'USD', balance: '12.34' }],
    bonusWallets: [],
  })
  assert.equal(hostTest.parseOpenDesignWallet({ ...wallet, billingScopeVersion: 1 }, 'ws_123'), null)
  assert.equal(hostTest.parseOpenDesignWallet({ ...wallet, workspaceId: 'other' }, 'ws_123'), null)
  assert.equal(hostTest.parseOpenDesignWallet({ ...wallet, workspaceMemberId: '' }, 'ws_123'), null)
  assert.equal(hostTest.parseOpenDesignWallet({ ...wallet, balanceUsd: '-1' }, 'ws_123'), null)

  const successFetch = async (url, init) => {
    if (url.endsWith('/workspaces/current')) return response({ activeWorkspaceId: 'ws_123' })
    if (url.endsWith('/workspaces/ws_123/billing/preflight')) return response(preflight)
    if (url.endsWith('/workspaces/ws_123/wallet/balance')) return response(wallet)
    throw new Error(`unexpected URL ${url}`)
  }
  let seen = []
  const recordedFetch = async (url, init) => {
    seen.push({ url, headers: init.headers, redirect: init.redirect })
    return successFetch(url, init)
  }
  const success = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live' }),
    fetch: recordedFetch,
  })
  assert.equal(success.windowsError, null)
  assert.equal(success.balanceError, null)
  assert.equal(success.windows.fiveHour.percent, 20)
  assert.equal(success.windows.weekly.percent, 2.468)
  assert.equal(success.balance.wallets[0].balance, '12.34')
  assert.equal(success.balanceSource, 'wallet')
  assert.equal(seen.length, 3)
  const scoped = seen.filter((call) => call.url.includes('/workspaces/ws_123/'))
  assert.equal(scoped.length, 2)
  for (const call of scoped) {
    assert.equal(call.headers.authorization, 'Bearer vela_ctrl_live')
    assert.equal(call.headers['x-vela-workspace-id'], 'ws_123')
    assert.equal(call.redirect, 'error')
  }

  seen = []
  const explicit = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live', OPENDESIGN_WORKSPACE_ID: 'ws_123' }),
    fetch: async (url, init) => {
      seen.push(url)
      if (url.endsWith('/workspaces/ws_123/billing/preflight')) return response(preflight)
      if (url.endsWith('/workspaces/ws_123/wallet/balance')) return response(wallet)
      throw new Error(`unexpected URL ${url}`)
    },
  })
  assert.equal(explicit.windowsError, null)
  assert.equal(seen.some((url) => url.endsWith('/workspaces/current')), false)
  assert.equal(seen.length, 2)

  let deniedFetches = 0
  const missing = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPEN_DESIGN_API_KEY: 'sk-amr-inference-only' }),
    fetch: async () => { deniedFetches += 1; throw new Error('must not call upstream') },
  })
  assert.match(missing.windowsError, /OPENDESIGN_CONTROL_KEY/)
  assert.match(missing.balanceError, /OPENDESIGN_CONTROL_KEY/)
  assert.equal(missing.windows, null)
  assert.equal(missing.balance, null)
  assert.equal(deniedFetches, 0, 'the inference key is never sent to the control plane')

  const wrongKey = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'sk-amr-inference-only' }),
    fetch: async () => { deniedFetches += 1; throw new Error('must not call upstream') },
  })
  assert.match(wrongKey.windowsError, /不是有效的控制密钥/)
  assert.equal(deniedFetches, 0)

  const partialUsage = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live', OPENDESIGN_WORKSPACE_ID: 'ws_123' }),
    fetch: async (url) => {
      if (url.endsWith('/billing/preflight')) return response({}, 500)
      if (url.endsWith('/wallet/balance')) return response(wallet)
      throw new Error(`unexpected URL ${url}`)
    },
  })
  assert.equal(partialUsage.windows, null)
  assert.match(partialUsage.windowsError, /HTTP 500/)
  assert.equal(partialUsage.balance.wallets[0].balance, '12.34')
  assert.equal(partialUsage.balanceError, null)

  const partialWallet = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live', OPENDESIGN_WORKSPACE_ID: 'ws_123' }),
    fetch: async (url) => {
      if (url.endsWith('/billing/preflight')) return response({ ...preflight, balanceUsd: undefined })
      if (url.endsWith('/wallet/balance')) return response({}, 503)
      throw new Error(`unexpected URL ${url}`)
    },
  })
  assert.equal(partialWallet.windows.fiveHour.percent, 20)
  assert.equal(partialWallet.balance, null)
  assert.match(partialWallet.balanceError, /HTTP 503/)

  const fallbackBalance = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live', OPENDESIGN_WORKSPACE_ID: 'ws_123' }),
    fetch: async (url) => {
      if (url.endsWith('/billing/preflight')) return response(preflight)
      if (url.endsWith('/wallet/balance')) return response({}, 503)
      throw new Error(`unexpected URL ${url}`)
    },
  })
  assert.equal(fallbackBalance.windows.fiveHour.percent, 20)
  assert.equal(fallbackBalance.balance.wallets[0].balance, '12.34')
  assert.equal(fallbackBalance.balanceError, null)
  assert.equal(fallbackBalance.balanceSource, 'preflight')

  const rejected = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live', OPENDESIGN_WORKSPACE_ID: 'ws_123' }),
    fetch: async (url) => {
      if (url.endsWith('/billing/preflight') || url.endsWith('/wallet/balance')) return response({}, 401)
      throw new Error(`unexpected URL ${url}`)
    },
  })
  assert.equal(rejected.windows, null)
  assert.equal(rejected.balance, null)
  assert.match(rejected.windowsError, /凭据被拒绝.*HTTP 401/)
  assert.match(rejected.balanceError, /凭据被拒绝.*HTTP 401/)

  const mismatch = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live', OPENDESIGN_WORKSPACE_ID: 'ws_123' }),
    fetch: async (url) => {
      if (url.endsWith('/billing/preflight')) return response(preflight)
      if (url.endsWith('/wallet/balance')) return response({ ...wallet, workspaceMemberId: 'member_2' })
      throw new Error(`unexpected URL ${url}`)
    },
  })
  assert.equal(mismatch.windows, null)
  assert.equal(mismatch.balance, null)
  assert.match(mismatch.windowsError, /成员身份不一致/)

  const noPlan = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live', OPENDESIGN_WORKSPACE_ID: 'ws_123' }),
    fetch: async (url) => {
      if (url.endsWith('/billing/preflight')) {
        return response({ ...preflight, codingPlan: { eligible: false, windows: [] } })
      }
      if (url.endsWith('/wallet/balance')) return response(wallet)
      throw new Error(`unexpected URL ${url}`)
    },
  })
  assert.equal(noPlan.windows, null)
  assert.match(noPlan.windowsError, /没有生效/)
  assert.equal(noPlan.balance.wallets[0].balance, '12.34')
  assert.equal(noPlan.balanceError, null)

  const badJson = await hostTest.fetchOpenDesignQuota({
    readCredential: read({ OPENDESIGN_CONTROL_KEY: 'vela_ctrl_live', OPENDESIGN_WORKSPACE_ID: 'ws_123' }),
    fetch: async (url) => {
      if (url.endsWith('/billing/preflight')) {
        return { ok: true, status: 200, async json() { throw new SyntaxError('bad json') } }
      }
      if (url.endsWith('/wallet/balance')) return response(wallet)
      throw new Error(`unexpected URL ${url}`)
    },
  })
  assert.equal(badJson.windows, null)
  assert.match(badJson.windowsError, /返回不是 JSON/)
  assert.equal(badJson.balance.wallets[0].balance, '12.34')
}

{
  const calls = []
  const result = await hostTest.quotaSummary(4242, true, {
    sources: [{ id: 'open-design', name: 'Open Design' }],
    windowsFor: async () => { throw new Error('OpenDesign must use its combined loader') },
    balanceFor: async () => { throw new Error('OpenDesign must not use the DeepSeek account balance loader') },
    openDesignFor: async (now, fresh, since) => {
      calls.push({ now, fresh, since })
      return {
        windows: { fiveHour: { percent: 20 }, weekly: { percent: 2.468 } },
        windowsError: null,
        balance: { kind: 'wallet', wallets: [{ currency: 'USD', balance: '12.34' }], bonusWallets: [] },
        balanceError: null,
      }
    },
  }, 4000)
  assert.deepEqual(calls, [{ now: 4242, fresh: true, since: 4000 }])
  assert.equal(result.providers.length, 1)
  const provider = result.providers[0]
  assert.equal(provider.id, 'open-design')
  assert.equal(provider.name, 'Open Design')
  assert.equal(provider.windows.fiveHour.percent, 20)
  assert.equal(provider.windows.weekly.percent, 2.468)
  assert.equal(Object.hasOwn(provider.windows, 'monthly'), false)
  assert.equal(provider.balance.kind, 'wallet')
  assert.equal(provider.balance.wallets[0].balance, '12.34')
  assert.equal(provider.windowsError, null)
  assert.equal(provider.balanceError, null)
}

{
  const previousKey = process.env.OPENDESIGN_CONTROL_KEY
  const previousWorkspace = process.env.OPENDESIGN_WORKSPACE_ID
  const previousFetch = globalThis.fetch
  let loads = 0
  const preflight = {
    workspaceId: 'ws_cache',
    workspaceMemberId: 'member_cache',
    codingPlan: {
      eligible: true,
      windows: [{
        policyId: 'policy_five',
        durationSeconds: 18000,
        usedCredits: '1000',
        remainingCredits: '4000',
        limitCredits: '5000',
        resetsAt: '2026-12-24T20:00:00.000Z',
      }],
    },
  }
  const wallet = {
    billingScopeVersion: 2,
    workspaceId: 'ws_cache',
    workspaceMemberId: 'member_cache',
    balanceUsd: '0.50',
  }
  try {
    process.env.OPENDESIGN_CONTROL_KEY = 'vela_ctrl_cache'
    delete process.env.OPENDESIGN_WORKSPACE_ID
    globalThis.fetch = async (url) => {
      loads += 1
      if (url.endsWith('/workspaces/current')) return response({ activeWorkspaceId: 'ws_cache' })
      if (url.endsWith('/workspaces/ws_cache/billing/preflight')) return response(preflight)
      if (url.endsWith('/workspaces/ws_cache/wallet/balance')) return response(wallet)
      throw new Error(`unexpected URL ${url}`)
    }
    const started = 1_000_000
    const first = await hostTest.openDesignQuota(started, false, started)
    assert.equal(first.windows.fiveHour.percent, 20)
    assert.equal(first.balance.wallets[0].balance, '0.50')
    assert.equal(loads, 3)
    await hostTest.openDesignQuota(started + 59_999, false, started + 59_999)
    assert.equal(loads, 3, '60-second host cache is reused')
    const fresh = await hostTest.openDesignQuota(started + 60_000, true, started + 60_000)
    assert.equal(loads, 6, 'fresh=1 bypasses the cache once')
    assert.equal(fresh.balance.kind, 'wallet')
  } finally {
    if (previousKey === undefined) delete process.env.OPENDESIGN_CONTROL_KEY
    else process.env.OPENDESIGN_CONTROL_KEY = previousKey
    if (previousWorkspace === undefined) delete process.env.OPENDESIGN_WORKSPACE_ID
    else process.env.OPENDESIGN_WORKSPACE_ID = previousWorkspace
    globalThis.fetch = previousFetch
  }
}

console.log('quota-watch tests: PASS')
