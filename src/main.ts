import './style.css'
import { fallback, formatBrief, readNotes, sample, type Action, type Board, type Brief, type Meeting } from './brief.ts'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const btn = (id: string) => el<HTMLButtonElement>(id)
const inp = (id: string) => el<HTMLInputElement>(id)
const textarea = (id: string) => el<HTMLTextAreaElement>(id)
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = cls
  return node
}
const note = (id: string, text: string) => { el(id).textContent = text }
const failure = (err: unknown) => err instanceof Error ? err.message : 'Something went wrong. Please try again.'
let board: Board | undefined
let draft: Brief | undefined
let selected: Meeting | undefined
let version = 0
let boardVersion = 0
let saveWhenCreated = false
let sourceLabel = ''

function requestBody(value: unknown, method = 'POST'): RequestInit {
  return { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(value) }
}
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api/work/' + path, init)
  const data = await response.json()
  if (!response.ok) throw Error(data.error ?? 'Request failed. Please try again.')
  return data
}
const storageKey = (id: string) => 'standup-elf:removal:' + id

function removalKey(id: string) {
  try { return localStorage.getItem(storageKey(id)) ?? '' } catch { return '' }
}
let sessionRemoval = ''

function showBoard(value: Board) {
  board = value
  note('mode', 'SHARED TEAM WORKSPACE')
  note('workspace-title', value.name)
  note('intro-description', 'Turn notes into next steps and keep decisions where the whole team can find them.')
  btn('share').hidden = false
  el('history').hidden = false
  btn('delete-board').hidden = !sessionRemoval && !removalKey(value.id)
  renderHistory(value.meetings)
}

function renderHistory(meetings: Meeting[]) {
  const items = meetings.map(meeting => {
    const item = make('button', '', 'meeting')
    item.type = 'button'
    item.setAttribute('aria-pressed', String(selected?.id === meeting.id))
    item.append(make('strong', meeting.title), make('span', date(meeting.createdAt)))
    item.onclick = () => { version++; selected = meeting; draft = undefined; render(); renderHistory(meetings) }
    return item
  })
  el('meeting-list').replaceChildren(...items)
  note('history-status', items.length ? '' : inp('query').value.trim() ? 'No matching meetings.' : 'No meetings yet. Save your first brief.')
}
const date = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value))

async function refresh(id: string, query = '', selection?: string) {
  const current = ++boardVersion
  const { board: value } = await api<{ board: Board }>(id + '?q=' + encodeURIComponent(query))
  if (current !== boardVersion) return
  if (selection) selected = value.meetings.find(m => m.id === selection)
  else if (selected) selected = value.meetings.find(m => m.id === selected?.id) ?? selected
  if (!selected && !draft && !query) selected = value.meetings[0]
  showBoard(value)
  render()
}

function actionRow(action: Action & { id?: string }, index: number) {
  const form = make('form', '', 'task')
  const done = make('input')
  done.type = 'checkbox'
  done.checked = action.done
  done.setAttribute('aria-label', 'Completed: ' + action.task)
  const fields = make('div', '', 'task-fields')
  const editor = <K extends 'input' | 'textarea'>(label: string, value: string, max: number, tag: K) => {
    const wrapper = make('label', label)
    const input = make(tag)
    input.value = value
    input.maxLength = max
    wrapper.append(input)
    fields.append(wrapper)
    return input
  }
  const task = editor('Action', action.task, 240, 'textarea')
  task.rows = 1
  task.required = true
  const owner = editor('Owner', action.owner, 60, 'input')
  owner.placeholder = 'Unassigned'
  const due = editor('Due', action.due, 60, 'input')
  due.placeholder = 'No due date'
  const save = make('button', 'Update', 'quiet')
  form.append(done, fields, save)
  const persist = async (updated: Action, preserveFields: boolean) => {
    const active = selected ?? draft
    if (!active) return
    const controls = [done, save, task, owner, due]
    controls.forEach(control => { control.disabled = true })
    try {
      if (action.id && board) await api(board.id + '/actions/' + action.id, requestBody(updated, 'PATCH'))
      Object.assign(active.actions[index], updated)
      if ((selected ?? draft) === active) {
        if (preserveFields) updateProgress(active.actions)
        else render()
        note('brief-status', 'Action updated.')
      }
    } catch (err) {
      done.checked = action.done
      note('brief-status', failure(err))
    } finally { controls.forEach(control => { control.disabled = false }) }
  }
  form.onsubmit = event => {
    event.preventDefault()
    if (!task.value.trim()) { note('brief-status', 'Enter an action before updating.'); return }
    void persist({ task: task.value.trim(), owner: owner.value.trim(), due: due.value.trim(), done: done.checked }, false)
  }
  done.onchange = () => { void persist({ task: action.task, owner: action.owner, due: action.due, done: done.checked }, true) }
  return form
}

function updateProgress(actions: Action[]) {
  note('progress', actions.filter(a => a.done).length + ' / ' + actions.length + ' DONE')
}

function render() {
  const brief = selected ?? draft
  el('blank').hidden = Boolean(brief)
  el('brief').hidden = !brief
  el('source').hidden = !brief
  textarea('copy-preview').hidden = true
  note('brief-status', '')
  if (!brief) return
  note('source', selected ? (brief.source === 'gateway' ? 'AI GATEWAY' : 'OFFLINE BRIEF') : sourceLabel)
  note('meeting-title', brief.title)
  note('meeting-date', selected ? date(selected.createdAt) : 'UNSAVED DRAFT')
  note('summary', brief.summary)
  btn('save').hidden = Boolean(selected)
  btn('save').textContent = board ? 'Save to board' : 'Create board & save'
  updateProgress(brief.actions)
  el('action-list').replaceChildren(...(brief.actions.length ? brief.actions.map(actionRow) : [make('p', 'No action items recorded.', 'empty')]))
  for (const key of ['decisions', 'blockers'] as const) {
    el(key).replaceChildren(...(brief[key].length ? brief[key] : ['None recorded.']).map(text => make('li', text)))
  }
}

