import test from 'node:test'
import assert from 'node:assert/strict'
import {
  summarizeSession, slashGestures, gestureQuote, parseSkillResult, exitOfText,
  isVerificationCommand, observeCatalog, createStore, attributeEvent,
} from '../lib/data.js'

function ev(type, seq, time, data) { return { type, seq, time, data } }
function userMsg(seq, time, text, extra = {}) {
  return ev('user/message', seq, time, { role: 'user', content: [{ type: 'text', text }], source: { kind: 'user', ...extra } })
}
function skillCall(seq, time, callId, name) {
  return ev('tool/call', seq, time, { turn: 1, step: 1, callId, name: 'skill', arguments: JSON.stringify({ name }) })
}
function skillResult(seq, time, callId, name, body = '# body\nline2') {
  return ev('tool/result', seq, time, {
    turn: 1, step: 1,
    message: { role: 'tool', source: { kind: 'tool', callId }, toolCallId: callId, isError: false,
      content: [{ type: 'text', text: `<skill_content name="${name}">\n<skill_resources>\nBase directory for this skill: /Users/u/.agents/skills/${name}\n</skill_resources>\n<skill_instructions>\n${body}\n</skill_instructions>\n</skill_content>` }] },
  })
}
function bashCall(seq, time, callId, command) {
  return ev('tool/call', seq, time, { turn: 1, step: 2, callId, name: 'bash', arguments: JSON.stringify({ command }) })
}
function bashResult(seq, time, callId, text, isError = false) {
  return ev('tool/result', seq, time, { turn: 1, step: 2, message: { role: 'tool', source: { kind: 'tool', callId }, toolCallId: callId, isError, content: [{ type: 'text', text }] } })
}
function writeCall(seq, time, callId, path) {
  return ev('tool/call', seq, time, { turn: 1, step: 3, callId, name: 'write', arguments: JSON.stringify({ file_path: path, content: 'x' }) })
}
const catalog = { nextjs: { description: 'Next.js expert, use when debugging Next.js apps.' } }

test('slashGesture extracts whitespace-bounded /name and quotes it', () => {
  assert.deepEqual(slashGestures('用 /spec-driven 做这个'), ['spec-driven'])
  assert.deepEqual(slashGestures('看 a/b 路径和 /not-a-skill，尾部 /ok'), ['not-a-skill', 'ok'])
  assert.ok(gestureQuote('请用 /spec-driven 来收敛讨论', 'spec-driven').includes('/spec-driven'))
})

test('skill result parses base dir, lines and characters', () => {
  const r = parseSkillResult('```<skill_content name="nextjs">\n<skill_resources>\nBase directory for this skill: /x/nextjs\n</skill_resources>\n<skill_instructions>\nabc\ndef\n</skill_instructions></skill_content>```')
  assert.equal(r.name, 'nextjs')
  assert.equal(r.baseDir, '/x/nextjs')
  assert.equal(r.lines, 4)
  assert.ok(r.chars > 0)
})

test('exit marker and verification command classification', () => {
  assert.equal(exitOfText('ok\n[exit code: 1]'), 1)
  assert.equal(exitOfText('ok'), null)
  assert.equal(isVerificationCommand('npm run build'), true)
  assert.equal(isVerificationCommand('npm test'), true)
  assert.equal(isVerificationCommand('ls -la'), false)
  assert.equal(isVerificationCommand("python3 - <<'EOF'\nprint('npm test')\nEOF"), false)
})

test('auto-selected skill: description basis, loaded body, subsequent action, verified outcome', () => {
  const events = [
    ev('turn/start', 1, 1000, { turn: 1 }),
    userMsg(2, 1001, '修一个 Next.js 页面刷新会闪的问题'),
    skillCall(3, 1002, 'c1', 'nextjs'),
    skillResult(4, 1003, 'c1', 'nextjs'),
    writeCall(5, 1004, 'c2', '/repo/app/page.tsx'),
    bashCall(6, 1005, 'c3', 'npm run build'),
    bashResult(7, 1006, 'c3', 'build ok'),
    ev('turn/end', 8, 1007, { turn: 1, reason: { kind: 'completed' } }),
  ]
  const s = summarizeSession({ id: 's1', title: 'T', header: { cwd: '/repo' }, events, catalog })
  assert.equal(s.turns.length, 1)
  const t = s.turns[0]
  assert.equal(t.skills.length, 1)
  assert.equal(t.skills[0].via, 'auto')
  assert.equal(t.skills[0].description, catalog.nextjs.description)
  assert.equal(t.skills[0].loaded.baseDir, '/Users/u/.agents/skills/nextjs')
  assert.equal(t.checks.length, 1)
  assert.equal(t.checks[0].ok, true)
  assert.equal(t.outcome, 'verified')
  const after = t.actions.filter((a) => a.afterSkill)
  assert.equal(after.length, 2)
  assert.equal(after[0].kind, 'write')
  assert.equal(after[0].target, '/repo/app/page.tsx')
})

