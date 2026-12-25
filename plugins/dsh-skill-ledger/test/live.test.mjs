import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyLiveSkills, initLiveSkills, viewLiveSkills, LIVE_SKILL_KEY,
} from '../lib/live.js'
import { skillRecordLiveProjection } from '../index.js'

function ev(type, seq, data) { return { type, seq, time: 1000 + seq, data } }
function skillCall(seq, callId, name) {
  return ev('tool/call', seq, { turn: 1, step: 1, callId, name: 'skill', arguments: JSON.stringify({ name }) })
}
function skillResult(seq, callId, ok = true) {
  const content = ok
    ? `<skill_content name="x">\n<skill_instructions>\nbody\n</skill_instructions>\n</skill_content>`
    : 'Error: skill "x" is unknown or no longer available'
  return ev('tool/result', seq, {
    turn: 1, step: 1,
    message: { role: 'tool', toolCallId: callId, isError: !ok, content: [{ type: 'text', text: content }] },
  })
}

test('live projection starts empty and returns the same state for unrelated events', () => {
  const state = initLiveSkills()
  assert.equal(state.turn, null)
  assert.deepEqual(state.skills, [])
  assert.deepEqual(viewLiveSkills(state), { turn: null, skills: [] })
  const other = ev('assistant/message', 1, { turn: 1, step: 1, message: { role: 'assistant', content: [] } })
  assert.equal(applyLiveSkills(state, other), state)
  assert.equal(applyLiveSkills(state, ev('tool/call', 2, { name: 'bash', arguments: '{}' })), state)
})

test('live projection records a skill tool call as loading until its result loads it', () => {
  let state = applyLiveSkills(initLiveSkills(), ev('turn/start', 1, { turn: 1 }))
  state = applyLiveSkills(state, skillCall(2, 'c1', 'nextjs'))
  assert.deepEqual(state.skills, [{ name: 'nextjs', via: 'auto', callId: 'c1', status: 'loading' }])
  state = applyLiveSkills(state, skillResult(3, 'c1'))
  assert.deepEqual(state.skills, [{ name: 'nextjs', via: 'auto', callId: 'c1', status: 'loaded' }])
  const again = applyLiveSkills(state, skillResult(4, 'c1'))
  assert.equal(again, state)
  assert.deepEqual(viewLiveSkills(state), { turn: 1, skills: [{ name: 'nextjs', status: 'loaded', via: 'auto' }] })
})

test('live projection marks failed skill loads and ignores ordinary tool results', () => {
  let state = applyLiveSkills(initLiveSkills(), ev('turn/start', 1, { turn: 1 }))
  state = applyLiveSkills(state, skillCall(2, 'c1', 'missing-skill'))
  const before = state
  assert.equal(applyLiveSkills(state, skillResult(3, 'other', true)), state)
  state = applyLiveSkills(state, skillResult(4, 'c1', false))
  assert.equal(state.skills[0].status, 'error')
  assert.notEqual(before, state)
  assert.equal(viewLiveSkills(state).skills[0].status, 'error')
  assert.equal(state.skills[0].name, 'missing-skill')
})

test('manual /name injection shows the named skill as loaded without a skill tool call', () => {
  let state = applyLiveSkills(initLiveSkills(), ev('turn/start', 1, { turn: 1 }))
  const event = ev('user/message', 2, {
    turn: 1, step: 1, role: 'user', content: [{ type: 'text', text: '/nextjs 看这个页面' }],
    source: { kind: 'skill-invocation', name: 'nextjs', form: 'instructions' },
  })
  state = applyLiveSkills(state, event)
  assert.deepEqual(state.skills, [{ name: 'nextjs', via: 'manual', callId: 'manual-2', status: 'loaded' }])
  assert.equal(applyLiveSkills(state, ev('user/message', 3, {
    role: 'user', content: [{ type: 'text', text: '/nextjs' }], source: { kind: 'user' },
  })), state)
})

