/**
 * Pure fold for the live Skill view shown above the composer while a turn runs.
 * It keeps only the skill loads observed in the latest turn; the Client hides
 * the view when the Session is not running.
 */

export const LIVE_SKILL_KEY = 'skillRecordLive'
export const LIVE_SKILL_STATE_VERSION = 2

export function initLiveSkills() {
  return { turn: null, skills: [], view: { turn: null, skills: [] } }
}

function buildLiveView(turn, skills) {
  const byName = new Map()
  for (const skill of skills) {
    const current = byName.get(skill.name)
    if (!current) {
      byName.set(skill.name, { name: skill.name, status: skill.status, via: skill.via })
      continue
    }
    if (current.status === 'loaded') continue
    if (skill.status === 'loaded') {
      current.status = 'loaded'
      current.via = skill.via
    } else if (current.status === 'error' && skill.status === 'loading') {
      current.status = 'loading'
    }
  }
  return { turn, skills: Array.from(byName.values()) }
}

function sameLiveView(a, b) {
  if (!a || !b || a.turn !== b.turn || a.skills.length !== b.skills.length) return false
  for (let i = 0; i < a.skills.length; i += 1) {
    const left = a.skills[i]
    const right = b.skills[i]
    if (left.name !== right.name || left.status !== right.status || left.via !== right.via) return false
  }
  return true
}

function nextState(state, turn, skills) {
  const candidate = buildLiveView(turn, skills)
  const view = sameLiveView(candidate, state.view) ? state.view : candidate
  return { turn, skills, view }
}

function appendSkill(state, skill) {
  return nextState(state, state.turn, [...state.skills, skill])
}

function parseSkillName(raw) {
  try {
    const args = typeof raw === 'string' ? JSON.parse(raw) : raw
    return args && typeof args.name === 'string' && args.name.length > 0 ? args.name : null
  } catch {
    return null
  }
}

function resultText(message) {
  const content = message && message.content
  if (!Array.isArray(content)) return ''
  return content
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

export function applyLiveSkills(state, event) {
  if (!event || !event.data) return state
  if (event.type === 'turn/start') {
    const turn = typeof event.data.turn === 'number' ? event.data.turn : null
    return nextState(state, turn, [])
  }

  if (event.type === 'user/message') {
    const source = event.data.source
    if (!source || source.kind !== 'skill-invocation' || typeof source.name !== 'string' || !source.name) return state
    return appendSkill(state, {
      name: source.name,
      via: 'manual',
      callId: 'manual-' + event.seq,
      status: 'loaded',
    })
  }

  if (event.type === 'tool/call') {
    if (event.data.name !== 'skill') return state
    const name = parseSkillName(event.data.arguments)
    if (!name || typeof event.data.callId !== 'string') return state
    return appendSkill(state, {
      name,
      via: 'auto',
      callId: event.data.callId,
      status: 'loading',
    })
  }

  if (event.type === 'tool/result') {
    const message = event.data.message
    if (!message) return state
    const callId = message.toolCallId || (message.source && message.source.callId)
    if (!callId) return state
    const index = state.skills.findIndex((skill) => skill.callId === callId)
    if (index < 0) return state
    const old = state.skills[index]
    if (old.status !== 'loading') return state
    const text = resultText(message)
    const status = !message.isError && (text.includes('<skill_content') || text.includes('<skill_instructions>'))
      ? 'loaded'
      : 'error'
    if (status === old.status) return state
    return nextState(state, state.turn, state.skills.map((skill, i) => (i === index ? { ...skill, status } : skill)))
  }

  return state
}

export function viewLiveSkills(state) {
  return state.view
}
