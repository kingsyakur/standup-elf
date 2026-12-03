import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const read = path => readFileSync(new URL(`../agensi-skill/${path}`, import.meta.url), 'utf8')

test('Agensi skill has standalone Agent Skills metadata and an evidence-based brief template', () => {
  const skill = read('standup-elf/SKILL.md')
  const metadata = /^---\r?\nname: (.+)\r?\ndescription: (.+)\r?\n---\r?\n/.exec(skill)
  assert.ok(metadata)
  const [, name, description] = metadata
  assert.equal(name, 'standup-elf')
  assert.ok(description.length <= 1024)
  assert.match(skill, /^## Decisions\r?\n[\s\S]*^## Action items\r?\n[\s\S]*^## Blockers\r?\n/m)
  assert.match(skill, /Unassigned/)
  assert.match(skill, /No due date/)
  assert.doesNotMatch(skill, /https?:\/\//)
})

test('Agensi listing has a short title and summary, three to six features, and a $5 one-time price', () => {
  const listing = read('LISTING.md')
  const title = /^# (.+)/.exec(listing)?.[1]
  const summary = /^## Summary \(tagline\)\r?\n\r?\n(.+)/m.exec(listing)?.[1]
  const features = listing.split('## What it does')[1]?.split('## Description')[0]?.match(/^- .+/gm) ?? []
  assert.ok(title && title.length <= 60)
  assert.ok(summary && summary.length <= 300)
  assert.ok(features.length >= 3 && features.length <= 6)
  assert.match(listing, /^\$5 USD, one-time purchase\.$/m)
  assert.doesNotMatch(listing, /https?:\/\//)
})
