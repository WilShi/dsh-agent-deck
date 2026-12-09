
const fs = require('fs')
const css = fs.readFileSync('/Users/wilson/Documents/Code/dsh-agent-deck/src/client/styles.js', 'utf8')
const lum = hex => {
  const n = hex.replace('#', '')
  const v = n.length === 3 ? n.split('').map(c => c + c).join('') : n
  const [r, g, b] = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }
const lightBg = '#f7f7f8', darkBg = '#1e1f22'
const hues = { kwLight: '#a626a4', strLight: '#2e7d32', numLight: '#986801', fnLight: '#4078f2', kwDark: '#c678dd', strDark: '#98c379', numDark: '#d19a66', fnDark: '#61afef', okLight: '#2e7d32', okDark: '#98c379', warn: '#e5534b', claude: '#c2552f' }
const rows = []
for (const [name, hex] of Object.entries(hues)) {
  const bg = name.endsWith('Dark') ? darkBg : lightBg
  rows.push(name + ' ' + hex + ' on ' + bg + ' = ' + ratio(hex, bg).toFixed(2))
}
console.log(rows.join('\n'))
const varUses = (css.match(/var\(--dsw/g) ?? []).length
const hardSurfaces = (css.match(/background:\s*#[0-9a-f]{3,6}/gi) ?? []).length
console.log('token var() uses:', varUses, '| hardcoded background surfaces:', hardSurfaces)
