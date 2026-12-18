import { EditorState, StateEffect, StateField, Prec, RangeSet, MapMode } from '@codemirror/state'
import { EditorView, ViewPlugin, Decoration, GutterMarker, keymap, lineNumbers, lineNumberMarkers, highlightActiveLineGutter, tooltips } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { bracketMatching, indentUnit, indentOnInput, syntaxTree, HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { pythonLanguage, localCompletionSource } from '@codemirror/lang-python'
import { autocompletion, acceptCompletion, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import {clearOnEdit, createDiagnostics, codeOffset} from './diagnostics.js'
import { tags } from '@lezer/highlight'

// Only suggest names present in this buffer. Class attributes are collected
// from assignment targets across methods, not from read sites or comments.
function names(context) {
  const { state, pos } = context
  const tree = syntaxTree(state)
  let enclosing = tree.topNode
  for (let n = tree.resolveInner(pos, -1); n; n = n.parent) {
    if (['String', 'FormatString', 'Comment'].includes(n.name)) return null
    if (n.name === 'ClassDefinition') { enclosing = n; break }
  }
  const member = context.matchBefore(/(?:^|[^.\p{ID_Continue}])self\.\p{ID_Continue}*$/u)
  if (!member) {
    if (context.matchBefore(/\.\p{ID_Continue}*$/u)) return null
    return localCompletionSource(context)
  }

  const fields = new Set()
  enclosing.cursor().iterate(ref => {
    if (ref.name === 'ClassDefinition' && ref.from !== enclosing.from) return false
    if (ref.name !== 'AssignStatement' && ref.name !== 'UpdateStatement') return
    for (let n = ref.node.firstChild; n; n = n.nextSibling) {
      if (n.name === 'AssignOp' || n.name === 'UpdateOp') break
      if (n.name !== 'MemberExpression') continue
      const field = n.getChild('PropertyName')
      if (field && state.sliceDoc(n.from, field.from).trim() === 'self.') {
        fields.add(state.sliceDoc(field.from, field.to))
      }
    }
    return false
  })
  return fields.size ? {
    from: member.from + member.text.indexOf('.') + 1,
    options: [...fields].map(label => ({ label, type: 'property', detail: 'self' })),
    validFor: /^\p{ID_Continue}*$/u
  } : null
}

const setTrace = StateEffect.define()
const trace = StateField.define({
  create: () => Decoration.none,
  update(old, tr) {
    for (const effect of tr.effects) {
      if (!effect.is(setTrace)) continue
      if (!effect.value) return Decoration.none
      const { from, error } = effect.value
      const mark = Decoration.line({
        class: error ? 'cm-traceLine cm-errorLine' : 'cm-traceLine',
        attributes: { 'aria-current': 'step' }
      })
      return Decoration.set([mark.range(from)])
    }
    return tr.docChanged ? Decoration.none : old
  },
  provide: f => EditorView.decorations.from(f)
})

const setStops = StateEffect.define()
const mark = new class extends GutterMarker { elementClass = 'cm-breakpoint' }()
const stops = StateField.define({
  create: () => [],
  update(old, tr) {
    for (const effect of tr.effects) if (effect.is(setStops)) return effect.value
    if (!tr.docChanged || old.length === 0) return old
    const lines = new Set()
    for (const number of old) {
      const start = tr.startState.doc.line(number).from
      const pos = tr.changes.mapPos(start, 1, MapMode.TrackAfter)
      if (pos !== null) lines.add(tr.newDoc.lineAt(pos).number)
    }
    const result = [...lines]
    return result.join() === old.join() ? old : result
  },
  provide: f => lineNumberMarkers.compute([f, 'doc'], s =>
    RangeSet.of(s.field(f).map(n => mark.range(s.doc.line(n).from))))
})

function toggleStop(view, from) {
  const number = view.state.doc.lineAt(from).number
  const previous = view.state.field(stops)
  const adding = !previous.includes(number)
  const next = adding ? [...previous, number].sort((a,b) => a - b) : previous.filter(n => n !== number)
  view.dispatch({ effects: [
    setStops.of(next),
    EditorView.announce.of('Breakpoint ' + (adding ? 'added on' : 'removed from') + ' line ' + number)
  ] })
  return true
}

const syntax = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--cm-key)', fontWeight: '600' },
  { tag: tags.comment, color: 'var(--muted)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--cm-num)' },
  { tag: [tags.string, tags.escape], color: 'var(--cm-string)' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.className], color: 'var(--cm-name)' }
])

