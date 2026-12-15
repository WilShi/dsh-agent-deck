/**
 * Durable deck state: thread metadata (threads.json), registered repos
 * (repos.json), and one append-only JSONL event log per thread under events/.
 * Meta writes are atomic (tmp + rename) and debounced; event appends are
 * serialized per thread so seq order matches write order.
 * @module
 */
import { appendFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { existsSync, readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const META_DEBOUNCE_MS = 200

/** @param {string} dir */
function ensureDir(dir) { mkdirSync(dir, { recursive: true }) }

/** Read and parse a JSON file, returning fallback when missing or corrupt. */
function readJsonSafe(file, fallback) {
  try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return fallback }
}

export class DeckStore {
  /** @param {string} dataDir absolute directory owning all deck state */
  constructor(dataDir) {
    this.dataDir = dataDir
    this.eventsDir = join(dataDir, 'events')
    ensureDir(this.eventsDir)
    /** @type {Map<string, object>} */
    this.threads = new Map(Object.entries(readJsonSafe(join(dataDir, 'threads.json'), {})))
    /** @type {Map<string, object>} */
    this.repos = new Map(Object.entries(readJsonSafe(join(dataDir, 'repos.json'), {})))
    /** @type {Map<string, number>} */
    this.seq = new Map()
    /** @type {Map<string, Promise<void>>} */
    this.appendChains = new Map()
    this.metaTimer = null
    this.metaDirty = false
    this.closed = false
    for (const id of this.threads.keys()) this.seq.set(id, lastSeq(join(this.eventsDir, id + '.jsonl')))
  }

  listThreads() { return [...this.threads.values()].sort((a, b) => b.updatedAt - a.updatedAt) }
  getThread(id) { return this.threads.get(id) ?? null }
  listRepos() { return [...this.repos.values()] }
  getRepo(path) { return this.repos.get(path) ?? null }

  /** @param {object} record complete thread record with unique id */
  createThread(record) {
    this.threads.set(record.id, record)
    this.seq.set(record.id, 0)
    this.scheduleMeta()
    return record
  }

  /** @param {string} id @param {object} patch partial record fields */
  updateThread(id, patch) {
    const current = this.threads.get(id)
    if (current === undefined) return null
    const next = { ...current, ...patch, updatedAt: Date.now() }
    this.threads.set(id, next)
    this.scheduleMeta()
    return next
  }

  /** @param {string} path @param {object} record */
  deleteRepo(path) {
    this.repos.delete(path)
    this.scheduleMeta()
  }

  putRepo(path, record) {
    this.repos.set(path, record)
    this.scheduleMeta()
    return record
  }

  /**
   * Append one event to the thread log; assigns seq and ts.
   * @param {string} id @param {object} event event body without seq/ts
   * @returns {Promise<object>} the stored event
   */
  appendEvent(id, event) {
    const seq = (this.seq.get(id) ?? 0) + 1
    this.seq.set(id, seq)
    const stored = { seq, ts: Date.now(), ...event }
    const line = JSON.stringify(stored) + '\n'
    const file = join(this.eventsDir, id + '.jsonl')
    const prev = this.appendChains.get(id) ?? Promise.resolve()
    const next = prev.then(() => appendFile(file, line, 'utf8')).catch(() => {})
    this.appendChains.set(id, next)
    return next.then(() => stored)
  }

  /**
   * Read persisted events with seq >= from.
   * @param {string} id @param {number} from @param {number} limit
   */
  async readEvents(id, from = 0, limit = 20000) {
    let text
    try { text = await readFile(join(this.eventsDir, id + '.jsonl'), 'utf8') } catch { return [] }
    const out = []
    for (const line of text.split('\n')) {
      if (line === '') continue
      try {
        const event = JSON.parse(line)
        if (event.seq >= from) out.push(event)
        if (out.length >= limit) break
      } catch { /* skip torn line */ }
    }
    return out
  }

  /** @param {string} id */
  async deleteThread(id) {
    this.threads.delete(id)
    this.seq.delete(id)
    this.appendChains.delete(id)
    this.scheduleMeta()
    await rm(join(this.eventsDir, id + '.jsonl'), { force: true })
  }

  scheduleMeta() {
    this.metaDirty = true
    if (this.metaTimer !== null || this.closed) return
    this.metaTimer = setTimeout(() => {
      this.metaTimer = null
      void this.flush()
    }, META_DEBOUNCE_MS)
  }

  /** Write dirty metadata atomically; safe to call repeatedly. */
  async flush() {
    if (!this.metaDirty) return
    this.metaDirty = false
    await writeAtomic(join(this.dataDir, 'threads.json'), JSON.stringify(Object.fromEntries(this.threads), null, 1))
    await writeAtomic(join(this.dataDir, 'repos.json'), JSON.stringify(Object.fromEntries(this.repos), null, 1))
  }

  async close() {
    this.closed = true
    if (this.metaTimer !== null) { clearTimeout(this.metaTimer); this.metaTimer = null }
    await Promise.all([...this.appendChains.values()])
    await this.flush()
  }
}

/** Last seq in a JSONL log, 0 when missing; tolerates a torn final line. */
function lastSeq(file) {
  if (!existsSync(file)) return 0
  try {
    const text = readFileSync(file, 'utf8')
    const lines = text.split('\n').filter(l => l !== '')
    for (let i = lines.length - 1; i >= 0 && i >= lines.length - 5; i--) {
      try { return JSON.parse(lines[i]).seq ?? 0 } catch { /* torn tail */ }
    }
  } catch { /* unreadable log */ }
  return 0
}

/** @param {string} file @param {string} content */
async function writeAtomic(file, content) {
  const tmp = file + '.tmp-' + process.pid
  await writeFile(tmp, content, 'utf8')
  await rename(tmp, file)
}
