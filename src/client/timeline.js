/**
 * Pure fold from the persisted event log to renderable timeline items.
 * Agent text folds by (turn, messageId); tool updates merge null=unchanged;
 * plans replace per turn; approvals track their decision.
 * @module
 */

/**
 * @param {object[]} events seq-ordered deck events
 * @returns {object[]} timeline items with stable keys
 */
export function foldTimeline(events) {
  const items = []
  const tools = new Map()
  const approvals = new Map()
  const plans = new Map()
  let agent = null
  let thought = null

  const flushAgent = () => {
    if (agent !== null) { items.push(agent); agent = null }
  }
  const flushThought = () => {
    if (thought !== null) { items.push(thought); thought = null }
  }
  const flush = () => { flushThought(); flushAgent() }

  for (const event of events) {
    switch (event.type) {
      case 'user_prompt':
        flush()
        items.push({ kind: 'user', key: 'u' + event.seq, text: event.text, turn: event.turn })
        break
      case 'agent_chunk': {
        flushThought()
        if (agent !== null && (agent.turn !== event.turn || agent.messageId !== (event.messageId ?? null))) flushAgent()
        if (agent === null) agent = { kind: 'agent', key: 'a' + event.seq, turn: event.turn, messageId: event.messageId ?? null, text: '' }
        agent.text += event.text
        break
      }
      case 'thought_chunk': {
        flushAgent()
        if (thought !== null && thought.turn !== event.turn) flushThought()
        if (thought === null) thought = { kind: 'thought', key: 'th' + event.seq, turn: event.turn, text: '' }
        thought.text += event.text
        break
      }
      case 'tool_call': {
        flush()
        const item = {
          kind: 'tool', key: 'tc' + event.seq, toolCallId: event.toolCallId,
          title: event.title, toolKind: event.kind, status: event.status,
          locations: event.locations ?? [], content: event.content ?? [], rawInput: event.rawInput ?? null,
          rawOutput: null, turn: event.turn,
        }
        tools.set(event.toolCallId, item)
        items.push(item)
        break
      }
      case 'tool_update': {
        const item = tools.get(event.toolCallId)
        if (item === undefined) break
        if (event.status !== null && event.status !== undefined) item.status = event.status
        if (event.title !== null && event.title !== undefined) item.title = event.title
        if (event.kind !== null && event.kind !== undefined) item.toolKind = event.kind
        if (event.locations !== null && event.locations !== undefined) item.locations = event.locations
        if (Array.isArray(event.content) && event.content.length > 0) item.content = item.content.concat(event.content)
        if (event.rawOutput !== null && event.rawOutput !== undefined) item.rawOutput = event.rawOutput
        break
      }
      case 'plan': {
        flush()
        const existing = plans.get(event.turn)
        if (existing !== undefined) {
          existing.entries = event.entries
        } else {
          const item = { kind: 'plan', key: 'pl' + event.seq, turn: event.turn, entries: event.entries }
          plans.set(event.turn, item)
          items.push(item)
        }
        break
      }
      case 'approval': {
        flush()
        const item = {
          kind: 'approval', key: 'ap' + event.seq, approvalId: event.approvalId,
          title: event.title, options: event.options ?? [], state: event.status === 'pending' ? 'pending' : 'decided',
          auto: event.auto === true, optionId: event.optionId ?? null, toolCallId: event.toolCallId ?? null,
          rawInput: event.rawInput ?? null, turn: event.turn,
        }
        approvals.set(event.approvalId, item)
        items.push(item)
        break
      }
      case 'approval_decided': {
        const item = approvals.get(event.approvalId)
        if (item !== undefined) {
          item.state = event.outcome === 'selected' ? 'decided' : 'cancelled'
          item.optionId = event.optionId ?? null
        }
        break
      }
      case 'turn_end':
        flush()
        items.push({ kind: 'turn_end', key: 'te' + event.seq, stopReason: event.stopReason, turn: event.turn })
        break
      case 'error':
        flush()
        items.push({ kind: 'error', key: 'er' + event.seq, message: event.message })
        break
      case 'system': {
        const prev = items[items.length - 1]
        if (prev !== undefined && prev.kind === 'system') {
          prev.texts.push(event.text)
          prev.text = prev.texts.join(' · ')
        } else {
          items.push({ kind: 'system', key: 'sy' + event.seq, text: event.text, texts: [event.text] })
        }
        break
      }
      case 'status':
        if (event.status === 'exited' || event.status === 'error') {
          items.push({ kind: 'system', key: 'st' + event.seq, text: event.status + (event.detail ? ': ' + event.detail : '') })
        }
        break
      case 'git':
        items.push({ kind: 'git', key: 'g' + event.seq, action: event.action, ok: event.ok, detail: event.detail })
        break
      case 'handoff':
        flush()
        items.push({ kind: 'handoff', key: 'ho' + event.seq, from: event.from, to: event.to, note: event.note })
        break
      default:
        break
    }
  }
  flush()
  return items
}

/**
 * Split a unified diff into per-file sections.
 * @param {string} patch
 * @returns {{path: string, lines: {kind: string, text: string}[]}[]}
 */
export function splitPatch(patch) {
  const files = []
  let current = null
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) {
      const match = line.match(/ b\/(.+)$/)
      current = { path: match !== null ? match[1] : line.slice(11), lines: [] }
      files.push(current)
      current.lines.push({ kind: 'meta', text: line })
    } else if (current !== null) {
      let kind = 'ctx'
      if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('index ') || line.startsWith('new file') || line.startsWith('deleted file') || line.startsWith('similarity') || line.startsWith('rename ') || line.startsWith('old mode') || line.startsWith('new mode')) kind = 'meta'
      else if (line.startsWith('@@')) kind = 'hunk'
      else if (line.startsWith('+')) kind = 'add'
      else if (line.startsWith('-')) kind = 'del'
      current.lines.push({ kind, text: line })
    }
  }
  return files
}
