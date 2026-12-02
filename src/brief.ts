export type Action = { task: string; owner: string; due: string; done: boolean }
export type Brief = {
  title: string; decisions: string[]; blockers: string[]; summary: string;
  source: 'gateway' | 'offline'; actions: Action[]
}
export type Meeting = Omit<Brief, 'actions'> & { id: string; createdAt: string; actions: (Action & { id: string })[] }
export type Board = { id: string; name: string; meetings: Meeting[] }
export const noteMax = 4000

export const sample = `Website launch sync
Decision: Keep the launch date on Friday; scope stays to the three core pages.
Action: Finalize the pricing page — @Maya — due Friday
Action: Add alt text to product screenshots — @Theo — due Thursday
Action: Send the launch checklist to support — @June
Blocker: Analytics access is still pending.
Blocker: Legal needs to approve the privacy copy.
Please flag surprises in the launch channel.`

export function object(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected a JSON object.')
  return value as Record<string, unknown>
}

export function line(value: unknown, max: number, allowEmpty = false) {
  if (typeof value !== 'string') throw Error('Expected text.')
  const text = value.trim().replace(/\s+/g, ' ')
  if ((!allowEmpty && !text) || text.length > max) throw Error(`Enter ${allowEmpty ? 'at most' : '1–'}${max} characters.`)
  return text
}

export function readNotes(value: unknown) {
  if (typeof value !== 'string' || !value.trim() || value.length > noteMax) {
    throw Error(`Paste 1–${noteMax} characters of notes.`)
  }
  return value.trim()
}

export function readAction(value: unknown): Action {
  const raw = object(value)
  return {
    task: line(raw.task, 240), owner: line(raw.owner ?? '', 60, true),
    due: line(raw.due ?? '', 60, true), done: raw.done === true,
  }
}

export function readBrief(value: unknown): Brief {
  const raw = object(value)
  const list = (items: unknown) => {
    if (!Array.isArray(items) || items.length > 10) throw Error('Expected at most ten entries per section.')
    return items.map(item => line(item, 240))
  }
  if (!Array.isArray(raw.actions) || raw.actions.length > 10) throw Error('Expected at most ten action items.')
  return {
    title: line(raw.title, 100), decisions: list(raw.decisions), blockers: list(raw.blockers),
    summary: line(raw.summary, 700), actions: raw.actions.map(readAction),
    source: raw.source === 'gateway' ? 'gateway' : 'offline',
  }
}

export function fallback(notes: string): Brief {
  const lines = notes.split(/\r?\n/).map(line => line.replace(/^\s*(?:[-*•]\s+|\d+[.)]\s+)?/, '').trim()).filter(Boolean)
  const result: Brief = { title: 'Meeting brief', decisions: [], actions: [], blockers: [], summary: '', source: 'offline' }
  const rest: string[] = []
  for (const text of lines) {
    const match = /^(decision|decided|action(?: item)?|todo|blocker|blocked)\s*:\s*(.+)$/i.exec(text)
    if (!match) { rest.push(text); continue }
    const [, tag, detail] = match
    if (/^decid|decision/i.test(tag)) {
      if (result.decisions.length < 10) result.decisions.push(detail.slice(0, 240))
    } else if (/^block/i.test(tag)) {
      if (result.blockers.length < 10) result.blockers.push(detail.slice(0, 240))
    } else if (result.actions.length < 10) {
      const owner = /(?:^|\s)@([\p{L}\p{N}._-]+)/u.exec(detail)
      const due = /(?:^|\s)due\s+(.+)$/i.exec(detail)
      const task = detail.slice(0, Math.min(owner?.index ?? detail.length, due?.index ?? detail.length))
        .replace(/[\s—–-]+$/, '') || detail
      result.actions.push({ task: task.slice(0, 240), owner: owner?.[1].slice(0, 60) ?? '',
        due: due?.[1].slice(0, 60) ?? '', done: false })
    }
  }
  if (rest.length > 1 && rest[0].length <= 100) result.title = rest.shift()!
  result.summary = rest.join(' ').slice(0, 700) || 'Meeting notes organized into decisions, actions and blockers.'
  return readBrief(result)
}

const inline = (text: string, slack: boolean) => slack
  ? text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  : text.replace(/[\\`*_{}\[\]()<>#|!]/g, '\\$&')

export function formatBrief(brief: Brief, format: 'markdown' | 'slack' | 'email') {
  const slack = format === 'slack'
  const clean = (text: string) => format === 'email' ? text : inline(text, slack)
  const heading = (text: string, top = false) => format === 'email' ? text
    : slack ? `*${text.replace(/[*_~`]/g, '')}*` : `${top ? '#' : '##'} ${text}`
  const bullet = slack ? '•' : '-'
  const action = (a: Action) => {
    const box = format === 'markdown' ? (a.done ? '[x]' : '[ ]') : (a.done ? '✓' : '○')
    return `${bullet} ${box} ${clean(a.task)} — ${clean(a.owner || 'Unassigned')} · ${clean(a.due ? 'Due ' + a.due : 'No due date')}`
  }
  const group = (label: string, items: string[]) => [heading(label), ...(items.length ? items : [bullet + ' None recorded'])].join('\n')
  return [
    format === 'email' ? 'Subject: ' + brief.title : heading(clean(brief.title), true),
    clean(brief.summary),
    group('Decisions', brief.decisions.map(text => bullet + ' ' + clean(text))),
    group('Action items', brief.actions.map(action)),
    group('Blockers', brief.blockers.map(text => bullet + ' ' + clean(text))),
  ].join('\n\n')
}
