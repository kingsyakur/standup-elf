import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fallback, formatBrief, noteMax, readBrief, readNotes, sample } from '../src/brief.ts'

test('fallback extracts labeled sections, retaining explicit owners and dates', () => {
  const brief = fallback(sample)
  assert.equal(brief.title, 'Website launch sync')
  assert.equal(brief.decisions.length, 1)
  assert.equal(brief.blockers.length, 2)
  assert.deepEqual(brief.actions[0], { task: 'Finalize the pricing page', owner: 'Maya', due: 'Friday', done: false })
  assert.equal(brief.actions[2].due, '')
  assert.deepEqual(readBrief(brief), brief)
})

test('unstructured or empty fallback does not invent action items', () => {
  assert.deepEqual(fallback('A few folks chatted.').actions, [])
  assert.equal(fallback('   ').title, 'Meeting brief')
  assert.match(fallback('  ').summary, /Meeting notes/)
})

test('rejects empty or long notes and malformed extraction output', () => {
  for (const value of [null, '  ', 'x'.repeat(noteMax + 1)]) assert.throws(() => readNotes(value))
  assert.throws(() => readBrief({ ...fallback(sample), actions: [{ task: '' }] }))
  assert.throws(() => readBrief({ ...fallback(sample), blockers: Array(11).fill('pending') }))
})

test('copy formats include action status, owner, date, and their own headings', () => {
  const brief = fallback(sample)
  brief.actions[0].done = true
  assert.match(formatBrief(brief, 'markdown'), /- \[x\] Finalize the pricing page — Maya · Due Friday/)
  assert.match(formatBrief(brief, 'slack'), /\*Decisions\*/)
  assert.match(formatBrief(brief, 'email'), /^Subject: Website launch sync/)
  assert.match(formatBrief(fallback('Recap'), 'email'), /None recorded/)
})