test('manual invocation via /name gesture is labelled manual with user quote', () => {
  const events = [
    ev('turn/start', 1, 1000, { turn: 1 }),
    userMsg(2, 1001, '请用 /nextjs 帮我看看这个页面'),
    skillCall(3, 1002, 'c1', 'nextjs'),
    skillResult(4, 1003, 'c1', 'nextjs'),
    ev('turn/end', 5, 1004, { turn: 1, reason: { kind: 'completed' } }),
  ]
  const s = summarizeSession({ id: 's2', header: {}, events, catalog })
  assert.equal(s.turns[0].skills[0].via, 'manual')
  assert.ok(s.turns[0].skills[0].quote.includes('/nextjs'))
  assert.equal(s.turns[0].outcome, 'unverified')
})

test('no skill call → not-used; failed check → failed; incomplete turn → incomplete', () => {
  let s = summarizeSession({ id: 's3', header: {}, events: [
    ev('turn/start', 1, 1000, { turn: 1 }), userMsg(2, 1001, '改个错字'), ev('turn/end', 3, 1002, { turn: 1, reason: { kind: 'completed' } }),
  ], catalog })
  assert.equal(s.turns[0].outcome, 'not-used')
  assert.equal(s.turns[0].abnormalEnd, false)

  s = summarizeSession({ id: 's4', header: {}, events: [
    ev('turn/start', 1, 1000, { turn: 1 }), userMsg(2, 1001, '修 /nextjs 的 bug'),
    skillCall(3, 1002, 'c1', 'nextjs'), skillResult(4, 1003, 'c1', 'nextjs'),
    bashCall(5, 1004, 'c2', 'npm test'), bashResult(6, 1005, 'c2', '1 failed\n[exit code: 1]'),
    ev('turn/end', 7, 1006, { turn: 1, reason: { kind: 'completed' } }),
  ], catalog })
  assert.equal(s.turns[0].outcome, 'failed')
  assert.equal(s.turns[0].checks[0].ok, false)

  s = summarizeSession({ id: 's5', header: {}, events: [
    ev('turn/start', 1, 1000, { turn: 1 }), userMsg(2, 1001, '修 bug'),
    skillCall(3, 1002, 'c1', 'nextjs'), skillResult(4, 1003, 'c1', 'nextjs'),
    ev('turn/end', 5, 1004, { turn: 1, reason: { kind: 'aborted', reason: { kind: 'user' } } }),
  ], catalog })
  assert.equal(s.turns[0].outcome, 'incomplete')
})

test('observeCatalog: baseline emits nothing; later description change reports before/after', () => {
  const store = createStore()
  const skill = { name: 'a', description: 'old', whenToUse: '', invocation: { modelInvocable: true, userInvocable: true }, source: 'user-agents', provider: 'fs', path: '/x/a/SKILL.md' }
  assert.deepEqual(observeCatalog(store, [skill], 1000), [])
  assert.equal(store.baselineAt, 1000)
  const changed = { ...skill, description: 'new', invocation: { modelInvocable: false, userInvocable: true } }
  const events = observeCatalog(store, [changed], 2000)
  assert.equal(events.length, 1)
  const diff = Object.fromEntries(events[0].changes.map((c) => [c.field, c]))
  assert.equal(diff.description.before, 'old')
  assert.equal(diff.description.after, 'new')
  assert.equal(diff.modelInvocable.before, true)
  assert.equal(diff.modelInvocable.after, false)
})