test('a new turn clears the previous turn and duplicate loads reuse the visible view', () => {
  let state = applyLiveSkills(initLiveSkills(), ev('turn/start', 1, { turn: 1 }))
  state = applyLiveSkills(state, skillCall(2, 'c1', 'nextjs'))
  const loadingView = viewLiveSkills(state)
  state = applyLiveSkills(state, skillCall(3, 'c2', 'nextjs'))
  assert.equal(viewLiveSkills(state), loadingView)
  state = applyLiveSkills(state, skillResult(4, 'c2', false))
  assert.equal(viewLiveSkills(state), loadingView)
  state = applyLiveSkills(state, skillResult(5, 'c1', true))
  assert.deepEqual(viewLiveSkills(state), { turn: 1, skills: [{ name: 'nextjs', status: 'loaded', via: 'auto' }] })
  state = applyLiveSkills(state, skillCall(6, 'c3', 'other'))
  assert.notEqual(viewLiveSkills(state), loadingView)
  state = applyLiveSkills(state, ev('turn/start', 7, { turn: 2 }))
  assert.deepEqual(state, { turn: 2, skills: [], view: { turn: 2, skills: [] } })
})

test('live projection tolerates malformed skill arguments without throwing', () => {
  let state = applyLiveSkills(initLiveSkills(), ev('turn/start', 1, { turn: 1 }))
  state = applyLiveSkills(state, ev('tool/call', 2, { name: 'skill', callId: 'c1', arguments: '{broken' }))
  state = applyLiveSkills(state, ev('tool/call', 3, { name: 'skill', callId: 'c2', arguments: '{}' }))
  assert.equal(state.turn, 1)
  assert.deepEqual(state.skills, [])
  assert.deepEqual(viewLiveSkills(state), { turn: 1, skills: [] })
})

test('live view raises an error state back to loading when the same skill is retried', () => {
  let state = applyLiveSkills(initLiveSkills(), ev('turn/start', 1, { turn: 1 }))
  state = applyLiveSkills(state, skillCall(2, 'c1', 'nextjs'))
  state = applyLiveSkills(state, skillResult(3, 'c1', false))
  assert.equal(viewLiveSkills(state).skills[0].status, 'error')
  state = applyLiveSkills(state, skillCall(4, 'c2', 'nextjs'))
  assert.equal(viewLiveSkills(state).skills[0].status, 'loading')
  state = applyLiveSkills(state, skillResult(5, 'c2', true))
  assert.equal(viewLiveSkills(state).skills[0].status, 'loaded')
})

test('a loaded skill view keeps its reference across later duplicate loads and failures', () => {
  let state = applyLiveSkills(initLiveSkills(), ev('turn/start', 1, { turn: 1 }))
  state = applyLiveSkills(state, skillCall(2, 'c1', 'nextjs'))
  state = applyLiveSkills(state, skillResult(3, 'c1', true))
  const view = viewLiveSkills(state)
  state = applyLiveSkills(state, skillCall(4, 'c2', 'nextjs'))
  assert.equal(viewLiveSkills(state), view)
  state = applyLiveSkills(state, skillResult(5, 'c2', false))
  assert.equal(viewLiveSkills(state), view)
  assert.equal(view.skills[0].status, 'loaded')
})

test('live state and view satisfy the registered projection schemas', () => {
  let state = skillRecordLiveProjection.init()
  state = skillRecordLiveProjection.apply(state, ev('turn/start', 1, { turn: 1 }))
  state = skillRecordLiveProjection.apply(state, skillCall(2, 'c1', 'nextjs'))
  assert.deepEqual(skillRecordLiveProjection.stateSchema.parse(state), state)
  const view = skillRecordLiveProjection.wire.view(state)
  assert.deepEqual(skillRecordLiveProjection.wire.viewSchema.parse(view), view)
})

test('the live projection exposes its own stable key', () => {
  assert.equal(LIVE_SKILL_KEY, 'skillRecordLive')
  assert.equal(skillRecordLiveProjection.stateVersion, 2)
})
