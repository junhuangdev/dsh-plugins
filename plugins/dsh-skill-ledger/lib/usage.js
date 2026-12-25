/**
 * Pure helpers for the Skill 台账 per-session usage cache.
 *
 * A session record holds only the tiny facts the usage view needs (one entry
 * per skill use). It is valid while the session's cursor or persistence
 * revision still matches the cut it was computed from.
 */

// v3: revisions are scoped to one persistence-service instance; the cache
// records the instance that produced its rows. v2 also introduced titles from
// the exact observed event cut.
export const USAGE_CACHE_VERSION = 3

export function createEmptyUsageCache() {
  return { version: USAGE_CACHE_VERSION, instance: null, sessions: {} }
}

function isUsageCall(call) {
  return Boolean(call) && typeof call === 'object' &&
    typeof call.skill === 'string' && call.skill !== '' &&
    (call.via === 'manual' || call.via === 'auto') &&
    Number.isFinite(call.at) &&
    Number.isFinite(call.turn) &&
    typeof call.outcome === 'string'
}

/** Drop unusable rows instead of showing a half-valid summary as a cache hit. */
export function normalizeUsageCache(raw) {
  if (!raw || raw.version !== USAGE_CACHE_VERSION || !raw.sessions || typeof raw.sessions !== 'object') {
    return createEmptyUsageCache()
  }
  const sessions = {}
  for (const [id, record] of Object.entries(raw.sessions)) {
    if (!record || typeof record !== 'object' || !Array.isArray(record.calls)) continue
    if (!record.calls.every(isUsageCall)) continue
    sessions[id] = {
      seq: Number.isFinite(record.seq) ? record.seq : null,
      revision: typeof record.revision === 'string' && record.revision ? record.revision : null,
      title: typeof record.title === 'string' ? record.title : '',
      createdAt: Number.isFinite(record.createdAt) ? record.createdAt : null,
      calls: record.calls.map((call) => ({
        turn: call.turn, skill: call.skill, via: call.via, at: call.at, outcome: call.outcome,
      })),
    }
  }
  return {
    version: USAGE_CACHE_VERSION,
    instance: typeof raw.instance === 'string' && raw.instance ? raw.instance : null,
    sessions,
  }
}

/**
 * A session may be live (its cursor witnesses the current log) or cold (the
 * persistence revision witnesses it). Either witness validates the record.
 */
export function usageRecordMatches(record, witness = {}) {
  if (!record) return false
  const seq = witness.seq
  const revision = witness.revision
  // A live cursor is decisive: a stale persistence revision must never make a
  // live session whose log already moved on look valid.
  if (typeof seq === 'number' && Number.isFinite(seq)) return record.seq === seq
  if (revision !== null && revision !== undefined && revision !== '' &&
      record.revision !== null && record.revision !== undefined &&
      String(record.revision) === String(revision)) return true
  return false
}

/**
 * Session.seq is the exclusive next cursor; SessionObservation.cursor (the
 * value stored in a usage record) is the inclusive last event seq.
 */
export function liveCursorOf(sessionSeq) {
  return Number.isFinite(sessionSeq) ? (sessionSeq === 0 ? -1 : sessionSeq - 1) : null
}

/** Drop revision-witnessed rows when the persistence service instance changed. */
export function resetUsageCacheForInstance(cache, instance) {
  if (cache.instance === instance) return false
  cache.sessions = {}
  cache.instance = instance
  return true
}
