import { initSync, Workspace, PositionEncoding } from '@astral-sh/ruff-wasm-web'

// Parse the learner's text only. The Python runtime is entirely separate.
async function start() {
  const raw = atob(__RUFF_GZIP__)
  const binary = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) binary[i] = raw.charCodeAt(i)
  // Blob.stream() can issue a blocked blob:null request in file-based WebKit workers.
  const stream = new Response(binary).body.pipeThrough(new DecompressionStream('gzip'))
  const bytes = await new Response(stream).arrayBuffer()
  initSync({module: bytes})
  return new Workspace({
    'target-version': 'py312',
    lint: {
      // Deliberately exclude formatting, unused imports, and unfinished locals.
      select: [
        'F404', 'F406', 'F407', 'F50', 'F52', 'F601', 'F602', 'F621', 'F622',
        'F631', 'F632', 'F633', 'F634', 'F701', 'F702', 'F704', 'F706', 'F707',
        'F821', 'F822', 'F823', 'F901'
      ]
    }
  }, PositionEncoding.Utf16)
}

const warnings = new Set(['F601', 'F602', 'F631', 'F632', 'F634'])
let workspace
self.onmessage = async ({data: {id, source}}) => {
  try {
    workspace ??= start()
    const result = (await workspace).check(source)
    const problems = result.map(({code, message, start_location: startPos, end_location: endPos}) => ({
      code: code || 'invalid-syntax', message, severity: warnings.has(code) ? 'warning' : 'error',
      line: startPos.row, column: startPos.column, endLine: endPos.row, endColumn: endPos.column
    }))
    self.postMessage({id, problems})
  } catch {
    // Signal a failed check separately from an empty list of findings.
    self.postMessage({id, failed: true})
  }
}