// Python parses self and type annotations as ordinary names. Use syntax nodes
// so strings, comments and unrelated variables keep their own highlighting.
const selfName = Decoration.mark({class: 'cm-pythonSelf'})
const typeName = Decoration.mark({class: 'cm-pythonType'})
function pythonNames(view) {
  const tree = syntaxTree(view.state)
  const marks = []
  for (const {from, to} of view.visibleRanges) {
    tree.iterate({from, to, enter(node) {
      if (node.name !== 'VariableName') return
      if (view.state.sliceDoc(node.from, node.to) === 'self') {
        marks.push(selfName.range(node.from, node.to))
      } else {
        for (let parent = node.node.parent; parent; parent = parent.parent) {
          if (parent.name === 'Body') break
          if (parent.name === 'TypeDef') {
            marks.push(typeName.range(node.from, node.to))
            break
          }
        }
      }
    }})
  }
  return Decoration.set(marks)
}
const nameColors = ViewPlugin.fromClass(class {
  constructor(view) { this.marks = pythonNames(view) }
  update(change) {
    if (change.viewportChanged || change.docChanged || syntaxTree(change.startState) !== syntaxTree(change.state)) {
      this.marks = pythonNames(change.view)
    }
  }
}, {decorations: plugin => plugin.marks})

const theme = EditorView.theme({
  '&': {
    width: '100%', height: '100%', minWidth: '0', minHeight: '0',
    color: 'var(--ink)', backgroundColor: 'var(--paper)', fontSize: 'var(--code-size,14px)'
  },
  '&.cm-focused': {outline: '2px solid var(--accent)', outlineOffset: '-2px'},
  '.cm-scroller': {fontFamily: 'var(--mono)', fontSize: 'inherit', lineHeight: '1.75', overflow: 'auto', overscrollBehavior: 'contain'},
  '.cm-content': {padding: 'var(--space-md) 0', caretColor: 'var(--ink)'},
  '.cm-line': {padding: '0 var(--space-sm)', minWidth: 0},
  '.cm-pythonSelf': {color: 'var(--cm-self)'},
  '.cm-pythonType': {color: 'var(--cm-type)'},
  '.cm-content ::selection, .cm-content::selection': {backgroundColor: 'var(--cm-select)', color: 'var(--ink)'},
  '.cm-gutters': {backgroundColor: 'var(--paper)', color: 'var(--muted)', borderRight: 'none'},
  '.cm-lineNumbers .cm-gutterElement': {
    position: 'relative', minWidth: '3.2em', cursor: 'pointer', padding: '0 .48em 0 1.2em',
    fontVariantNumeric: 'tabular-nums'
  },
  '.cm-lineNumbers .cm-gutterElement:hover, .cm-activeLineGutter': {backgroundColor: 'var(--paper)', color: 'var(--ink)'},
  '.cm-lineNumbers .cm-gutterElement:hover::before, .cm-lineNumbers .cm-breakpoint::before': {
    content: '""', position: 'absolute', left: '.3em', top: '.56em', borderRadius: '50%',
    boxSizing: 'border-box', width: '.63em', height: '.63em', border: '1px solid var(--error)'
  },
  '.cm-lineNumbers .cm-breakpoint::before': {backgroundColor: 'var(--error)'},
  '.cm-line.cm-traceLine': {
    backgroundColor: 'var(--tint)', boxShadow: 'inset 3px 0 0 var(--accent)'
  },
  '.cm-line.cm-errorLine': {
    backgroundColor: 'color-mix(in srgb, var(--error) 10%, var(--paper))',
    boxShadow: 'inset 3px 0 0 var(--error)'
  },
  '&.cm-focused .cm-matchingBracket': {backgroundColor: 'var(--cm-select)', outline: '1px solid var(--accent)'},
  '.cm-tooltip.cm-tooltip-lint': {
    backgroundColor: 'var(--soft)', color: 'var(--ink)', border: '1px solid var(--border)',
    maxWidth: 'min(300px, 85vw)', borderRadius: 'var(--radius-input)', overflowWrap: 'anywhere',
    font: '13px/1.5 var(--sans)'
  },
  '.cm-diagnostic-error': {borderLeft: '3px solid var(--error)'},
  '.cm-diagnostic-warning': {borderLeft: '3px solid var(--cm-num)'},
  '.cm-diagnosticSource': {fontFamily: 'var(--sans)', color: 'var(--muted)', opacity: '1', fontSize: '12px'},
  '.cm-lintRange-error, .cm-lintRange-warning': {
    backgroundImage: 'none', textDecoration: 'underline wavy var(--error) 1.4px', textUnderlineOffset: '3px'
  },
  '.cm-lintRange-warning': {textDecorationColor: 'var(--cm-num)'},
  '.cm-tooltip.cm-tooltip-autocomplete': {backgroundColor: 'var(--soft)', color: 'var(--ink)', border: '1px solid var(--border)', borderRadius: 'var(--radius-input)', overflow: 'hidden'},
  '.cm-tooltip-autocomplete > ul': {fontFamily: 'var(--mono)', fontSize: 'var(--code-size,14px)', maxWidth: '260px', maxHeight: '10em'},
  '.cm-tooltip-autocomplete > ul > li': {padding: 'var(--space-2xs) var(--space-xs)', lineHeight: '1.55', overflow: 'hidden', textOverflow: 'ellipsis'},
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': {backgroundColor: 'var(--tint)', color: 'var(--ink)', boxShadow: 'inset 3px 0 0 var(--accent)'},
  '.cm-completionDetail': {color: 'var(--muted)', fontStyle: 'normal', fontSize: '.9em'}
}, {dark: true})