function showDraft(brief: Brief, label: string) {
  version++
  draft = brief
  selected = undefined
  sourceLabel = label
  render()
  if (board) renderHistory(board.meetings)
  if (matchMedia('(max-width: 720px)').matches) el('brief-title').scrollIntoView({ block: 'start' })
}

const notes = textarea('notes')
function count() { note('usage', notes.value.length + ' / 4000') }
notes.oninput = count
btn('sample').onclick = () => {
  notes.value = sample
  count()
  showDraft(fallback(sample), 'SAMPLE BRIEF')
}
el<HTMLFormElement>('notes-form').onsubmit = async event => {
  event.preventDefault()
  let text: string
  try { text = readNotes(notes.value) } catch (err) { note('brief-status', failure(err)); return }
  btn('extract').disabled = true
  const current = ++version
  note('brief-status', 'Reading your notes…')
  try {
    const result = await api<{ brief: Brief; limited?: boolean }>('extract', requestBody({ notes: text }))
      .catch(() => ({ brief: fallback(text), limited: false }))
    if (version !== current) return
    showDraft(result.brief, result.brief.source === 'gateway' ? 'AI GATEWAY' : 'OFFLINE FALLBACK')
    if (result.limited) note('brief-status', 'Daily AI limit reached. The offline brief only recognizes labeled lines.')
    else if (result.brief.source === 'offline') note('brief-status', 'AI unavailable. Offline mode only recognizes labeled lines.')
  } finally { btn('extract').disabled = false }
}

const dialog = el<HTMLDialogElement>('board-dialog')
function openDialog(saveDraft: boolean) {
  saveWhenCreated = saveDraft
  inp('board-name').value = ''
  note('board-status', '')
  dialog.showModal()
  inp('board-name').focus()
}
btn('new-board').onclick = () => openDialog(false)
btn('cancel-board').onclick = () => dialog.close()
el<HTMLFormElement>('board-form').onsubmit = async event => {
  event.preventDefault()
  const save = saveWhenCreated
  btn('create-board').disabled = true
  btn('cancel-board').disabled = true
  try {
    const { board: value, removal } = await api<{ board: Board; removal: string }>('boards', requestBody({ name: inp('board-name').value }))
    boardVersion++
    sessionRemoval = removal
    try { localStorage.setItem(storageKey(value.id), removal) } catch { /* deletion remains available for this session */ }
    history.pushState(null, '', '/b/' + value.id)
    inp('query').value = ''
    selected = undefined
    showBoard(value)
    dialog.close()
    render()
    if (save) await saveBrief()
  } catch (err) { note('board-status', failure(err)) }
  finally { btn('create-board').disabled = false; btn('cancel-board').disabled = false }
}

async function saveBrief() {
  if (!draft || !board) return
  const target = board.id
  const snapshot = draft
  btn('save').disabled = true
  note('brief-status', 'Saving meeting…')
  try {
    const { id } = await api<{ id: string }>(target + '/meetings', requestBody({ brief: snapshot }))
    if (board?.id !== target || draft !== snapshot) return
    draft = undefined
    inp('query').value = ''
    await refresh(target, '', id)
    note('brief-status', 'Meeting saved to this board.')
  } catch (err) { note('brief-status', failure(err)) }
  finally { btn('save').disabled = false }
}
btn('save').onclick = () => { if (board) void saveBrief(); else openDialog(true) }

btn('delete-board').onclick = async () => {
  if (!board || !confirm('Delete this board and all its meeting history?')) return
  const { id } = board
  btn('delete-board').disabled = true
  try {
    await api(id, { method: 'DELETE', headers: { authorization: 'Bearer ' + (sessionRemoval || removalKey(id)) } })
    try { localStorage.removeItem(storageKey(id)) } catch { /* storage is optional */ }
    location.assign('/')
  } catch (err) { note('workspace-status', failure(err)); btn('delete-board').disabled = false }
}

el<HTMLFormElement>('search-form').onsubmit = async event => {
  event.preventDefault()
  if (!board) return
  note('history-status', 'Looking for meetings…')
  try { await refresh(board.id, inp('query').value.trim()) }
  catch (err) { note('history-status', failure(err)) }
}

async function copy(text: string) { await navigator.clipboard.writeText(text) }
btn('share').onclick = async () => {
  if (!board) return
  const url = new URL('/b/' + board.id, location.origin).href
  try { await copy(url); note('workspace-status', 'Invite copied. Anyone with the link can edit.') }
  catch { prompt('Copy this invite link. Anyone with it can edit.', url) }
}
btn('copy-summary').onclick = async () => {
  const value = selected ?? draft
  if (!value) return
  const format = el<HTMLSelectElement>('format').value as 'markdown' | 'slack' | 'email'
  const text = formatBrief(value, format)
  try { await copy(text); note('brief-status', 'Summary copied.') }
  catch {
    const preview = textarea('copy-preview')
    preview.hidden = false
    preview.value = text
    preview.select()
    note('brief-status', 'Select and copy the summary above.')
  }
}

addEventListener('popstate', () => location.reload())
if (location.pathname.startsWith('/b/')) {
  btn('save').disabled = true
  note('workspace-status', 'Opening shared board…')
  void refresh(location.pathname.split('/')[2]).then(() => note('workspace-status', ''), err => note('workspace-status', failure(err)))
    .finally(() => { btn('save').disabled = false })
}
