window.__ModuleLoader__.load({
  id: 'dsh-quota-board',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { Fragment, useEffect, useId, useRef, useState, useSyncExternalStore } = React

    const NS = 'quota-board'
    const DATA_URL = '/quota-board/data.json'
    const TOKENS_URL = '/quota-board/tokens.json'
    const SIGNAL_URL = '/quota-board/events'
    const SIGNAL_EVENT = 'quota-changed'
    const REFRESH_MS = 30 * 60 * 1000
    const STALE_REFRESH_MS = 5 * 60 * 1000
    const SIGNAL_COALESCE_MS = 1000
    const SIGNAL_RETRY_MS = 30 * 1000
    const FETCH_TIMEOUT_MS = 15 * 1000
    const LEGACY_PANEL_ID = 'view-4a857444-quota-board'
    const WINDOWS = [
      { key: 'fiveHour', shortKey: 'fiveHourShort', labelKey: 'fiveHourLabel' },
      { key: 'weekly', shortKey: 'weekShort', labelKey: 'weekLabel' },
      { key: 'monthly', shortKey: 'monthShort', labelKey: 'monthLabel' },
    ]
    const HIDDEN_PROVIDER_IDS = new Set(['volcengine'])

    const DICT = {
      zh: {
        _lang: 'zh',
        remaining: '还剩',
        quotaRemainingTitle: '额度还剩',
        quotaOverviewTitle: '额度总览',
        otherQuotas: '其他额度',
        tightest: '最紧',
        sourceCount: '{n} 家',
        accountBadge: '账号',
        planBadge: '套餐',
        balance: '余额',
        currentProvider: '当前服务商',
        providerDetails: '服务商明细',
        switchProviders: '切换查看服务商',
        switchHint: '仅查看，不改当前模型',
        currentModelShort: '当前模型',
        officialQuota: '官方额度',
        accountBalance: '账户余额',
        quotaWindowSubtitle: '5 小时 / 周 / 月额度',
        quotaWindowsTemplate: '{windows}额度',
        planQuota: '套餐额度',
        balanceSubtitle: '账号余额 · 充值余额与赠金余额',
        walletBalance: '钱包余额',
        walletBalanceNote: '套餐额度用尽后按量扣费',
        warningTemplate: '{label}：{text}',
        usedWord: '已用',
        usedStrip: '已用 {n}%',
        usedValue: '已用 {n}%',
        remainingValue: '还剩 {n}%',
        tokenTitle: '本机 Token 用量',
        tokenScope: '累计 · 含缓存读取',
        tokenCalls: '{n} 次调用',
        tokenInput: '输入',
        tokenOutput: '输出',
        tokenCacheRead: '缓存读取',
        tokenNotice: '只计本机 DSH 会话；服务商账单可能包含其他客户端。',
        tokenLoading: '正在读取本机 Token 统计…',
        tokenUnavailable: '本机 Token 统计暂不可用',
        tokenStale: '本机 Token 刷新失败，显示上次结果',
        fiveHourShort: '5 小时',
        weekShort: '周',
        monthShort: '月',
        fiveHourLabel: '5 小时额度',
        weekLabel: '周额度',
        monthLabel: '月额度',
        usedPct: '已用 {n}%',
        exhausted: '已用尽',
        resetsIn: '{time}后重置',
        resetsNow: '即将重置',
        exhaustedRecover: '已用尽 · {time}后恢复',
        durationDays: '{d} 天',
        durationDaysHours: '{d} 天 {h} 小时',
        durationHours: '{h} 小时',
        durationHoursMinutes: '{h} 小时 {m} 分钟',
        durationMinutes: '{m} 分钟',
        durationSoon: '不到 1 分钟',
        resetUnknown: '重置时间未知',
        currentModelPlan: '当前模型所用套餐',
        currentModelAccount: '当前模型所用账号',
        updatedAt: '更新于 {time}',
        refreshEvery: '每 30 分钟自动刷新 · 任务结束后更新',
        stale: '刷新失败，显示上次结果',
        staleAt: '刷新失败，显示 {time} 的结果',
        staleTag: '上次结果',
        staleTagShort: '上次',
        refreshFailed: '额度刷新失败',
        unavailable: '额度暂不可用',
        quotaDetails: '额度详情',
        expandHint: '点击查看明细',
        collapseHint: '点击收起明细',
        noValue: '—',
        noWindowData: '暂无数据',
        rechargeBalance: '充值余额',
        bonusBalance: '赠金余额',
      },
      en: {
        _lang: 'en',
        remaining: 'left',
        quotaRemainingTitle: 'Quota remaining',
        quotaOverviewTitle: 'Quota overview',
        otherQuotas: 'Other quotas',
        tightest: 'lowest',
        sourceCount: '{n} providers',
        accountBadge: 'Account',
        planBadge: 'Plan',
        balance: 'Balance',
        currentProvider: 'Current provider',
        providerDetails: 'Provider details',
        switchProviders: 'Switch provider to inspect',
        switchHint: 'Viewing only · model unchanged',
        currentModelShort: 'Current model',
        officialQuota: 'Official quota',
        accountBalance: 'Account balance',
        quotaWindowSubtitle: '5-hour / weekly / monthly quota',
        quotaWindowsTemplate: '{windows} quota',
        planQuota: 'Plan quota',
        balanceSubtitle: 'Account balance · recharge and bonus',
        walletBalance: 'Wallet balance',
        walletBalanceNote: 'Pay-as-you-go once plan quota runs out',
        warningTemplate: '{label}: {text}',
        usedWord: 'used',
        usedStrip: '{n}% used',
        usedValue: '{n}% used',
        remainingValue: '{n}% left',
        tokenTitle: 'Local token usage',
        tokenScope: 'Cumulative · incl. cache reads',
        tokenCalls: '{n} calls',
        tokenInput: 'Input',
        tokenOutput: 'Output',
        tokenCacheRead: 'Cache reads',
        tokenNotice: 'Local DSH sessions only; provider billing may include other clients.',
        tokenLoading: 'Reading local token usage…',
        tokenUnavailable: 'Local token usage is unavailable',
        tokenStale: 'Local token refresh failed — showing last result',
        fiveHourShort: '5h',
        weekShort: 'Weekly',
        monthShort: 'Monthly',
        fiveHourLabel: '5-hour quota',
        weekLabel: 'Weekly quota',
        monthLabel: 'Monthly quota',
        usedPct: '{n}% used',
        exhausted: 'Depleted',
        resetsIn: 'resets in {time}',
        resetsNow: 'resetting soon',
        exhaustedRecover: 'Depleted · resets in {time}',
        durationDays: '{d}d',
        durationDaysHours: '{d}d {h}h',
        durationHours: '{h}h',
        durationHoursMinutes: '{h}h {m}m',
        durationMinutes: '{m}m',
        durationSoon: '<1m',
        resetUnknown: 'Reset time unknown',
        currentModelPlan: 'current model plan',
        currentModelAccount: 'current model account',
        updatedAt: 'Updated {time}',
        refreshEvery: 'refreshes every 30 min and after tasks',
        stale: 'Refresh failed — showing last result',
        staleAt: 'Refresh failed — showing result from {time}',
        staleTag: 'Last result',
        staleTagShort: 'Last',
        refreshFailed: 'Quota refresh failed',
        unavailable: 'Quota unavailable',
        quotaDetails: 'Quota details',
        expandHint: 'click for details',
        collapseHint: 'click to collapse',
        noValue: '—',
        noWindowData: 'No data',
        rechargeBalance: 'Recharge balance',
        bonusBalance: 'Bonus balance',
      },
    }

    function formatText(template, values) {
      if (typeof template !== 'string') return ''
      if (!values) return template
      return template.replace(/\{(\w+)\}/g, (match, key) => (
        Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match
      ))
    }

    function remainingOfWindow(entry) {
      if (!entry || typeof entry.percent !== 'number' || !Number.isFinite(entry.percent)) return null
      const used = Math.min(100, Math.max(0, Math.round(entry.percent)))
      const remaining = 100 - used
      return {
        used,
        remaining,
        tone: remaining <= 0 ? 'danger' : remaining <= 20 ? 'warn' : 'ok',
      }
    }

    function toneForRemaining(remaining) {
      if (typeof remaining !== 'number' || !Number.isFinite(remaining)) return 'ok'
      if (remaining <= 0) return 'danger'
      if (remaining <= 20) return 'warn'
      return 'ok'
    }

    function toneForUsed(used) {
      if (typeof used !== 'number' || !Number.isFinite(used)) return 'ok'
      if (used >= 100) return 'danger'
      if (used >= 80) return 'warn'
      return 'ok'
    }

    function compactTokens(value, reference = value) {
      const n = Number(value)
      const ref = Number(reference)
      if (!Number.isFinite(n) || n < 0 || !Number.isFinite(ref)) return '—'
      const units = ref >= 1e9
        ? { divisor: 1e9, suffix: 'B' }
        : ref >= 1e6
          ? { divisor: 1e6, suffix: 'M' }
          : ref >= 1e3
            ? { divisor: 1e3, suffix: 'K' }
            : { divisor: 1, suffix: '' }
      if (units.divisor === 1) return String(Math.round(n))
      return `${(n / units.divisor).toFixed(3).replace(/\.?0+$/, '')}${units.suffix}`
    }

    function tokenNumbers(providerId, data) {
      if (!data || !Array.isArray(data.providers)) return null
      const entry = data.providers.find((candidate) => candidate && candidate.id === providerId) || {}
      const number = (key) => {
        const value = Number(entry[key])
        return Number.isFinite(value) && value >= 0 ? value : 0
      }
      const input = number('input')
      const output = number('output')
      const cacheRead = number('cacheRead')
      const total = Number.isFinite(Number(entry.total)) ? Number(entry.total) : input + output + cacheRead
      return { calls: number('calls'), input, output, cacheRead, total }
    }

    function windowAmountText(entry) {
      const amount = entry && entry.amount
      if (!amount || typeof amount !== 'object') return null
      const used = Number(amount.used)
      const limit = Number(amount.limit)
      if (!Number.isFinite(used) || !Number.isFinite(limit)) return null
      const currency = amount.currency || 'USD'
      return `${money({ currency, balance: used })} / ${money({ currency, balance: limit })}`
    }

    function durationParts(resetsAt, now) {
      let at = Number.NaN
      if (typeof resetsAt === 'number') at = resetsAt
      else if (typeof resetsAt === 'string') at = Date.parse(resetsAt)
      if (!Number.isFinite(at)) return null
      const diff = at - now
      if (diff <= 0) return { overdue: true, days: 0, hours: 0, minutes: 0 }
      const totalMinutes = Math.max(1, Math.floor(diff / 60000))
      return {
        overdue: false,
        days: Math.floor(totalMinutes / 1440),
        hours: Math.floor((totalMinutes % 1440) / 60),
        minutes: totalMinutes % 60,
      }
    }

    function durationWords(parts, tr) {
      if (parts.days > 0) {
        return parts.hours > 0
          ? tr('durationDaysHours', { d: parts.days, h: parts.hours })
          : tr('durationDays', { d: parts.days })
      }
      if (parts.hours > 0) {
        return parts.minutes > 0
          ? tr('durationHoursMinutes', { h: parts.hours, m: parts.minutes })
          : tr('durationHours', { h: parts.hours })
      }
      if (parts.minutes > 0) return tr('durationMinutes', { m: parts.minutes })
      return tr('durationSoon')
    }

    function resetPhrase(resetsAt, now, tr, exhausted) {
      const parts = durationParts(resetsAt, now)
      if (!parts) return exhausted ? tr('exhausted') : null
      if (parts.overdue) return exhausted ? tr('exhausted') : tr('resetsNow')
      const words = durationWords(parts, tr)
      return formatText(tr(exhausted ? 'exhaustedRecover' : 'resetsIn'), { time: words })
    }

    function hasWindowData(windows) {
      return Boolean(windows) && WINDOWS.some((def) => remainingOfWindow(windows[def.key]) !== null)
    }

    function money(wallet) {
      if (!wallet) return ''
      const symbol = wallet.currency === 'USD' ? '$' : wallet.currency === 'CNY' ? '¥' : `${wallet.currency || ''} `
      const value = Number(wallet.balance)
      return `${symbol}${Number.isFinite(value) ? value.toFixed(2) : wallet.balance}`
    }

    function balanceGroups(balance) {
      if (!balance) return []
      const isWallet = balance.kind === 'wallet'
      const normal = Array.isArray(balance.wallets)
        ? balance.wallets.filter((wallet) => wallet && wallet.balance !== null && wallet.balance !== undefined)
        : []
      const bonus = Array.isArray(balance.bonusWallets)
        ? balance.bonusWallets.filter((wallet) => wallet && wallet.balance !== null && wallet.balance !== undefined)
        : []
      const groups = []
      if (normal.length > 0) {
        groups.push({
          key: isWallet ? 'wallet' : 'recharge',
          labelKey: isWallet ? 'walletBalance' : 'rechargeBalance',
          value: normal.map(money).join(' · '),
        })
      }
      if (bonus.length > 0) groups.push({ key: 'bonus', labelKey: 'bonusBalance', value: bonus.map(money).join(' · ') })
      return groups
    }

    function windowDefsFor(provider) {
      const windows = provider && provider.windows
      if (!windows || typeof windows !== 'object') return WINDOWS
      const present = WINDOWS.filter((def) => Object.prototype.hasOwnProperty.call(windows, def.key))
      return present.length > 0 ? present : WINDOWS
    }

    function windowSubtitle(provider, tr) {
      const windows = provider && provider.windows
      if (!windows || typeof windows !== 'object') return tr('quotaWindowSubtitle')
      const defs = windowDefsFor(provider)
      if (defs.length === WINDOWS.length) return tr('quotaWindowSubtitle')
      const names = defs.map((def) => tr(def.shortKey)).join(' / ')
      const base = formatText(tr('quotaWindowsTemplate'), { windows: names })
      return balanceGroups(provider.balance).length > 0 ? `${base} · ${tr('walletBalance')}` : base
    }

    function providerKind(provider) {
      if (!provider) return null
      if (hasWindowData(provider.windows)) return 'windows'
      if (balanceGroups(provider.balance).length > 0) return 'balance'
      if (typeof provider.windowsError === 'string' && provider.windowsError.length > 0) return 'error'
      if (typeof provider.balanceError === 'string' && provider.balanceError.length > 0) return 'error'
      return null
    }

    function mergeProviderPayload(previous, next, at) {
      if (!next || !Array.isArray(next.providers)) return previous || next
      const stamp = typeof at === 'number' && Number.isFinite(at) ? at : null
      const oldProviders = new Map(
        ((previous && Array.isArray(previous.providers) && previous.providers) || []).map((provider) => [provider.id, provider]),
      )
      return {
        ...next,
        providers: next.providers.map((provider) => {
          const old = oldProviders.get(provider.id)
          const merged = { ...provider }
          if (hasWindowData(provider.windows)) {
            if (stamp !== null) merged.windowAt = stamp
          } else if (old && provider.windowsError && hasWindowData(old.windows)) {
            merged.windows = old.windows
            merged.windowStale = true
            merged.windowAt = old.windowAt ?? old.windowStaleAt ?? (previous && previous.receivedAt) ?? null
          }
          if (balanceGroups(provider.balance).length > 0) {
            if (stamp !== null) merged.balanceAt = stamp
          } else if (old && provider.balanceError && balanceGroups(old.balance).length > 0) {
            merged.balance = old.balance
            merged.balanceStale = true
            merged.balanceAt = old.balanceAt ?? old.balanceStaleAt ?? (previous && previous.receivedAt) ?? null
          }
          return merged
        }),
      }
    }

    function createQuotaFeed(options) {
      const opts = options || {}
      const fetchImpl = opts.fetchImpl || ((url, init) => fetch(url, init))
      const getNow = opts.now || (() => Date.now())
      const intervalMs = opts.intervalMs || REFRESH_MS
      const staleAfterMs = opts.staleAfterMs || STALE_REFRESH_MS
      const signalCoalesceMs = opts.signalCoalesceMs ?? SIGNAL_COALESCE_MS
      const signalRetryMs = opts.signalRetryMs ?? SIGNAL_RETRY_MS
      const fetchTimeoutMs = opts.fetchTimeoutMs ?? FETCH_TIMEOUT_MS
      const doc = opts.document || (typeof document !== 'undefined' ? document : null)
      const EventSourceImpl = opts.EventSource !== undefined
        ? opts.EventSource
        : (typeof document !== 'undefined' && typeof EventSource !== 'undefined' ? EventSource : null)
      const listeners = new Set()
      let snapshot = { status: 'idle', data: null, error: null, receivedAt: 0 }
      let timer = null
      let visibleListener = null
      let inFlight = null
      let inFlightController = null
      let inFlightTimeout = null
      let queuedFresh = null
      let started = false
      let signalSource = null
      let signalTimer = null
      let signalRetryTimer = null
      let signalSince = null
      let signalNeedsCatchup = false

      function publish(patch) {
        snapshot = { ...snapshot, ...patch }
        for (const listener of [...listeners]) listener()
      }

      function refresh(options) {
        const fresh = Boolean(options && options.fresh)
        const since = fresh && Number.isFinite(options && options.since) ? options.since : null
        if (inFlight) {
          if (fresh) {
            if (queuedFresh === null) queuedFresh = { since }
            else if (since === null) queuedFresh.since = null
            else if (queuedFresh.since !== null) queuedFresh.since = Math.max(queuedFresh.since, since)
          }
          return inFlight
        }
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        let timedOut = false
        const timeoutId = controller && fetchTimeoutMs > 0
          ? setTimeout(() => {
            timedOut = true
            try { controller.abort() } catch (_error) {}
          }, fetchTimeoutMs)
          : null
        const current = (async () => {
          try {
            const suffix = since === null ? '?fresh=1' : `?fresh=1&since=${encodeURIComponent(Math.floor(since))}`
            const url = fresh ? `${DATA_URL}${suffix}` : DATA_URL
            const response = await fetchImpl(url, {
              cache: 'no-store',
              signal: controller ? controller.signal : undefined,
            })
            if (controller && controller.signal.aborted) return snapshot
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            const payload = await response.json()
            if (controller && controller.signal.aborted) return snapshot
            if (!payload || typeof payload !== 'object' || !Array.isArray(payload.providers)) {
              throw new Error('Invalid quota response')
            }
            const receivedAt = getNow()
            publish({
              status: 'ok',
              data: mergeProviderPayload(snapshot.data, payload, receivedAt),
              error: null,
              receivedAt,
            })
          } catch (error) {
            if (controller && controller.signal.aborted && !timedOut) return snapshot
            publish({
              status: snapshot.data ? 'stale' : 'error',
              error: timedOut ? 'Request timed out' : (error && error.message) || String(error),
            })
          }
          return snapshot
        })()
        inFlight = current
        inFlightController = controller
        inFlightTimeout = timeoutId
        const finish = () => {
          if (timeoutId !== null) clearTimeout(timeoutId)
          if (inFlightTimeout === timeoutId) inFlightTimeout = null
          if (inFlight !== current) return
          inFlight = null
          inFlightController = null
          if (queuedFresh !== null) {
            const nextSince = queuedFresh.since
            queuedFresh = null
            if (started && isVisible()) {
              void refresh(nextSince === null ? { fresh: true } : { fresh: true, since: nextSince })
            }
          }
        }
        void current.then(finish, finish)
        return current
      }

      function isVisible() {
        return !doc || doc.visibilityState === 'visible'
      }

      function dataNeedsRefresh() {
        return shouldRefreshOnDemand(snapshot.receivedAt, getNow(), staleAfterMs)
      }

      function armTimer() {
        if (timer === null) timer = setInterval(() => { void refresh() }, intervalMs)
      }

      function disarmTimer() {
        if (timer !== null) clearInterval(timer)
        timer = null
      }

      function abortInFlight() {
        if (!inFlight) return
        if (inFlightTimeout !== null) clearTimeout(inFlightTimeout)
        inFlightTimeout = null
        const controller = inFlightController
        inFlight = null
        inFlightController = null
        if (controller) {
          try { controller.abort() } catch (_error) {}
        }
      }

      function disconnectSignal() {
        if (signalTimer !== null) clearTimeout(signalTimer)
        signalTimer = null
        signalSince = null
        signalNeedsCatchup = false
        if (signalRetryTimer !== null) clearTimeout(signalRetryTimer)
        signalRetryTimer = null
        if (signalSource) {
          const source = signalSource
          signalSource = null
          try {
            if (typeof source.close === 'function') source.close()
          } catch (_error) {}
        }
      }

      function scheduleSignalRetry() {
        if (signalRetryTimer !== null || !started || !isVisible() || !EventSourceImpl) return
        signalRetryTimer = setTimeout(() => {
          signalRetryTimer = null
          connectSignal()
        }, signalRetryMs)
      }

      function connectSignal() {
        if (!EventSourceImpl || !started || !isVisible() || signalSource) return
        let source
        try {
          source = new EventSourceImpl(SIGNAL_URL)
        } catch (_error) {
          signalNeedsCatchup = true
          scheduleSignalRetry()
          return
        }
        signalSource = source
        source.onopen = () => {
          if (signalSource !== source || !signalNeedsCatchup) return
          signalNeedsCatchup = false
          if (started && isVisible()) void refresh({ fresh: true })
        }
        if (typeof source.addEventListener === 'function') {
          source.addEventListener(SIGNAL_EVENT, (message) => {
            if (!started || !isVisible()) return
            let at = null
            try {
              const payload = JSON.parse(message && message.data)
              if (Number.isFinite(payload && payload.at)) at = payload.at
            } catch (_error) {}
            if (at !== null) signalSince = signalSince === null ? at : Math.max(signalSince, at)
            if (signalTimer !== null) return
            signalTimer = setTimeout(() => {
              signalTimer = null
              const since = signalSince
              signalSince = null
              if (started && isVisible()) {
                void refresh(since === null ? { fresh: true } : { fresh: true, since })
              }
            }, signalCoalesceMs)
          })
        }
        source.onerror = () => {
          if (signalSource !== source) return
          signalSource = null
          signalNeedsCatchup = true
          try {
            if (typeof source.close === 'function') source.close()
          } catch (_error) {}
          scheduleSignalRetry()
        }
      }

      function resumeVisible() {
        armTimer()
        const needsData = dataNeedsRefresh()
        const catchup = needsData && signalNeedsCatchup
        if (catchup) signalNeedsCatchup = false
        connectSignal()
        if (needsData) void refresh(catchup ? { fresh: true } : undefined)
      }

      function start() {
        if (started) return
        started = true
        if (doc) {
          visibleListener = () => {
            if (!started) return
            if (isVisible()) {
              resumeVisible()
            } else {
              disarmTimer()
              queuedFresh = null
              disconnectSignal()
              abortInFlight()
            }
          }
          doc.addEventListener('visibilitychange', visibleListener)
        }
        if (isVisible()) resumeVisible()
      }

      function stop() {
        if (!started) return
        started = false
        disarmTimer()
        disconnectSignal()
        queuedFresh = null
        signalNeedsCatchup = false
        abortInFlight()
        if (doc && visibleListener) doc.removeEventListener('visibilitychange', visibleListener)
        visibleListener = null
      }

      function subscribe(listener) {
        listeners.add(listener)
        if (listeners.size === 1) start()
        return () => {
          listeners.delete(listener)
          if (listeners.size === 0) stop()
        }
      }

      function dispose() {
        stop()
        listeners.clear()
      }

      return {
        getSnapshot: () => snapshot,
        subscribe,
        refresh,
        dispose,
      }
    }

    function createTokenFeed(options = {}) {
      const fetchImpl = options.fetchImpl || ((url, init) => fetch(url, init))
      const now = options.now || (() => Date.now())
      let snapshot = { status: 'idle', data: null, error: null, receivedAt: 0 }
      let inFlight = null
      const listeners = new Set()

      function notify() {
        for (const listener of [...listeners]) listener()
      }

      async function load() {
        try {
          const init = { cache: 'no-store' }
          if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
            init.signal = AbortSignal.timeout(FETCH_TIMEOUT_MS)
          }
          const response = await fetchImpl(TOKENS_URL, init)
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const data = await response.json()
          if (!data || !Array.isArray(data.providers)) throw new Error('Token 统计返回结构无法识别')
          snapshot = { status: 'ok', data, error: null, receivedAt: now() }
        } catch (error) {
          snapshot = {
            ...snapshot,
            status: 'error',
            error: String((error && error.message) || error),
          }
        } finally {
          inFlight = null
          notify()
        }
        return snapshot
      }

      function refresh() {
        if (inFlight) return inFlight
        inFlight = load()
        return inFlight
      }

      function subscribe(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }

      return {
        getSnapshot: () => snapshot,
        subscribe,
        refresh,
        dispose() { listeners.clear() },
      }
    }

    function formatClock(timestamp, lang) {
      if (!timestamp) return '—'
      try {
        return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date(timestamp))
      } catch (_error) {
        return '—'
      }
    }

    function shouldRefreshOnDemand(receivedAt, now, staleAfterMs = STALE_REFRESH_MS) {
      return !receivedAt || now - receivedAt >= staleAfterMs
    }

    const CSS = `
.dsh-quota-watch {
  --quota-normal-tone: color-mix(in srgb, var(--dsw-alias-state-business-primary) 75%, var(--dsw-alias-label-primary));
  --quota-warn-tone: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, var(--dsw-alias-label-primary));
  --quota-danger-tone: color-mix(in srgb, var(--dsw-alias-state-error-primary) 60%, var(--dsw-alias-label-primary));
  --quota-tone: var(--quota-normal-tone);
  position: relative;
  width: calc(100% - var(--dsh-composer-side-clearance) - var(--dsh-composer-side-clearance));
  max-width: var(--dsh-composer-card-max-width);
  margin: 0 auto;
  display: flex;
  justify-content: flex-end;
  container-type: inline-size;
  container-name: dsh-quota-watch;
  box-sizing: border-box;
  font: inherit;
  line-height: 1.4;
}
.dsh-quota-watch[data-tone="warn"] { --quota-tone: var(--quota-warn-tone); }
.dsh-quota-watch[data-tone="danger"] { --quota-tone: var(--quota-danger-tone); }
.dsh-quota-watch *,
.dsh-quota-watch *::before,
.dsh-quota-watch *::after { box-sizing: border-box; }
.dsh-quota-watch-strip {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  height: 32px;
  min-height: 32px;
  padding: 0 8px 0 9px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 11px;
  background: var(--dsw-alias-bg-layer-1);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 4%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-shadow-lv1);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  appearance: none;
  transition: background-color .14s ease, border-color .14s ease, box-shadow .14s ease;
}
.dsh-quota-watch-strip:hover {
  border-color: var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1));
}
.dsh-quota-watch-strip:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dsh-quota-watch-gauge {
  --quota-remain: 0;
  width: 15px;
  height: 15px;
  flex: none;
  margin-right: 7px;
  border-radius: 50%;
  background: conic-gradient(var(--quota-tone) calc(var(--quota-remain) * 1%), var(--dsw-alias-border-l3) 0);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px));
}
.dsh-quota-watch-coin,
.dsh-quota-watch-alert {
  width: 15px;
  height: 15px;
  flex: none;
  margin-right: 7px;
  display: grid;
  place-items: center;
  border: 1px solid var(--quota-tone);
  border-radius: 50%;
  color: var(--quota-tone);
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
}
.dsh-quota-watch-alert { font-size: 10px; font-weight: 750; }
.dsh-quota-watch-provider {
  min-width: 0;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 650;
}
.dsh-quota-watch-word {
  margin-left: 7px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}
.dsh-quota-watch-divider {
  width: 1px;
  height: 13px;
  flex: none;
  margin: 0 9px 0 10px;
  background: var(--dsw-alias-border-l3);
}
.dsh-quota-watch-primary-full { display: inline-flex; align-items: baseline; white-space: nowrap; }
.dsh-quota-watch-primary-compact { display: none; align-items: baseline; white-space: nowrap; }
.dsh-quota-watch-metrics { display: inline-flex; align-items: baseline; min-width: 0; white-space: nowrap; }
.dsh-quota-watch-item { display: inline-flex; align-items: baseline; margin-right: 12px; white-space: nowrap; }
.dsh-quota-watch-metrics .dsh-quota-watch-item:last-child { margin-right: 0; }
.dsh-quota-watch-label { color: var(--dsw-alias-label-secondary); font-size: 11.5px; margin-right: 4px; }
.dsh-quota-watch-value { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 650; font-variant-numeric: tabular-nums; letter-spacing: .005em; }
.dsh-quota-watch-value b { font-weight: inherit; }
.dsh-quota-watch-unit { font-size: 10.5px; font-weight: 600; margin-left: 1px; }
.dsh-quota-watch-item.is-warn .dsh-quota-watch-label,
.dsh-quota-watch-item.is-warn .dsh-quota-watch-value { color: var(--quota-tone); }
.dsh-quota-watch-item.is-danger .dsh-quota-watch-label,
.dsh-quota-watch-item.is-danger .dsh-quota-watch-value { color: var(--quota-tone); }
.dsh-quota-watch-item.is-empty .dsh-quota-watch-value { color: var(--dsw-alias-label-secondary); }
.dsh-quota-watch-note { display: none; margin-left: 5px; font-size: 10.5px; font-weight: 600; color: var(--quota-tone); }
.dsh-quota-watch-item.is-danger .dsh-quota-watch-note { display: inline; }
.dsh-quota-watch-other-stack { display: inline-flex; flex: 0 1 auto; align-items: baseline; min-width: 0; overflow: hidden; white-space: nowrap; }
.dsh-quota-watch-other { display: inline-flex; align-items: baseline; white-space: nowrap; }
.dsh-quota-watch-other-name { color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 620; letter-spacing: .005em; white-space: nowrap; }
.dsh-quota-watch-other-word { margin-left: 6px; white-space: nowrap; }
.dsh-quota-watch-other-value { margin-left: 3px; color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 680; font-variant-numeric: tabular-nums; letter-spacing: .005em; white-space: nowrap; }
.dsh-quota-watch-other-metric { display: inline-flex; align-items: baseline; margin-left: 3px; white-space: nowrap; }
.dsh-quota-watch-other.is-warn .dsh-quota-watch-label,
.dsh-quota-watch-other.is-warn .dsh-quota-watch-value { color: var(--quota-warn-tone); }
.dsh-quota-watch-other.is-danger .dsh-quota-watch-label,
.dsh-quota-watch-other.is-danger .dsh-quota-watch-value { color: var(--quota-danger-tone); }
.dsh-quota-watch-other-sep { margin: 0 6px; color: var(--dsw-alias-label-secondary); }
.dsh-quota-watch-stale-tag {
  display: inline-flex;
  align-items: center;
  height: 18px;
  flex: none;
  margin-left: 8px;
  padding: 0 6px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--quota-warn-tone) 14%, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.dsh-quota-watch-stale-short { display: none; }
.dsh-quota-watch-chevron {
  width: 14px;
  height: 14px;
  flex: none;
  margin-left: 1px;
  color: var(--dsw-alias-label-secondary);
  transition: transform .16s ease;
}
.dsh-quota-watch[data-open="true"] .dsh-quota-watch-chevron { transform: rotate(180deg); }
.dsh-quota-watch[data-mode="error"] .dsh-quota-watch-word { color: var(--quota-tone); font-weight: 550; }
.dsh-quota-watch-panel {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  z-index: 30;
  width: 388px;
  max-width: min(388px, calc(100vw - 24px));
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-shadow-lv3);
  animation: dsh-quota-watch-in .14s ease-out;
}
.dsh-quota-watch-panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 15px 17px 12px 18px; }
.dsh-quota-watch-panel-heading { min-width: 0; }
.dsh-quota-watch-panel-count { flex: none; padding-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; white-space: nowrap; }
.dsh-quota-watch-panel-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 650; line-height: 1.3; letter-spacing: -.01em; }
.dsh-quota-watch-panel-sub { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; }
.dsh-quota-watch-provider-pill {
  display: inline-flex;
  align-items: center;
  height: 19px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  font-weight: 550;
  white-space: nowrap;
}
.dsh-quota-watch-panel-body { padding: 0 18px 4px; }
.dsh-quota-watch-row { --quota-tone: var(--quota-normal-tone); padding: 10px 0 12px; }
.dsh-quota-watch-row + .dsh-quota-watch-row { border-top: 1px solid var(--dsw-alias-border-l1); }
.dsh-quota-watch-row.is-warn { --quota-tone: var(--quota-warn-tone); }
.dsh-quota-watch-row.is-danger { --quota-tone: var(--quota-danger-tone); }
.dsh-quota-watch-row-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
.dsh-quota-watch-row-label { color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; }
.dsh-quota-watch-row-value { color: var(--quota-tone); font-size: 19px; font-weight: 680; line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: -.02em; white-space: nowrap; }
.dsh-quota-watch-row-value b { font-weight: inherit; }
.dsh-quota-watch-row-unit { font-size: 12px; font-weight: 600; margin-left: 1px; }
.dsh-quota-watch-row.is-empty .dsh-quota-watch-row-value { color: var(--dsw-alias-label-secondary); font-size: 15px; }
.dsh-quota-watch-track { height: 6px; overflow: hidden; border-radius: 999px; background: var(--dsw-alias-border-l2); }
.dsh-quota-watch-fill { display: block; height: 100%; border-radius: inherit; background: var(--quota-tone); transition: width .22s ease; }
.dsh-quota-watch-row-foot { display: flex; justify-content: space-between; gap: 12px; margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-variant-numeric: tabular-nums; }
.dsh-quota-watch-panel-balance { display: flex; flex-direction: column; gap: 10px; padding: 3px 18px 15px; }
.dsh-quota-watch-balance-row { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.dsh-quota-watch-balance-value { color: var(--dsw-alias-label-primary); font-weight: 650; font-variant-numeric: tabular-nums; text-align: right; overflow-wrap: anywhere; }
.dsh-quota-watch-panel-error { padding: 2px 18px 16px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
.dsh-quota-watch-panel-others { padding: 0 18px 14px; }
.dsh-quota-watch-others-title { padding: 10px 0 8px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 600; letter-spacing: .02em; }
.dsh-quota-watch-other-card { padding: 10px 12px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.dsh-quota-watch-other-card + .dsh-quota-watch-other-card { margin-top: 8px; }
.dsh-quota-watch-other-card-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.dsh-quota-watch-other-card-name { color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 650; }
.dsh-quota-watch-other-card-head .dsh-quota-watch-stale-tag { margin-left: 0; }
.dsh-quota-watch-other-wallets { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px 30px; }
.dsh-quota-watch-other-wallet { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-quota-watch-other-wallet-label { color: var(--dsw-alias-label-secondary); font-size: 10.5px; }
.dsh-quota-watch-other-wallet-value { color: var(--dsw-alias-label-primary); font-size: 19px; font-weight: 680; line-height: 1.15; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.dsh-quota-watch-other-wallet.is-bonus .dsh-quota-watch-other-wallet-value { color: var(--dsw-alias-label-secondary); font-size: 15px; line-height: 1.45; font-weight: 620; }
.dsh-quota-watch-other-windows .dsh-quota-watch-row { padding: 8px 0; }
.dsh-quota-watch-other-windows .dsh-quota-watch-row:first-child { padding-top: 2px; }
.dsh-quota-watch-other-windows .dsh-quota-watch-row:last-child { padding-bottom: 2px; }
.dsh-quota-watch-panel-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 34px;
  padding: 7px 18px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  line-height: 1.4;
}
.dsh-quota-watch-source { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dsh-quota-watch-dot { width: 5px; height: 5px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-success-primary); }
.dsh-quota-watch-panel-foot.is-stale .dsh-quota-watch-dot { background: var(--quota-warn-tone); }
.dsh-quota-watch-panel-foot.is-stale .dsh-quota-watch-source { color: var(--quota-warn-tone); font-weight: 550; }
.dsh-quota-watch-foot-note { flex: none; }
@keyframes dsh-quota-watch-in {
  from { opacity: 0; transform: translateY(4px) scale(.985); }
  to { opacity: 1; transform: none; }
}
@container dsh-quota-watch (max-width: 648px) {
  .dsh-quota-watch-primary-full { display: none; }
  .dsh-quota-watch-primary-compact { display: inline-flex; }
  .dsh-quota-watch-provider { max-width: 96px; }
  .dsh-quota-watch-item { margin-right: 8px; }
  .dsh-quota-watch-word { margin-left: 5px; font-size: 10.5px; }
  .dsh-quota-watch-divider { margin: 0 6px; }
  .dsh-quota-watch-primary-compact .dsh-quota-watch-metrics { margin-left: 2px; }
  .dsh-quota-watch-primary-compact .dsh-quota-watch-note { display: none; }
  .dsh-quota-watch-stale-long { display: none; }
  .dsh-quota-watch-stale-short { display: inline; }
  .dsh-quota-watch[data-stale="true"] .dsh-quota-watch-primary-compact .dsh-quota-watch-word,
  .dsh-quota-watch[data-stale="true"] .dsh-quota-watch-other-word { display: none; }
  .dsh-quota-watch[data-stale="true"][data-mode="balance"] .dsh-quota-watch-word { display: none; }
  .dsh-quota-watch[data-stale="true"] .dsh-quota-watch-primary-compact .dsh-quota-watch-metrics { margin-left: 4px; }
  .dsh-quota-watch[data-stale="true"] .dsh-quota-watch-other-value { margin-left: 4px; }
}
@container dsh-quota-watch (max-width: 390px) {
  .dsh-quota-watch-gauge { display: none; }
  .dsh-quota-watch-strip { padding: 0 5px 0 6px; }
  .dsh-quota-watch-divider { margin: 0 3px; }
  .dsh-quota-watch-chevron { margin-left: 0; }
  .dsh-quota-watch-provider { max-width: none; font-size: 11.5px; }
  .dsh-quota-watch-other-name { font-size: 11px; }
  .dsh-quota-watch-other-word { margin-left: 4px; }
  .dsh-quota-watch-other-value { font-size: 11.5px; }
  .dsh-quota-watch[data-mode="balance"] .dsh-quota-watch-other-word { display: none; }
}
@container dsh-quota-watch (max-width: 400px) {
  .dsh-quota-watch-coin,
  .dsh-quota-watch-alert { display: none; }
}
@container dsh-quota-watch (max-width: 342px) {
  .dsh-quota-watch-primary-compact .dsh-quota-watch-word { display: none; }
  .dsh-quota-watch-primary-compact .dsh-quota-watch-metrics { margin-left: 4px; }
  .dsh-quota-watch[data-mode="balance"] .dsh-quota-watch-other-word,
  .dsh-quota-watch[data-mode="balance"] .dsh-quota-watch-strip > .dsh-quota-watch-word { display: none; }
  .dsh-quota-watch-provider { max-width: 82px; font-size: 11px; }
  .dsh-quota-watch-other-name { font-size: 10.5px; }
  .dsh-quota-watch-other-word { margin-left: 3px; font-size: 10px; }
  .dsh-quota-watch-other-value { font-size: 11px; }
  .dsh-quota-watch-label { font-size: 11px; }
  .dsh-quota-watch-value { font-size: 11.5px; }
}
@container dsh-quota-watch (max-width: 330px) {
  .dsh-quota-watch-strip { padding: 0 2px; }
  .dsh-quota-watch-divider { margin: 0 2px; }
  .dsh-quota-watch-provider { font-size: 10.5px; }
  .dsh-quota-watch-other-name { font-size: 10px; }
  .dsh-quota-watch-other-word { margin-left: 2px; }
  .dsh-quota-watch-other-value { font-size: 10.5px; }
}
@container dsh-quota-watch (max-width: 330px) {
  .dsh-quota-watch[data-stale="true"] .dsh-quota-watch-stale-tag { margin-left: 0; padding: 0 2px; height: 16px; font-size: 9px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-quota-watch-strip,
  .dsh-quota-watch-fill,
  .dsh-quota-watch-chevron { transition: none; }
  .dsh-quota-watch-panel { animation: none; }
}

/* v0.5 C-layout: three quota windows, or two balance cards, above local tokens. */
.dsh-quota-watch-gauge {
  --quota-used: 0;
  background: conic-gradient(var(--quota-tone) calc(var(--quota-used) * 1%), var(--dsw-alias-border-l3) 0);
}
.dsh-quota-watch-panel {
  width: min(590px, 100%);
  max-width: min(590px, calc(100vw - 24px));
  border-radius: 18px;
}
.dsh-quota-watch-c-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px 12px;
}
.dsh-quota-watch-c-heading { min-width: 0; }
.dsh-quota-watch-c-eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: .03em;
}
.dsh-quota-watch-c-dot {
  width: 5px;
  height: 5px;
  flex: none;
  border-radius: 999px;
  background: var(--dsw-alias-state-success-primary);
}
.dsh-quota-watch-c-title {
  margin: 6px 0 0;
  color: var(--dsw-alias-label-primary);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -.01em;
}
.dsh-quota-watch-c-sub {
  margin-top: 5px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.35;
}
.dsh-quota-watch-c-head-side {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
  flex: none;
  padding-top: 2px;
}
.dsh-quota-watch-c-head-side .dsh-quota-watch-stale-tag { margin-left: 0; }
.dsh-quota-watch-c-tag {
  display: inline-flex;
  align-items: center;
  flex: none;
  margin-top: 2px;
  padding: 5px 8px;
  border-radius: 7px;
  color: var(--quota-normal-tone);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent);
  font-size: 10px;
  font-weight: 650;
  line-height: 1.2;
  white-space: nowrap;
}
.dsh-quota-watch-c-tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  padding: 0 20px 13px;
}
.dsh-quota-watch-c-tablist {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  min-width: 0;
  padding: 3px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-quota-watch-c-tab {
  appearance: none;
  padding: 5px 9px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
}
.dsh-quota-watch-c-tab:hover {
  color: var(--dsw-alias-label-primary);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent);
}
.dsh-quota-watch-c-tab[aria-pressed="true"] {
  color: var(--quota-normal-tone);
  background: var(--dsw-alias-bg-overlay);
  box-shadow: var(--dsw-shadow-lv1);
}
.dsh-quota-watch-c-tab:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.dsh-quota-watch-c-switch-hint {
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.4;
  white-space: nowrap;
}
.dsh-quota-watch-c-windows {
  display: grid;
  grid-template-columns: repeat(var(--quota-window-cols, 3), minmax(0, 1fr));
  gap: 10px;
  padding: 0 20px 15px;
}
.dsh-quota-watch-c-window {
  --quota-tone: var(--quota-normal-tone);
  min-width: 0;
  padding: 12px 13px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 13px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 70%, transparent);
}
.dsh-quota-watch-c-window.is-warn {
  --quota-tone: var(--quota-warn-tone);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 23%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 6%, var(--dsw-alias-bg-layer-1));
}
.dsh-quota-watch-c-window.is-danger {
  --quota-tone: var(--quota-danger-tone);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 23%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 5%, var(--dsw-alias-bg-layer-1));
}
.dsh-quota-watch-c-window.is-empty { background: transparent; }
.dsh-quota-watch-c-card-label {
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.35;
}
.dsh-quota-watch-c-card-main {
  display: flex;
  align-items: baseline;
  margin-top: 6px;
  white-space: nowrap;
}
.dsh-quota-watch-c-card-used {
  margin-right: 5px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  font-weight: 550;
}
.dsh-quota-watch-c-card-value {
  color: var(--quota-tone);
  font-size: 30px;
  font-weight: 710;
  line-height: 1.05;
  letter-spacing: -.04em;
  font-variant-numeric: tabular-nums;
}
.dsh-quota-watch-c-card-unit {
  margin-left: 1px;
  font-size: 12px;
  font-weight: 650;
}
.dsh-quota-watch-c-card.is-empty .dsh-quota-watch-c-card-value {
  color: var(--dsw-alias-label-secondary);
  font-size: 20px;
}
.dsh-quota-watch-c-track {
  height: 6px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-border-l2);
}
.dsh-quota-watch-c-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--quota-tone);
  transition: width .22s ease;
}
.dsh-quota-watch-c-card-note,
.dsh-quota-watch-c-card-reset {
  margin-top: 8px;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-quota-watch-c-card-reset { margin-top: 3px; }
.dsh-quota-watch-c-window.is-empty .dsh-quota-watch-c-card-reset { margin-top: 12px; }
.dsh-quota-watch-c-window.is-wallet .dsh-quota-watch-c-card-reset { white-space: normal; }
.dsh-quota-watch-c-balances {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
  gap: 10px;
  padding: 0 20px 15px;
}
.dsh-quota-watch-c-balance {
  min-width: 0;
  padding: 14px 15px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, var(--dsw-alias-border-l1));
  border-radius: 13px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent);
}
.dsh-quota-watch-c-balance.is-bonus { border-color: var(--dsw-alias-border-l1); }
.dsh-quota-watch-c-balance-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 650;
}
.dsh-quota-watch-c-balance-value {
  margin-top: 5px;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-primary);
  font-size: 36px;
  font-weight: 720;
  line-height: 1.05;
  letter-spacing: -.035em;
  font-variant-numeric: tabular-nums;
}
.dsh-quota-watch-c-balance.is-recharge .dsh-quota-watch-c-balance-value,
.dsh-quota-watch-c-balance.is-wallet .dsh-quota-watch-c-balance-value { color: var(--quota-normal-tone); }
.dsh-quota-watch-c-error {
  padding: 0 20px 16px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.dsh-quota-watch-c-warning {
  margin-top: -6px;
  padding: 0 20px 12px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.dsh-quota-watch-c-tokens {
  margin: 0 20px 15px;
  padding: 12px 14px 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 13px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 58%, transparent);
}
.dsh-quota-watch-c-tokens-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.dsh-quota-watch-c-tokens-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 680;
}
.dsh-quota-watch-c-tokens-icon {
  display: inline-grid;
  place-items: center;
  width: 15px;
  height: 15px;
  flex: none;
  border-radius: 5px;
  color: var(--quota-normal-tone);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent);
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
}
.dsh-quota-watch-c-tokens-scope {
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  white-space: nowrap;
}
.dsh-quota-watch-c-tokens-layout {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 5px;
}
.dsh-quota-watch-c-tokens-main { min-width: 114px; }
.dsh-quota-watch-c-tokens-total {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 4px;
  white-space: nowrap;
}
.dsh-quota-watch-c-tokens-number {
  color: var(--dsw-alias-label-primary);
  font-size: 25px;
  font-weight: 720;
  line-height: 1.05;
  letter-spacing: -.035em;
  font-variant-numeric: tabular-nums;
}
.dsh-quota-watch-c-tokens-unit {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 600;
}
.dsh-quota-watch-c-tokens-calls {
  margin-top: 4px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  white-space: nowrap;
}
.dsh-quota-watch-c-breakdown {
  --quota-input-tone: var(--quota-normal-tone);
  --quota-output-tone: var(--quota-warn-tone);
  --quota-cache-tone: var(--dsw-alias-state-success-primary);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
  flex: 1;
  min-width: 0;
}
.dsh-quota-watch-c-metric {
  min-width: 0;
  padding-left: 11px;
  border-left: 2px solid var(--quota-metric-tone);
}
.dsh-quota-watch-c-metric.is-input { --quota-metric-tone: var(--quota-input-tone); }
.dsh-quota-watch-c-metric.is-output { --quota-metric-tone: var(--quota-output-tone); }
.dsh-quota-watch-c-metric.is-cache { --quota-metric-tone: var(--quota-cache-tone); }
.dsh-quota-watch-c-metric-label {
  display: block;
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  line-height: 1.4;
}
.dsh-quota-watch-c-metric-value {
  display: block;
  margin-top: 2px;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 680;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}
.dsh-quota-watch-c-tokens-note {
  margin-top: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.45;
}
.dsh-quota-watch-c-tokens-empty {
  margin-top: 10px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.5;
}
.dsh-quota-watch-c-tokens-stale {
  margin-top: 4px;
  color: var(--quota-warn-tone);
  font-size: 10px;
  line-height: 1.45;
}
.dsh-quota-watch-c-strip-metrics { display: inline-flex; align-items: baseline; min-width: 0; white-space: nowrap; }
.dsh-quota-watch-c-strip-compact { display: none; align-items: baseline; min-width: 0; white-space: nowrap; }
.dsh-quota-watch-c-strip-item { display: inline-flex; align-items: baseline; margin-right: 12px; white-space: nowrap; }
.dsh-quota-watch-c-strip-item:last-child { margin-right: 0; }
.dsh-quota-watch-c-strip-used { margin-right: 3px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; }
.dsh-quota-watch-c-strip-value { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 690; font-variant-numeric: tabular-nums; }
.dsh-quota-watch-c-strip-item.is-warn .dsh-quota-watch-c-strip-value { color: var(--quota-warn-tone); }
.dsh-quota-watch-c-strip-item.is-danger .dsh-quota-watch-c-strip-value { color: var(--quota-danger-tone); }
.dsh-quota-watch-c-strip-item.is-empty .dsh-quota-watch-c-strip-value { color: var(--dsw-alias-label-secondary); }
.dsh-quota-watch-c-strip-coin-label { margin-right: 4px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.dsh-quota-watch-c-strip-coin-value { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 680; font-variant-numeric: tabular-nums; }
.dsh-quota-watch-panel > .dsh-quota-watch-panel-foot { padding: 9px 20px; }
@container dsh-quota-watch (max-width: 620px) {
  .dsh-quota-watch-c-windows,
  .dsh-quota-watch-c-balances { grid-template-columns: 1fr; }
  .dsh-quota-watch-c-tokens-layout { align-items: flex-start; flex-direction: column; gap: 10px; }
  .dsh-quota-watch-c-breakdown { width: 100%; }
  .dsh-quota-watch-c-tokens-main { padding-left: 0; }
  .dsh-quota-watch-foot-note { display: none; }
  .dsh-quota-watch-c-strip-item { margin-right: 8px; }
}
@container dsh-quota-watch (max-width: 440px) {
  .dsh-quota-watch-c-tokens-head { align-items: flex-start; flex-direction: column; gap: 2px; }
  .dsh-quota-watch-c-card-value { font-size: 26px; }
  .dsh-quota-watch-c-balance-value { font-size: 32px; }
}
@container dsh-quota-watch (max-width: 420px) {
  .dsh-quota-watch-c-strip-full { display: none; }
  .dsh-quota-watch-c-strip-compact { display: inline-flex; }
}
`

    function buildWindowStates(provider, now, tr, defs = windowDefsFor(provider)) {
      return defs.map((def) => {
        const entry = provider && provider.windows ? provider.windows[def.key] : null
        const value = remainingOfWindow(entry)
        if (!value) {
          return {
            def, available: false, used: null, remaining: null, tone: 'empty',
            reset: tr('noWindowData'), note: '', amount: null,
          }
        }
        const exhausted = value.remaining === 0
        return {
          def,
          available: true,
          used: value.used,
          remaining: 100 - value.used,
          tone: toneForUsed(value.used),
          reset: resetPhrase(entry && entry.resetsAt, now, tr, exhausted) || tr('resetUnknown'),
          note: exhausted ? tr('exhausted') : '',
          amount: windowAmountText(entry),
        }
      })
    }

    function Chevron() {
      return h(
        'svg',
        {
          className: 'dsh-quota-watch-chevron',
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', { d: 'm6 14.5 6-6 6 6' }),
      )
    }

    function StaleTag({ tr }) {
      return h(
        'span',
        { className: 'dsh-quota-watch-stale-tag' },
        h('span', { className: 'dsh-quota-watch-stale-long' }, tr('staleTag')),
        h('span', { className: 'dsh-quota-watch-stale-short' }, tr('staleTagShort')),
      )
    }

    const EMPTY_TOKEN_STATE = Object.freeze({ status: 'idle', data: null, error: null, receivedAt: 0 })

    function subscribeEmptyTokens() {
      return () => {}
    }

    function emptyTokenSnapshot() {
      return EMPTY_TOKEN_STATE
    }

    function StripWindowItem({ state, tr }) {
      if (!state.available) {
        return h(
          'span',
          { className: 'dsh-quota-watch-c-strip-item is-empty' },
          h('span', { className: 'dsh-quota-watch-label' }, tr(state.def.shortKey)),
          h('span', { className: 'dsh-quota-watch-c-strip-value' }, tr('noValue')),
        )
      }
      return h(
        'span',
        { className: `dsh-quota-watch-c-strip-item${state.tone === 'ok' ? '' : ` is-${state.tone}`}` },
        h('span', { className: 'dsh-quota-watch-label' }, tr(state.def.shortKey)),
        h('span', { className: 'dsh-quota-watch-c-strip-used' }, tr('usedWord')),
        h(
          'span',
          { className: 'dsh-quota-watch-c-strip-value' },
          String(state.used),
          h('span', { className: 'dsh-quota-watch-unit' }, '%'),
        ),
      )
    }

    function WindowCard({ state, tr }) {
      const note = state.available
        ? state.amount || tr('remainingValue', { n: state.remaining })
        : null
      return h(
        'div',
        { className: `dsh-quota-watch-c-window is-${state.available ? state.tone : 'empty'}` },
        h('div', { className: 'dsh-quota-watch-c-card-label' }, tr(state.def.shortKey)),
        h(
          'div',
          { className: 'dsh-quota-watch-c-card-main' },
          state.available
            ? [
                h('span', { key: 'word', className: 'dsh-quota-watch-c-card-used' }, tr('usedWord')),
                h('span', { key: 'value', className: 'dsh-quota-watch-c-card-value' }, String(state.used)),
                h('span', { key: 'unit', className: 'dsh-quota-watch-c-card-unit' }, '%'),
              ]
            : h('span', { className: 'dsh-quota-watch-c-card-value' }, tr('noValue')),
        ),
        h(
          'div',
          { className: 'dsh-quota-watch-c-track', 'aria-hidden': 'true' },
          h('span', {
            className: 'dsh-quota-watch-c-fill',
            style: { width: `${state.available ? Math.min(100, Math.max(0, state.used)) : 0}%` },
          }),
        ),
        note ? h('div', { className: 'dsh-quota-watch-c-card-note' }, note) : null,
        h('div', { className: 'dsh-quota-watch-c-card-reset' }, state.reset),
      )
    }

    function WalletCard({ group, tr }) {
      return h(
        'div',
        { className: `dsh-quota-watch-c-window is-${group.key}` },
        h('div', { className: 'dsh-quota-watch-c-card-label' }, tr(group.labelKey)),
        h(
          'div',
          { className: 'dsh-quota-watch-c-card-main' },
          h('span', { className: `dsh-quota-watch-c-card-value dsh-quota-watch-c-wallet-value is-${group.key}` }, group.value),
        ),
        h('div', { className: 'dsh-quota-watch-c-card-reset' }, tr('walletBalanceNote')),
      )
    }

    function BalanceCards({ groups, tr }) {
      return h(
        'div',
        { className: 'dsh-quota-watch-c-balances' },
        groups.map((group) => h(
          'div',
          { key: group.key, className: `dsh-quota-watch-c-balance is-${group.key}` },
          h('div', { className: 'dsh-quota-watch-c-balance-label' }, tr(group.labelKey)),
          h('div', { className: 'dsh-quota-watch-c-balance-value' }, group.value),
        )),
      )
    }

    function TokenUsageCard({ tokenInfo, tokenState, tr }) {
      const head = h(
        'div',
        { className: 'dsh-quota-watch-c-tokens-head' },
        h(
          'span',
          { className: 'dsh-quota-watch-c-tokens-title' },
          h('span', { className: 'dsh-quota-watch-c-tokens-icon', 'aria-hidden': 'true' }, 'T'),
          tr('tokenTitle'),
        ),
        h('span', { className: 'dsh-quota-watch-c-tokens-scope' }, tr('tokenScope')),
      )
      if (!tokenInfo) {
        return h(
          'div',
          { className: 'dsh-quota-watch-c-tokens' },
          head,
          h(
            'div',
            { className: 'dsh-quota-watch-c-tokens-empty' },
            tokenState.status === 'error' ? tr('tokenUnavailable') : tr('tokenLoading'),
          ),
        )
      }
      return h(
        'div',
        { className: 'dsh-quota-watch-c-tokens' },
        head,
        h(
          'div',
          { className: 'dsh-quota-watch-c-tokens-layout' },
          h(
            'div',
            { className: 'dsh-quota-watch-c-tokens-main' },
            h(
              'div',
              { className: 'dsh-quota-watch-c-tokens-total' },
              h('span', { className: 'dsh-quota-watch-c-tokens-number' }, compactTokens(tokenInfo.total)),
              h('span', { className: 'dsh-quota-watch-c-tokens-unit' }, 'tokens'),
            ),
            h(
              'div',
              { className: 'dsh-quota-watch-c-tokens-calls' },
              tr('tokenCalls', { n: tokenInfo.calls.toLocaleString('en-US') }),
            ),
          ),
          h(
            'div',
            { className: 'dsh-quota-watch-c-breakdown' },
            [
              ['input', 'tokenInput', tokenInfo.input],
              ['output', 'tokenOutput', tokenInfo.output],
              ['cache', 'tokenCacheRead', tokenInfo.cacheRead],
            ].map(([kind, key, value]) => h(
              'div',
              { key: kind, className: `dsh-quota-watch-c-metric is-${kind}` },
              h('span', { className: 'dsh-quota-watch-c-metric-label' }, tr(key)),
              h('strong', { className: 'dsh-quota-watch-c-metric-value' }, compactTokens(value, tokenInfo.total)),
            )),
          ),
        ),
        h('div', { className: 'dsh-quota-watch-c-tokens-note' }, tr('tokenNotice')),
        tokenState.status === 'error'
          ? h('div', { className: 'dsh-quota-watch-c-tokens-stale' }, tr('tokenStale'))
          : null,
      )
    }

    function QuotaDock(props) {
      const dict = (props.locale && props.locale.dict) || DICT.zh
      const tr = (key, values) => formatText(dict[key] || DICT.zh[key] || key, values)
      const feed = props.quotaFeed
      const tokenFeed = props.tokenFeed
      const modelStore = props.modelStore
      const feedState = useSyncExternalStore(feed.subscribe, feed.getSnapshot, feed.getSnapshot)
      const tokenRead = useSyncExternalStore(
        tokenFeed ? tokenFeed.subscribe : subscribeEmptyTokens,
        tokenFeed ? tokenFeed.getSnapshot : emptyTokenSnapshot,
        tokenFeed ? tokenFeed.getSnapshot : emptyTokenSnapshot,
      )
      const tokenState = tokenRead || EMPTY_TOKEN_STATE
      const modelState = useSyncExternalStore(modelStore.subscribe, modelStore.getSnapshot, modelStore.getSnapshot)
      const [open, setOpen] = useState(Boolean(props.initialOpen))
      const rootRef = useRef(null)
      const panelId = useId()
      const providerId = modelState.current ? modelState.current.provider : null
      const providers = feedState.data && Array.isArray(feedState.data.providers) ? feedState.data.providers : []
      const visibleProviders = providers.filter((candidate) => candidate && !HIDDEN_PROVIDER_IDS.has(candidate.id))
      const provider = providerId ? visibleProviders.find((item) => item.id === providerId) || null : null
      const kind = providerKind(provider)
      const [selectedId, setSelectedId] = useState(providerId || null)
      const selectableProviders = visibleProviders.filter((candidate) => providerKind(candidate) !== null)
      const switchableProviders = provider
        ? [provider, ...selectableProviders.filter((candidate) => candidate.id !== provider.id)]
        : selectableProviders
      const viewProvider = (selectedId && selectableProviders.find((candidate) => candidate.id === selectedId))
        || provider
        || selectableProviders[0]
        || null
      const viewKind = providerKind(viewProvider)

      useEffect(() => {
        if (props.ensureModels) props.ensureModels()
      }, [])

      useEffect(() => {
        setSelectedId(providerId)
        setOpen(false)
      }, [providerId])

      useEffect(() => {
        if (!kind) setOpen(false)
      }, [kind])

      useEffect(() => {
        if (!open) return
        if (shouldRefreshOnDemand(feedState.receivedAt, Date.now())) void feed.refresh()
      }, [open, feed, feedState.receivedAt])

      useEffect(() => {
        if (!open || !tokenFeed || !providerId) return
        void tokenFeed.refresh()
      }, [open, tokenFeed, feedState.receivedAt])

      useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      if (!provider || !kind) return null

      const now = Date.now()
      const windowStates = kind === 'windows' ? buildWindowStates(provider, now, tr) : []
      const availableWindows = windowStates.filter((state) => state.available)
      const worst = availableWindows.length > 0
        ? availableWindows.reduce((mostUsed, state) => state.used > mostUsed.used ? state : mostUsed)
        : null
      const rootTone = kind === 'windows' ? toneForUsed(worst ? worst.used : 0) : kind === 'error' ? 'warn' : 'ok'
      const groups = kind === 'balance' ? balanceGroups(provider.balance) : []
      const currentStale = Boolean(feedState.error) || Boolean(provider.windowStale) || Boolean(provider.balanceStale)
      const lang = dict._lang === 'en' ? 'en' : 'zh'
      const sep = lang === 'en' ? ', ' : '，'
      const dataAt = kind === 'windows' ? provider.windowAt : kind === 'balance' ? provider.balanceAt : null
      const dataClock = formatClock(dataAt || feedState.receivedAt, lang)
      const staleClock = formatClock(dataAt || feedState.receivedAt, lang)
      const viewWindowStates = viewKind === 'windows' ? buildWindowStates(viewProvider, now, tr) : []
      const viewGroups = balanceGroups(viewProvider && viewProvider.balance)
      const viewStale = Boolean(feedState.error)
        || Boolean(viewProvider && viewProvider.windowStale)
        || Boolean(viewProvider && viewProvider.balanceStale)
      const viewDataAt = viewKind === 'windows'
        ? viewProvider.windowAt
        : viewKind === 'balance'
          ? viewProvider.balanceAt
          : null
      const viewDataClock = formatClock(viewDataAt || feedState.receivedAt, lang)
      const viewStaleClock = formatClock(viewDataAt || feedState.receivedAt, lang)
      const tokenInfo = tokenNumbers(viewProvider.id, tokenState.data)

      let ariaText = provider.name || provider.id
      if (kind === 'windows') {
        ariaText += ` ${windowStates
          .map((state) => state.available
            ? `${tr(state.def.shortKey)} ${tr('usedValue', { n: state.used })}`
            : `${tr(state.def.shortKey)} ${tr('noWindowData')}`)
          .join(sep)}`
      } else if (kind === 'balance') {
        ariaText += ` ${groups.map((group) => `${tr(group.labelKey)} ${group.value}`).join(sep)}`
      } else {
        ariaText += ` ${tr('unavailable')}`
      }
      if (currentStale) ariaText += ` · ${tr('stale')}`
      ariaText += ` · ${tr(open ? 'collapseHint' : 'expandHint')}`

      const stripChildren = []
      if (kind === 'windows') {
        stripChildren.push(h('span', {
          key: 'gauge',
          className: 'dsh-quota-watch-gauge',
          style: { '--quota-used': worst ? worst.used : 0 },
          'aria-hidden': 'true',
        }))
      } else if (kind === 'balance') {
        stripChildren.push(h('span', {
          key: 'coin',
          className: 'dsh-quota-watch-coin',
          'aria-hidden': 'true',
        }, String(groups[0] && groups[0].value || '¥').slice(0, 1)))
      } else {
        stripChildren.push(h('span', { key: 'alert', className: 'dsh-quota-watch-alert', 'aria-hidden': 'true' }, '!'))
      }
      stripChildren.push(h('span', { key: 'provider', className: 'dsh-quota-watch-provider' }, provider.name || provider.id))
      if (kind === 'windows') {
        stripChildren.push(
          h('span', { key: 'divider', className: 'dsh-quota-watch-divider' }),
          h(
            'span',
            { key: 'metrics-full', className: 'dsh-quota-watch-c-strip-metrics dsh-quota-watch-c-strip-full' },
            windowStates.map((state) => h(StripWindowItem, { key: state.def.key, state, tr })),
          ),
          h(
            'span',
            { key: 'metrics-compact', className: 'dsh-quota-watch-c-strip-metrics dsh-quota-watch-c-strip-compact' },
            worst ? h(StripWindowItem, { state: worst, tr }) : null,
          ),
        )
      } else if (kind === 'balance') {
        stripChildren.push(
          h('span', { key: 'divider', className: 'dsh-quota-watch-divider' }),
          h(
            'span',
            { key: 'metrics', className: 'dsh-quota-watch-c-strip-metrics' },
            groups.map((group) => h(
              'span',
              { key: group.key, className: 'dsh-quota-watch-c-strip-item' },
              h('span', { className: 'dsh-quota-watch-c-strip-coin-label' }, tr(group.labelKey)),
              h('span', { className: 'dsh-quota-watch-c-strip-coin-value' }, group.value),
            )),
          ),
        )
      } else {
        stripChildren.push(
          h('span', { key: 'divider', className: 'dsh-quota-watch-divider' }),
          h('span', { key: 'word', className: 'dsh-quota-watch-word' }, tr('unavailable')),
        )
      }
      if (currentStale && kind !== 'error') stripChildren.push(h(StaleTag, { key: 'stale-tag', tr }))
      stripChildren.push(h(Chevron, { key: 'chevron' }))

      const strip = h(
        'button',
        {
          type: 'button',
          className: 'dsh-quota-watch-strip',
          'aria-expanded': open,
          'aria-controls': panelId,
          'aria-label': ariaText,
          title: currentStale ? tr('stale') : undefined,
          onClick: () => {
            if (open) {
              setOpen(false)
            } else {
              setSelectedId(providerId)
              setOpen(true)
            }
          },
        },
        ...stripChildren,
      )

      let panel = null
      if (open) {
        const header = h(
          'div',
          { className: 'dsh-quota-watch-c-head' },
          h(
            'div',
            { className: 'dsh-quota-watch-c-heading' },
            h(
              'div',
              { className: 'dsh-quota-watch-c-eyebrow' },
              h('span', { className: 'dsh-quota-watch-c-dot', 'aria-hidden': 'true' }),
              tr('providerDetails'),
            ),
            h('h2', { className: 'dsh-quota-watch-c-title' }, viewProvider.name || viewProvider.id),
            viewKind === 'windows' || viewKind === 'balance'
              ? h(
                  'div',
                  { className: 'dsh-quota-watch-c-sub' },
                  viewKind === 'windows' ? windowSubtitle(viewProvider, tr) : tr('balanceSubtitle'),
                )
              : null,
          ),
          h(
            'div',
            { className: 'dsh-quota-watch-c-head-side' },
            viewStale ? h(StaleTag, { tr }) : null,
            h(
              'span',
              { className: 'dsh-quota-watch-c-tag' },
              viewKind === 'windows' ? tr('officialQuota') : viewKind === 'balance' ? tr('accountBalance') : tr('unavailable'),
            ),
          ),
        )
        const tabs = selectableProviders.length > 1
          ? h(
              'div',
              { className: 'dsh-quota-watch-c-tabs' },
              h(
                'div',
                { className: 'dsh-quota-watch-c-tablist', role: 'group', 'aria-label': tr('switchProviders') },
                switchableProviders.map((candidate) => h(
                  'button',
                  {
                    key: candidate.id,
                    type: 'button',
                    className: 'dsh-quota-watch-c-tab',
                    'aria-pressed': candidate.id === viewProvider.id,
                    title: candidate.id === providerId ? tr('currentProvider') : undefined,
                    onClick: () => setSelectedId(candidate.id),
                  },
                  `${candidate.name || candidate.id}${candidate.id === providerId ? ` · ${tr('currentModelShort')}` : ''}`,
                )),
              ),
              h('span', { className: 'dsh-quota-watch-c-switch-hint' }, tr('switchHint')),
            )
          : null

        const viewWarnings = []
        if (viewProvider && typeof viewProvider.balanceError === 'string' && viewProvider.balanceError.length > 0) {
          viewWarnings.push({ key: 'wallet', label: tr('walletBalance'), text: viewProvider.balanceError })
        }
        if (viewKind === 'balance' && viewProvider && typeof viewProvider.windowsError === 'string' && viewProvider.windowsError.length > 0) {
          viewWarnings.push({ key: 'plan', label: tr('planQuota'), text: viewProvider.windowsError })
        }
        const warningNodes = viewKind === 'error'
          ? []
          : viewWarnings.map((warning) => h(
              'div',
              { key: `quota-warning-${warning.key}`, className: 'dsh-quota-watch-c-warning' },
              formatText(tr('warningTemplate'), { label: warning.label, text: warning.text }),
            ))

        let body = null
        if (viewKind === 'windows') {
          const cards = viewWindowStates.map((state) => h(WindowCard, { key: state.def.key, state, tr }))
          for (const group of viewGroups) {
            cards.push(h(WalletCard, { key: `wallet-${group.key}`, group, tr }))
          }
          body = h(
            Fragment,
            null,
            h(
              'div',
              {
                className: 'dsh-quota-watch-c-windows',
                style: { '--quota-window-cols': String(Math.max(1, cards.length)) },
              },
              cards,
            ),
            ...warningNodes,
          )
        } else if (viewKind === 'balance') {
          body = h(Fragment, null, h(BalanceCards, { groups: viewGroups, tr }), ...warningNodes)
        } else {
          const errors = [...new Set([viewProvider.windowsError, viewProvider.balanceError]
            .filter((message) => typeof message === 'string' && message.length > 0))]
          body = h(
            'div',
            { className: 'dsh-quota-watch-c-error' },
            errors.length > 0 ? errors.join(' · ') : tr('refreshFailed'),
          )
        }

        const footer = h(
          'div',
          { className: `dsh-quota-watch-panel-foot${viewStale || viewKind === 'error' ? ' is-stale' : ''}` },
          h(
            'span',
            { className: 'dsh-quota-watch-source' },
            h('span', { className: 'dsh-quota-watch-dot', 'aria-hidden': 'true' }),
            viewStale
              ? viewStaleClock !== '—'
                ? tr('staleAt', { time: viewStaleClock })
                : tr('stale')
              : viewKind === 'error'
                ? tr('refreshFailed')
                : tr('updatedAt', { time: viewDataClock }),
          ),
          h('span', { className: 'dsh-quota-watch-foot-note' }, tr('refreshEvery')),
        )

        panel = h(
          'div',
          { id: panelId, className: 'dsh-quota-watch-panel', role: 'region', 'aria-label': tr('quotaDetails') },
          header,
          tabs,
          body,
          h(TokenUsageCard, { tokenInfo, tokenState, tr }),
          footer,
        )
      }

      return h(
        Fragment,
        null,
        h('style', { key: 'quota-watch-css' }, CSS),
        h(
          'div',
          {
            key: 'quota-watch',
            className: 'dsh-quota-watch',
            'data-tone': rootTone,
            'data-mode': kind,
            'data-open': String(open),
            'data-stale': String(currentStale),
            ref: rootRef,
          },
          strip,
          panel,
        ),
      )
    }

    const testApi = {
      DICT,
      refreshIntervalMs: REFRESH_MS,
      staleAfterMs: STALE_REFRESH_MS,
      requestTimeoutMs: FETCH_TIMEOUT_MS,
      shouldRefreshOnDemand,
      signalEvent: SIGNAL_EVENT,
      formatText,
      QuotaDock,
      compactTokens,
      tokenNumbers,
      toneForUsed,
      windowAmountText,
      buildWindowStates,
      remainingOfWindow,
      toneForRemaining,
      durationParts,
      durationWords,
      resetPhrase,
      hasWindowData,
      balanceGroups,
      providerKind,
      mergeProviderPayload,
      createQuotaFeed,
      createTokenFeed,
    }

    return {
      inject: ['slots', 'locale', 'layout', 'modelDirectories'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en }), 'quota board: dictionaries')
        const feed = createQuotaFeed()
        const tokenFeed = createTokenFeed()
        const keepFeed = feed.subscribe(() => {})
        ctx.effect(() => () => {
          keepFeed()
          feed.dispose()
          tokenFeed.dispose()
        }, 'quota board: feed')
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register(
          {
            name: 'conversation.input.dock',
            id: 'quota-watch',
            order: 30,
            locale: NS,
            inject: (sessionId) => {
              const directory = ctx.modelDirectories.directoryFor(sessionId)
              return {
                quotaFeed: feed,
                tokenFeed,
                modelStore: directory.store,
                ensureModels: () => {
                  if (directory.store.getSnapshot().status === 'idle') {
                    void directory.load().catch(() => {})
                  }
                },
              }
            },
          },
          QuotaDock,
        ))
        ctx.effect(() => () => {
          try {
            if (ctx.layout.panelInfo.getSnapshot().activePanelId === LEGACY_PANEL_ID) ctx.layout.selectPanel(null)
          } catch (_error) {}
        }, 'quota board: leave legacy panel')
      },
      __test: testApi,
    }
  },
})
