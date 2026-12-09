/** Node-test stub of shell-provided primitives (visuals verified in GUI). */
import { createElement as h } from 'react'
export function Button({ children, variant, size, icon, ...rest }) {
  return h('button', { ...rest, 'data-variant': variant, 'data-size': size }, icon, children)
}
export function Modal({ open, onClose, title, closeLabel, footer, children, description }) {
  if (!open) return null
  return h('div', { className: 'adeck-modal-stub', role: 'dialog', 'aria-label': title },
    h('h2', null, title), description ? h('p', null, description) : null, children, footer)
}
export function DisclosureRow({ icon, title, open, expandable, onToggle, running, collapsedContent, headerAccessory, children }) {
  return h('div', { className: 'adeck-disclosure-stub' },
    h('button', { onClick: onToggle, 'data-running': running }, icon, title, headerAccessory),
    !open && collapsedContent, open ? children : null)
}
export function DiffBlock({ diffs }) {
  return h('div', { className: 'adeck-diffblock-stub' }, diffs.map((d, i) => h('pre', { key: i }, d.path + '\n-' + (d.oldText ?? '') + '\n+' + d.newText)))
}
export function FileTypeIcon({ path }) { return h('span', { className: 'adeck-fileicon-stub' }, path.split('.').pop()) }
export function relativeTime(at, now) {
  const diff = Math.max(0, now - at)
  if (diff < 60000) return { unit: 'now', n: 0 }
  if (diff < 3600000) return { unit: 'minutes', n: Math.floor(diff / 60000) }
  if (diff < 86400000) return { unit: 'hours', n: Math.floor(diff / 3600000) }
  return { unit: 'days', n: Math.floor(diff / 86400000) }
}
