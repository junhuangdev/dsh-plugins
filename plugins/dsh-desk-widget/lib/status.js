export const STATUS_ORDER = ['waiting', 'blocked', 'ready', 'running', 'seen']

export const GROUP_LABELS = {
  waiting: '等你确认',
  blocked: '出错',
  ready: '新完成',
  running: '进行中',
  seen: '已看过',
}

function getFrom(source, key) {
  if (source instanceof Map) return source.get(key)
  if (source && typeof source === 'object') return source[key]
  return undefined
}

function cleanTitle(text) {
  const value = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : ''
  if (!value) return '未命名会话'
  return value.length > 120 ? value.slice(0, 119) + '…' : value
}

function titleFrom(summary) {
  const value = summary?.projections?.values?.title
  if (typeof value === 'string') return cleanTitle(value)
  if (value && typeof value === 'object') {
    if (typeof value.title === 'string') return cleanTitle(value.title)
    if (typeof value.val === 'string') return cleanTitle(value.val)
  }
  return '未命名会话'
}

function uniqueKinds(pending) {
  if (!pending) return []
  const values = Array.isArray(pending) ? pending : Array.from(pending)
  return Array.from(new Set(values.filter((value) => typeof value === 'string' && value.length > 0)))
}

/**
 * Fold DSH's live session summaries plus reading records into the small
 * snapshot the desktop widget consumes. No field here contains message text.
 */
export function deriveSnapshot(input = {}) {
  const now = Number.isFinite(input.now) ? input.now : Date.now()
  const summaries = Array.isArray(input.summaries) ? input.summaries : []
  const counts = { waiting: 0, blocked: 0, ready: 0, running: 0, seen: 0 }
  const sessions = []

  for (const summary of summaries) {
    if (!summary || typeof summary.sessionId !== 'string') continue
    if (summary.blank === true || summary.origin === 'subagent' || summary.origin === 'side') continue

    const id = summary.sessionId
    const record = getFrom(input.reads, id)
    const pending = uniqueKinds(getFrom(input.pendingBySession, id))
    const completedTurn = Number.isInteger(record?.completedTurn) ? record.completedTurn : 0
    const readTurn = Number.isInteger(record?.readTurn) ? record.readTurn : 0
    const manualUnread = record?.manualUnread === true
    const unread = Boolean(record) && (manualUnread || completedTurn > readTurn)
    const failed = unread && record?.failed === true

    let status
    if (pending.length > 0) status = 'waiting'
    else if (failed) status = 'blocked'
    else if (unread) status = 'ready'
    else if (summary.running === true) status = 'running'
    else if (completedTurn > 0) status = 'seen'
    else continue

    const completion = getFrom(input.completionTimes, id)
    const hasMatchingCompletion = completion && Number.isInteger(completion.turn) && completion.turn === completedTurn && Number.isFinite(completion.time)
    const completedAt = completedTurn > 0
      ? (hasMatchingCompletion ? completion.time : (Number.isFinite(summary.updatedAt) ? summary.updatedAt : now))
      : null

    let since
    if (status === 'waiting') {
      since = getFrom(input.waitingSince, id)
      if (!Number.isFinite(since)) since = Number.isFinite(summary.updatedAt) ? summary.updatedAt : now
    } else if (status === 'running') {
      since = getFrom(input.runningSince, id)
      if (!Number.isFinite(since)) since = Number.isFinite(summary.updatedAt) ? summary.updatedAt : now
    } else {
      since = Number.isFinite(completedAt) ? completedAt : now
    }

    const item = {
      id,
      title: titleFrom(summary),
      status,
      since,
      updatedAt: Number.isFinite(summary.updatedAt) ? summary.updatedAt : now,
      completedAt: Number.isFinite(completedAt) ? completedAt : null,
      completedTurn: completedTurn || null,
      failed,
      unread,
      pending,
    }
    counts[status] += 1
    sessions.push(item)
  }

  sessions.sort((left, right) => {
    const diff = STATUS_ORDER.indexOf(left.status) - STATUS_ORDER.indexOf(right.status)
    if (diff !== 0) return diff
    return (right.since || 0) - (left.since || 0)
  })

  let mood = 'idle'
  let headline = '空闲'
  if (counts.waiting > 0) {
    mood = 'waiting'
    headline = `${counts.waiting} 个等你确认`
  } else if (counts.blocked > 0) {
    mood = 'blocked'
    headline = `${counts.blocked} 个出错`
  } else if (counts.ready > 0) {
    mood = 'ready'
    headline = `${counts.ready} 个新完成`
  } else if (counts.running > 0) {
    mood = 'running'
    headline = `${counts.running} 个进行中`
  }

  return {
    version: 1,
    generatedAt: now,
    mood,
    headline,
    attention: counts.waiting + counts.blocked + counts.ready,
    counts,
    sessions,
    bridgeReady: input.bridgeReady === true,
  }
}