// Scroll inside the editor only, even when this workbench is embedded.
function reveal(view, from) {
  view.requestMeasure({
    key: view,
    read(v) {
      if (from > v.state.doc.length) return 0
      const block = v.lineBlockAt(from)
      const viewport = v.scrollDOM
      const top = block.top + v.documentTop - viewport.getBoundingClientRect().top
      const bottom = top + block.height
      if (top < 0 || block.height >= viewport.clientHeight) return top - 12
      return bottom > viewport.clientHeight ? bottom - viewport.clientHeight + 12 : 0
    },
    write(delta, v) { if (delta) v.scrollDOM.scrollTop += delta }
  })
}

window.createPracticeEditor = function createPracticeEditor(element, {
  source = '', onChange = () => {}, onRun = () => {}, onBreakpoints = () => {}, onDiagnostics = () => {}
} = {}) {
  const diagnostics = createDiagnostics(onDiagnostics)
  const extensions = [
    clearOnEdit,
    tooltips({tooltipSpace(view) {
      const {left, right, top, bottom} = view.dom.getBoundingClientRect()
      return {
        left: Math.max(0, left + 3), right: Math.min(window.innerWidth, right - 3),
        top: Math.max(0, top + 3), bottom: Math.min(window.innerHeight, bottom - 3)
      }
    }}),
    pythonLanguage, syntaxHighlighting(syntax), nameColors, theme, EditorView.lineWrapping,
    EditorState.tabSize.of(4), indentUnit.of('    '), indentOnInput(),
    bracketMatching(), closeBrackets(), history(),
    lineNumbers({ domEventHandlers: {
      mousedown: (view, line, e) => e.button === 0 && toggleStop(view, line.from)
    }}),
    highlightActiveLineGutter(), stops, trace,
    EditorView.contentAttributes.of({
      'aria-label': 'Python code editor',
      'aria-description': 'Press F9 to toggle a breakpoint on this line. Press Control or Command and Enter to run. Press Escape, then Tab to leave the editor.',
      'aria-keyshortcuts': 'F9 Control+Enter Meta+Enter', spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off'
    }),
    autocompletion({
      override: [names], icons: false, filterStrict: true,
      interactionDelay: 0, activateOnTypingDelay: 70, maxRenderedOptions: 8
    }),
    Prec.highest(keymap.of([
      { key: 'Ctrl-Enter', run: () => { onRun(); return true } },
      { key: 'Meta-Enter', run: () => { onRun(); return true } },
      { key: 'F9', run: v => toggleStop(v, v.state.selection.main.head) },
      { key: 'Tab', run: acceptCompletion }
    ])),
    keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
    EditorView.updateListener.of(u => {
      if (u.startState.field(stops) !== u.state.field(stops)) onBreakpoints([...u.state.field(stops)])
      if (u.docChanged) {
        diagnostics.schedule(u.view)
        onChange(u.state.doc.toString())
      }
    })
  ]
  const view = new EditorView({ parent: element, doc: source, extensions })
  const describeGutter = () => {
    view.dom.querySelector('.cm-lineNumbers').title = 'Click a line number or press F9 to toggle a breakpoint'
  }
  describeGutter()
  diagnostics.schedule(view, 0)
  return {
    diagnostics: diagnostics.list,
    gotoLine(line, column = 1) {
      const anchor = codeOffset(view.state.doc, line, column)
      view.dispatch({selection: {anchor}})
      view.focus()
      reveal(view, anchor)
    },
    getValue: () => view.state.doc.toString(),
    setValue(code) {
      // Switching drafts must not make the other draft reachable via Undo.
      const previous = view.state
      const next = EditorState.create({ doc: code, extensions })
      view.setState(next)
      describeGutter()
      diagnostics.schedule(view, 0)
      if (previous.field(stops).length) onBreakpoints([])
      if (!previous.doc.eq(next.doc)) onChange(next.doc.toString())
      view.scrollDOM.scrollTop = 0
    },
    highlight(number, isError = false) {
      const { state } = view
      if (!Number.isInteger(number) || number < 1 || number > state.doc.lines) {
        if (state.field(trace).size) view.dispatch({ effects: setTrace.of(null) })
        return
      }
      const from = state.doc.line(number).from
      view.dispatch({ effects: setTrace.of({ from, error: isError }) })
      reveal(view, from)
    },
    focus: () => view.focus(),
    getBreakpoints: () => [...view.state.field(stops)]
  }
}
