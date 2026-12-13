import {diagnosticCount, setDiagnostics, setDiagnosticsEffect} from '@codemirror/lint'
import {EditorState} from '@codemirror/state'

// The draft and sample editors can share the same read-only analyzer.
let nextID = 1
let worker, workerURL
function revokeWorkerURL() {
  if (workerURL) URL.revokeObjectURL(workerURL)
  workerURL = undefined
}
const pending = new Map()
function stopWorker() {
  worker?.terminate()
  revokeWorkerURL()
  worker = undefined
  for (const finish of pending.values()) finish(null)
  pending.clear()
}
function analyze(source) {
  if (!worker) {
    workerURL = URL.createObjectURL(new Blob([__RUFF_WORKER__], {type:'text/javascript'}))
    worker = new Worker(workerURL, {name: 'Ruff'})
    worker.onerror = worker.onmessageerror = stopWorker
    worker.onmessage = ({data: {id, problems, failed}}) => {
      revokeWorkerURL()
      if (failed) return stopWorker()
      pending.get(id)?.(problems)
      pending.delete(id)
    }
  }
  return new Promise(resolve => {
    const id = nextID++
    const timeout = setTimeout(stopWorker, 10000)
    pending.set(id, result => { clearTimeout(timeout); resolve(result) })
    worker.postMessage({id, source})
  })
}

export const clearOnEdit = EditorState.transactionExtender.of(tr =>
  tr.docChanged && diagnosticCount(tr.startState) ? {effects: setDiagnosticsEffect.of([])} : null)

export function codeOffset(doc, line, column) {
  const row = doc.line(Math.max(1, Math.min(doc.lines, Math.trunc(line) || 1)))
  return Math.min(row.to, row.from + Math.max(0, (Math.trunc(column) || 1) - 1))
}

function decoration(doc, issue) {
  let from = codeOffset(doc, issue.line, issue.column)
  let to = codeOffset(doc, issue.endLine, issue.endColumn)
  const line = doc.lineAt(from)
  // Missing punctuation often points at a newline or EOF. Underline the
  // preceding token's last character but preserve Ruff's actual caret offset.
  if (from === line.to && line.length) {
    to = from
    from = line.from + Math.max(0, line.text.trimEnd().length - 1)
    if (from > line.from && /[\uDC00-\uDFFF]/.test(line.text[from - line.from])) from--
  } else if (to <= from && from < line.to) {
    to = from + 1
  }
  return {
    from, to, message: issue.message,
    severity: issue.severity, source: 'Ruff ' + issue.code
  }
}

export function createDiagnostics(onDiagnostics) {
  let revision = 0, timer, issues = []
  const list = () => issues.map(issue => ({...issue}))
  function schedule(view, delay = 280) {
    const version = ++revision
    clearTimeout(timer)
    if (issues.length) {
      issues = []
      queueMicrotask(() => { if (revision === version) onDiagnostics([]) })
    }
    timer = setTimeout(async () => {
      const doc = view.state.doc
      let result
      try {
        result = await analyze(doc.toString())
      } catch {
        stopWorker()
      }
      if (version !== revision || view.state.doc !== doc) return
      const marks = result ? result.map(issue => decoration(doc, issue)) : []
      issues = result ? result.map(({line, column, code, message, severity}) =>
        ({line, column, code, message, severity})) : [{
        line: 1, column: 1, code: 'Ruff', severity: 'warning',
        message: 'Ruff is unavailable. You can still edit and run your code.'
      }]
      if (marks.length || diagnosticCount(view.state)) view.dispatch(setDiagnostics(view.state, marks))
      onDiagnostics(list())
    }, delay)
  }
  return {schedule, list}
}
