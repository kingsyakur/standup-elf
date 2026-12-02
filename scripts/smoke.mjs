import assert from 'node:assert/strict'
import { fallback, sample } from '../src/brief.ts'

const base = process.argv[2] ?? 'http://localhost:8888'
const request = (path, init) => fetch(new URL(path, base), init)
const api = (path, init) => request('/api/work/' + path, init)
const send = (data, method = 'POST') => ({
  method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
})
const ok = async (response, status) => {
  const text = await response.text()
  assert.equal(response.status, status, text)
  return JSON.parse(text)
}
await ok(await api('extract', send({ notes: '' })), 400)
await ok(await api('boards', send({ name: '' })), 400)
const { brief, usage } = await ok(await api('extract', send({ notes: sample })), 200)
if (process.argv.includes('--require-ai')) assert.equal(brief.source, 'gateway')
assert.ok(brief.actions.length > 0)
assert.ok(brief.decisions.length > 0)
assert.ok(brief.blockers.length > 0)
console.log('Extraction:', brief.source, usage ?? '(no AI usage)')

const { board: { id }, removal } = await ok(await api('boards', send({ name: 'Standup Elf smoke workspace' })), 201)
let actionId
try {
  const page = await request('/b/' + id)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /Standup Elf/)
  assert.deepEqual((await ok(await api(id), 200)).board.meetings, [])
  await ok(await api(id + '/meetings', send({ brief: {} })), 400)
  const { id: first } = await ok(await api(id + '/meetings', send({ brief })), 201)
  const secondBrief = fallback('Notes for the follow-up')
  const { id: second } = await ok(await api(id + '/meetings', send({ brief: secondBrief })), 201)
  const history = (await ok(await api(id), 200)).board.meetings
  assert.equal(history.length, 2)
  assert.deepEqual(history.find(m => m.id === second).actions, [])
  const item = history.find(m => m.id === first).actions[0]
  actionId = item.id
  const changed = { task: 'Confirm the smoke run', owner: 'Smoke Owner', due: '2026-12-12', done: true }
  await ok(await api(id + '/actions/' + actionId, send({ task: '' }, 'PATCH')), 400)
  await ok(await api(id + '/actions/' + actionId, send(changed, 'PATCH')), 200)
  const matches = (await ok(await api(id + '?q=' + encodeURIComponent('smoke owner')), 200)).board.meetings
  assert.equal(matches.length, 1)
  assert.deepEqual(matches[0].actions[0], { id: actionId, ...changed })
  assert.deepEqual((await ok(await api(id + '?q=does-not-exist'), 200)).board.meetings, [])
  await ok(await api(id, { method: 'DELETE' }), 401)
  console.log('Invite opened; two meetings persisted; checked, edited and reassigned action found by board search.')
} finally {
  await ok(await api(id, { method: 'DELETE', headers: { authorization: 'Bearer ' + removal } }), 200)
  await ok(await api(id), 404)
  if (actionId) await ok(await api(id + '/actions/' + actionId, send({ task: 'Deleted' }, 'PATCH')), 404)
  console.log('Deleted tagged smoke board and cascaded meeting/action rows; board and action lookups HTTP 404.')
}
