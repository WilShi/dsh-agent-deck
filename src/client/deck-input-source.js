/**
 * Agent Deck input-trigger source for the DSH composer.
 *
 * The input-trigger contract (0.2.2 → 0.4) is a `candidates(session, req)`
 * lookup plus an `onPick` outcome. The previous source in `entry.jsx` was a
 * pre-contract `{ trigger, lexicon, onPick }` shape: it never satisfied the
 * contract, and its `#` trigger is not one of the trigger characters the
 * pipeline detects (only `/` and `@`). This module implements the current
 * contract for the selected deck thread's files on the `@` trigger.
 * @module
 */

/** Cap candidates for one trigger menu request. */
export const MAX_CANDIDATES = 50

/**
 * Build the deck file source (pure; tests drive it with a fake api).
 * @param {object} deps
 * @param {{files: (id: string, query: string) => Promise<{ok: boolean, body?: any}>}} deps.api
 * @param {() => string|null|undefined} deps.getSelectedThreadId
 * @param {(id: string) => object|null|undefined} deps.getThread
 */
export function createDeckFileSource({ api, getSelectedThreadId, getThread }) {
  return {
    trigger: '@',
    name: 'deck',
    order: 100,
    showGroupTitle: true,
    async candidates(_session, req = {}) {
      const threadId = getSelectedThreadId()
      if (threadId === null || threadId === undefined) return []
      try {
        const result = await api.files(threadId, req.query ?? '')
        if (req.signal?.aborted === true || result?.ok !== true) return []
        const files = Array.isArray(result.body?.files) ? result.body.files : []
        const thread = getThread(threadId)
        const cwd = typeof thread?.cwd === 'string' ? thread.cwd : ''
        return files
          .map(file => (typeof file === 'string' ? file : file?.path))
          .filter(path => typeof path === 'string' && path !== '')
          .slice(0, MAX_CANDIDATES)
          .map(path => {
            const absolute = path.startsWith('/') || cwd === '' ? path : cwd.replace(/\/$/, '') + '/' + path
            return { name: path, label: path, value: absolute, icon: 'file' }
          })
      } catch { return [] }
    },
    onPick({ candidate } = {}) {
      const value = typeof candidate?.value === 'string' && candidate.value !== '' ? candidate.value : candidate?.name
      if (typeof value !== 'string' || value === '') return undefined
      return { text: value + ' ' }
    },
  }
}
