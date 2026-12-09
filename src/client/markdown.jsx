/**
 * Compact streaming-safe markdown renderer for agent output: headings, lists,
 * quotes, tables, fences as highlighted code cards with copy, callouts, task
 * checkboxes, inline code/bold/italic/links and clickable file paths.
 * Pure function of text; no external dependency.
 * @module
 */
import { createElement as h, Fragment, useState } from 'react'

const FENCE = "```"
const INLINE_RE = new RegExp("(!\\[[^\\]]*\\]\\([^)\\s]+\\))|(\\x60[^\\x60]+\\x60)|(\\*\\*[^*]+\\*\\*)|(\\*[^*]+\\*)|(\\[[^\\]]+\\]\\([^)\\s]+\\))", "g")
const KEYWORDS = /\b(const|let|var|function|return|if|else|for|while|import|from|export|default|class|extends|new|await|async|try|catch|finally|throw|switch|case|break|continue|typeof|instanceof|of|in|def|elif|lambda|pass|with|as|yield|raise|except|fn|mut|pub|use|mod|match|impl|struct|enum|package|func|defer|go|chan|select|interface|type|map|range|nil|true|false|null|undefined|None|True|False|echo|then|fi|do|done|esac)\b/
const TOKEN_RE = new RegExp("(\\/\\/[^\\n]*|#[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|(\"(?:[^\"\\\\\\n]|\\\\.)*\"|\\x27(?:[^\\x27\\\\\\n]|\\\\.)*\\x27|\\x60(?:[^\\x60\\\\]|\\\\.)*\\x60)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_$][\\w$]*(?=\\s*\\())|([A-Za-z_$][\\w$]*)", "g")

/** Line-oriented tokenizer producing styled spans; safe for streaming text. */
export function highlight(code, lang) {
  const tokens = []
  const lines = String(code ?? '').split('\n')
  lines.forEach((line, li) => {
    if (li > 0) tokens.push({ t: 'plain', text: '\n' })
    const re = new RegExp(TOKEN_RE.source, "g")
    let last = 0
    let m
    while ((m = re.exec(line)) !== null) {
      if (m.index > last) tokens.push({ t: 'plain', text: line.slice(last, m.index) })
      if (m[1] !== undefined) tokens.push({ t: 'com', text: m[1] })
      else if (m[2] !== undefined) tokens.push({ t: 'str', text: m[2] })
      else if (m[3] !== undefined) tokens.push({ t: 'num', text: m[3] })
      else if (m[4] !== undefined) tokens.push({ t: KEYWORDS.test(m[4]) ? 'kw' : 'fn', text: m[4] })
      else if (m[5] !== undefined) tokens.push({ t: KEYWORDS.test(m[5]) ? 'kw' : 'plain', text: m[5] })
      last = m.index + m[0].length
    }
    if (last < line.length) tokens.push({ t: 'plain', text: line.slice(last) })
  })
  return tokens
}

const PATH_RE = /^[\w.@/-]+\.(js|jsx|ts|tsx|mjs|cjs|py|json|md|txt|sh|bash|css|html|go|rs|toml|yml|yaml|sql)$/

/** Inline spans: code (clickable when a file path), bold, italic, links. */
function inline(text, keyBase, onPathClick, resolveImage) {
  const out = []
  const re = new RegExp(INLINE_RE.source, "g")
  let last = 0
  let match
  let i = 0
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index))
    const token = match[0]
    const key = keyBase + '-' + i++
    if (token.startsWith('![')) {
      const m = token.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/)
      const src = resolveImage !== undefined ? resolveImage(m[2]) : m[2]
      if (src !== null && src !== undefined) out.push(h('img', { key, className: 'adeck-md-img', src, alt: m[1], loading: 'lazy' }))
      else out.push(h('a', { key, href: m[2], target: '_blank', rel: 'noreferrer' }, m[1] || m[2]))
    }
    else if (token.startsWith(FENCE[0])) {
      const body = token.slice(1, -1)
      if (onPathClick !== undefined && PATH_RE.test(body)) {
        out.push(h('button', { key, className: 'adeck-inline adeck-inline-link', title: body, onClick: () => onPathClick(body) }, body))
      } else out.push(h('code', { key, className: 'adeck-inline' }, body))
    }
    else if (token.startsWith('**')) out.push(h('strong', { key }, token.slice(2, -2)))
    else if (token.startsWith('*')) out.push(h('em', { key }, token.slice(1, -1)))
    else {
      const m = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
      out.push(h('a', { key, href: m[2], target: '_blank', rel: 'noreferrer' }, m[1]))
    }
    last = match.index + token.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false)
  return h('button', {
    className: 'adeck-copy', title: label, 'aria-label': label,
    onClick: () => {
      if (typeof navigator !== 'undefined' && navigator.clipboard !== undefined) {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        })
      }
    },
  }, copied ? '\u2713' : h('svg', { width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, 'aria-hidden': true },
    h('rect', { x: 5, y: 5, width: 8, height: 8, rx: 1.5 }),
    h('path', { d: 'M11 5 V3.5 A1.5 1.5 0 0 0 9.5 2 H3.5 A1.5 1.5 0 0 0 2 3.5 v6 A1.5 1.5 0 0 0 3.5 11 H5' })))
}

