/**
 * Read-only bridge into DSH session projection cache: list recent DSH
 * conversations and seed deck threads from them (handoff). Never writes.
 * @module
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

const DSH_HOME = process.env.DSH_HOME ?? join(homedir(), '.dsh')
const PROJ_DIR = join(DSH_HOME, 'storages', 'session_projcache', 'sessions')

function readProj(file) {
  try {
    const j = JSON.parse(readFileSync(file, 'utf8'))
    const rec = j.record ?? {}
    const rows = rec.rows ?? {}
    const id = file.split('/').pop().replace(/\.json$/, '')
    const title = rows.title?.val ?? null
    const wd = rows.workingDirectory?.val
    const cwd = rec.identity?.cwd ?? (typeof wd === 'string' ? wd : wd?.cwd) ?? null
    const turns = rows.sessionStats?.val?.turns ?? null
    const outline = (rows.turnOutline?.val?.turns ?? []).slice(-6).map(t => ({
      turn: t.turn, prompt: String(t.prompt ?? '').slice(0, 160), response: String(t.response ?? '').slice(0, 200),
    }))
    const todos = (rows.todos?.val?.items ?? rows.todos?.val ?? []).slice(0, 8)
    return { id, title, cwd, turns, outline, todos, createdAt: rec.identity?.createdAt ?? null }
  } catch { return null }
}

export function listDshSessions(query = '', limit = 30) {
  let entries = []
  try {
    entries = readdirSync(PROJ_DIR).filter(f => f.endsWith('.json'))
      .map(f => ({ f, m: statSync(join(PROJ_DIR, f)).mtimeMs }))
      .sort((a, b) => b.m - a.m).slice(0, 120)
  } catch { return [] }
  const q = query.trim().toLowerCase()
  const out = []
  for (const e of entries) {
    const rec = readProj(join(PROJ_DIR, e.f))
    if (rec === null) continue
    if (q !== '' && !(rec.title ?? '').toLowerCase().includes(q) && !(rec.cwd ?? '').toLowerCase().includes(q)) continue
    out.push({ id: rec.id, title: rec.title, cwd: rec.cwd, turns: rec.turns, updatedAt: e.m, createdAt: rec.createdAt })
    if (out.length >= limit) break
  }
  return out
}

export function getDshSession(id) {
  if (!/^[\w-]+$/.test(id)) return null
  return readProj(join(PROJ_DIR, id + '.json'))
}

export function handoffSeed(rec) {
  const lines = ['Continue work from DSH session: ' + (rec.title ?? rec.id)]
  if (rec.cwd) lines.push('Workspace: ' + rec.cwd)
  if (rec.outline.length > 0) {
    lines.push('Recent turns:')
    for (const t of rec.outline) lines.push('- user: ' + t.prompt + (t.response ? ' / agent: ' + t.response : ''))
  }
  if (Array.isArray(rec.todos) && rec.todos.length > 0) {
    lines.push('Open todos:')
    for (const td of rec.todos) lines.push('- ' + (td.content ?? td.text ?? JSON.stringify(td)))
  }
  lines.push('Pick up where this left off; verify against the workspace and summarize changes.')
  return lines.join('\n')
}