test('manual /name arrives as a skill-invocation user message with no skill tool call', () => {
  const body = '<skill_content name="humanizer">\n<skill_resources>\nResources for this skill are managed by provider "p".\n</skill_resources>\n<skill_instructions>\nline1\nline2\n</skill_instructions>\n</skill_content>'
  const events = [
    ev('turn/start', 1, 1000, { turn: 1 }),
    userMsg(2, 1001, '请用 /humanizer 改这段口播稿'),
    ev('user/message', 3, 1002, { role: 'user', content: [{ type: 'text', text: body }], source: { kind: 'skill-invocation', name: 'humanizer', form: 'instructions' } }),
    ev('turn/end', 4, 1003, { turn: 1, reason: { kind: 'completed' } }),
  ]
  const s = summarizeSession({ id: 's-inj', header: {}, events, catalog: { humanizer: { description: 'd' } } })
  const t = s.turns[0]
  assert.equal(t.skills.length, 1)
  assert.equal(t.skills[0].name, 'humanizer')
  assert.equal(t.skills[0].via, 'manual')
  assert.ok(t.skills[0].quote.includes('/humanizer'))
  assert.ok(t.skills[0].quote.includes('改这段口播稿'))
  assert.equal(t.skills[0].loaded.lines, 4)
  assert.equal(t.skills[0].loaded.baseDir, null)
  assert.equal(t.userText, '请用 /humanizer 改这段口播稿') // the injected body is not quoted as the user
  assert.equal(t.outcome, 'unverified')
})

test('body-only SKILL.md edit is reported with before/after', () => {
  const store = createStore()
  const base = { name: 'a', description: 'same', whenToUse: '', invocation: { modelInvocable: true, userInvocable: true }, source: 'user-agents', provider: 'fs', path: '/x/a/SKILL.md', hash: 'h1', body: 'old body' }
  assert.deepEqual(observeCatalog(store, [base], 1000), [])
  const edited = { ...base, hash: 'h2', body: 'new body' }
  const events = observeCatalog(store, [edited], 2000)
  assert.equal(events.length, 1)
  const diff = Object.fromEntries(events[0].changes.map((c) => [c.field, c]))
  assert.equal(diff.body.before, 'old body')
  assert.equal(diff.body.after, 'new body')
})

test('legacy snapshots without hash migrate silently (no spurious body event)', () => {
  const store = createStore()
  store.baselineAt = 1000
  store.snapshots = { a: { description: 'same', whenToUse: '', modelInvocable: true, userInvocable: true, source: 'user-agents', provider: 'fs', path: '/x/a/SKILL.md' } }
  const now = { name: 'a', description: 'same', whenToUse: '', invocation: { modelInvocable: true, userInvocable: true }, source: 'user-agents', provider: 'fs', path: '/x/a/SKILL.md', hash: 'h1', body: 'body' }
  assert.deepEqual(observeCatalog(store, [now], 2000), [])
  assert.equal(store.snapshots.a.hash, 'h1')
})

test('attributeEvent requires an in-window write to the exact SKILL.md, not another file', () => {
  const event = { name: 'a', kind: 'changed' }
  const opts = { path: '/x/a/SKILL.md', from: 100, to: 200 }
  const readOnly = { id: 's1', turns: [{ turn: 1, actions: [{ kind: 'read', target: '/x/a/SKILL.md', seq: 2, at: 150, afterSkill: true }] }] }
  assert.equal(attributeEvent(event, [readOnly], opts), null)
  const otherFile = { id: 's2', turns: [{ turn: 2, actions: [{ kind: 'write', name: 'write', target: '/x/a/notes.md', at: 150 }] }] }
  assert.equal(attributeEvent(event, [otherFile], opts), null)
  const stale = { id: 's3', turns: [{ turn: 2, actions: [{ kind: 'write', name: 'write', target: '/x/a/SKILL.md', at: 50 }] }] }
  assert.equal(attributeEvent(event, [stale], opts), null)
  const writer = { id: 's4', title: '改 a', turns: [{ turn: 2, actions: [{ kind: 'write', name: 'write', target: '/x/a/SKILL.md', seq: 3, afterSkill: false, callId: 'c9', at: 123 }] }] }
  const hit = attributeEvent(event, [writer], opts)
  assert.equal(hit.sessionId, 's4')
  assert.equal(hit.turn, 2)
  const bash = { id: 's5', turns: [{ turn: 1, actions: [{ kind: 'bash', name: 'bash', target: 'printf x > /x/a/SKILL.md', at: 130 }] }] }
  assert.equal(attributeEvent(event, [bash], opts).sessionId, 's5')
  const readsThenElsewhere = { id: 's6', turns: [{ turn: 1, actions: [{ kind: 'bash', name: 'bash', target: 'grep foo /x/a/SKILL.md > /tmp/out', at: 130 }] }] }
  assert.equal(attributeEvent(event, [readsThenElsewhere], opts), null)
  const multiline = { id: 's7', turns: [{ turn: 1, actions: [{ kind: 'bash', name: 'bash', target: 'echo hi', command: 'echo hi\nprintf y >> /x/a/SKILL.md', at: 130 }] }] }
  assert.equal(attributeEvent(event, [multiline], opts).sessionId, 's7')
})
