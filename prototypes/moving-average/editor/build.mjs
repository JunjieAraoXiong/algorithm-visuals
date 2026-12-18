import {build} from 'esbuild'
import {readFileSync, writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'

const common = {
  bundle: true, format: 'iife', target: 'es2020', minify: true,
  legalComments: 'inline', metafile: true, write: false
}
const wasm = readFileSync('node_modules/@astral-sh/ruff-wasm-web/ruff_wasm_bg.wasm')
const worker = await build({
  ...common, entryPoints: ['checker.worker.js'],
  define: { __RUFF_GZIP__: JSON.stringify(gzipSync(wasm, {level: 9}).toString('base64')) }
})
const editor = await build({
  ...common, entryPoints: ['editor.source.js'],
  define: { __RUFF_WORKER__: JSON.stringify(worker.outputFiles[0].text) },
  banner: {js:'/*! Bundled dependencies and license notices in licenses.txt */'}
})
const packages = new Set()
for (const {metafile} of [worker, editor]) {
  for (const output of Object.values(metafile.outputs)) {
    for (const input of Object.keys(output.inputs)) {
      const pkg = input.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)\//)?.[1]
      if (pkg) packages.add(pkg)
    }
  }
}
const notices = [...packages].sort().map(name => {
  const folder = 'node_modules/' + name
  const {version} = JSON.parse(readFileSync(folder + '/package.json','utf8'))
  return name + ' ' + version + '\n\n' + readFileSync(folder + '/LICENSE', 'utf8').trim() + '\n'
})
writeFileSync('licenses.txt', notices.join('\n--------------------------------\n\n'))
writeFileSync('editor.js', editor.outputFiles[0].contents)
