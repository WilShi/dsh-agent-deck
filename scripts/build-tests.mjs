/** Bundle the JSX client tests to plain ESM for node --test. */
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
await mkdir(join(root, 'tests/.tmp'), { recursive: true })
await build({
  entryPoints: [join(root, 'tests/client/render.test.jsx')],
  bundle: true, format: 'esm', platform: 'node', target: 'node22',
  jsx: 'automatic', jsxImportSource: 'react',
  external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime', '@deepseek-ai/dsh-client-store', 'node:*'],
  alias: { '@deepseek-ai/dsh-client-ui-primitives': join(root, 'tests/client/primitives-stub.jsx') },
  outfile: join(root, 'tests/.tmp/render.test.mjs'),
  sourcemap: false, logLevel: 'warning',
})
console.log('client tests bundled')
