#!/usr/bin/env node
/** Layout regression guards: fail if critical responsive rules disappear. */
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../src/client/styles.js', import.meta.url), 'utf8')
const checks = [
  ['empty agents wrap', /.adeck-empty-agents \{[^}]*flex-wrap: wrap/],
  ['empty scroll', /.adeck-empty \{[^}]*overflow-y: auto/],
  ['status pill nowrap', /.adeck-status-pill \{[^}]*white-space: nowrap/],
  ['install list height', /.adeck-install-list \{[^}]*max-height: 46vh/],
  ['install card wrap', /.adeck-install-card \{[^}]*flex-wrap: wrap/],
  ['git row wrap', /.adeck-git-row \{[^}]*flex-wrap: wrap/],
  ['ws row side wrap', /.adeck-ws-row-side \{[^}]*flex-wrap: wrap/],
  ['select pop max', /.adeck-select-pop \{[^}]*max-width: min\(360px, 80vw\)/],
  ['term row wrap', /.adeck-term-row \{[^}]*flex-wrap: wrap/],
  ['select pop opaque', /.adeck-select-pop \{[^}]*z-index: 1000/],
  ['select pop fallback bg', /.adeck-select-pop \{[^}]*var\(--dsw-alias-bg-layer-3, #2a2b30\)/],
]
let bad = 0
for (const [name, re] of checks) {
  if (!re.test(css)) { console.error('FAIL', name); bad++ }
}
if (bad > 0) { console.error(bad + ' layout guards failed'); process.exit(1) }
console.log('LAYOUT GUARDS OK (' + checks.length + ')')