function CodeCard({ lang, code, copyLabel }) {
  return h('div', { className: 'adeck-codecard' },
    h('div', { className: 'adeck-codecard-head' },
      h('span', null, lang || 'code'),
      h(CopyButton, { text: code, label: copyLabel })),
    h('pre', null, highlight(code, lang).map((tok, i) => h('span', { key: i, className: 'adeck-tok-' + tok.t }, tok.text))))
}

const CALLOUTS = [
  { re: /^\*\*(Warning|Caution|\u8b66\u544a|\u6ce8\u610f)[:：]?\*\*[:：]?\s*/, tone: 'warn', label: 'Warning' },
  { re: /^\*\*(Important|\u91cd\u8981)[:：]?\*\*[:：]?\s*/, tone: 'warn', label: 'Important' },
  { re: /^\*\*(Tip|\u63d0\u793a|\u5efa\u8bae)[:：]?\*\*[:：]?\s*/, tone: 'tip', label: 'Tip' },
  { re: /^\*\*(Note|\u8bf4\u660e|\u6ce8)[:：]?\*\*[:：]?\s*/, tone: 'info', label: 'Note' },
]

/** Block parse into React nodes. */
export function Markdown({ text, onPathClick, copyLabel, resolveImage }) {
  const lines = String(text ?? '').split('\n')
  const nodes = []
  let i = 0
  let key = 0
  const il = (t, kb) => inline(t, kb, onPathClick, resolveImage)
  while (i < lines.length) {
    const line = lines[i]
    if (line.trim() === '') { i++; continue }
    if (line.startsWith(FENCE)) {
      const lang = line.slice(3).trim()
      const buf = []
      i++
      while (i < lines.length && !lines[i].startsWith(FENCE)) { buf.push(lines[i]); i++ }
      i++
      nodes.push(h(CodeCard, { key: key++, lang, code: buf.join('\n'), copyLabel }))
      continue
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/)
    if (heading !== null) {
      nodes.push(h('h' + heading[1].length, { key: key++ }, il(heading[2], 'h' + key)))
      i++
      continue
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { nodes.push(h('hr', { key: key++ })); i++; continue }
    if (line.startsWith('> ')) {
      const buf = []
      while (i < lines.length && lines[i].startsWith('> ')) { buf.push(lines[i].slice(2)); i++ }
      const joined = buf.join(' ')
      const callout = CALLOUTS.find(c => c.re.test(joined))
      if (callout !== undefined) {
        nodes.push(h('div', { key: key++, className: 'adeck-callout', 'data-tone': callout.tone },
          h('span', { className: 'adeck-callout-label' }, callout.label),
          h('span', null, il(joined.replace(callout.re, ''), 'co' + key))))
      } else {
        nodes.push(h('blockquote', { key: key++ }, il(joined, 'q' + key)))
      }
      continue
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line)
      const items = []
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        const body = lines[i].replace(/^\s*([-*]|\d+\.)\s+/, '')
        const task = body.match(/^\[( |x|X)\]\s+(.*)$/)
        if (task !== null) {
          items.push(h('li', { key: items.length, className: 'adeck-task-item' },
            h('span', { className: 'adeck-task', 'data-done': task[1] !== ' ', role: 'img', 'aria-label': task[1] !== ' ' ? 'done' : 'todo' }, task[1] !== ' ' ? '\u2713' : ''),
            il(task[2], 'li' + key + '-' + items.length)))
        } else {
          items.push(h('li', { key: items.length }, il(body, 'li' + key + '-' + items.length)))
        }
        i++
      }
      nodes.push(h(ordered ? 'ol' : 'ul', { key: key++ }, items))
      continue
    }
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
      const rows = []
      const head = line.split('|').map(c => c.trim()).filter(c => c !== '')
      i += 2
      while (i < lines.length && lines[i].includes('|')) {
        rows.push(lines[i].split('|').map(c => c.trim()).filter(c => c !== ''))
        i++
      }
      nodes.push(h('table', { key: key++ },
        h('thead', null, h('tr', null, head.map((c, ci) => h('th', { key: ci }, il(c, 'th' + ci))))),
        h('tbody', null, rows.map((r, ri) => h('tr', { key: ri }, r.map((c, ci) => h('td', { key: ci }, il(c, 'td' + ri + '-' + ci))))))))
      continue
    }
    const buf = [line]
    i++
    while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,4}\s|\x60\x60\x60|>\s|\s*([-*]|\d+\.)\s)/.test(lines[i]) && !lines[i].includes('|')) { buf.push(lines[i]); i++ }
    nodes.push(h('p', { key: key++ }, il(buf.join(' '), 'p' + key)))
  }
  return h('div', { className: 'adeck-md adeck-msg adeck-msg-agent' }, nodes)
}
