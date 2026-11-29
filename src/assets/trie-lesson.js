// Shared drawing helpers for the Tries chapter. Each lesson keeps its own
// trace; this file only lays out and draws tries, pointers and letter cells
// with createSvgScene's path/text/circle helpers. Colors are theme palette
// keys so the dark theme can remap the SVG attributes.
(() => {
  'use strict';

  const INK = '#272727';
  const MUTED = '#555';
  const FAINT = '#999';
  const LINK = '#333';
  const PAPER = '#fffdf8';
  const FOCUS = '#e9e5d9';
  const DASH = '#777';

  function childrenOf(keys, prefix) {
    return keys.filter(key => key.length === prefix.length + 1 && key.startsWith(prefix)).sort();
  }

  // Positions every prefix of the final trie, so nodes never move while the
  // trie grows. Leaves are spread evenly; a parent sits over its children.
  function layout(allKeys, { left, right, top, gap }) {
    const keys = [...new Set(['', ...allKeys])];
    const leaves = keys.filter(key => childrenOf(keys, key).length === 0);
    const step = (right - left) / Math.max(leaves.length, 1);
    const positions = {};
    let leafIndex = 0;
    const place = prefix => {
      const kids = childrenOf(keys, prefix);
      kids.forEach(place);
      const x = kids.length
        ? (positions[kids[0]].x + positions[kids.at(-1)].x) / 2
        : left + step * (leafIndex++ + 0.5);
      positions[prefix] = { x, y: top + prefix.length * gap };
    };
    place('');
    return positions;
  }

  // Every prefix of every word, for building the final layout.
  function prefixes(words) {
    const keys = new Set(['']);
    for (const word of words) for (let i = 1; i <= word.length; i += 1) keys.add(word.slice(0, i));
    return [...keys];
  }

  function box(x, y, w, h) {
    return `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
  }

  function pill(x, y, w, h) {
    const r = 4;
    return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
  }

  // nodes: { prefix: anything truthy-or-false for "terminal" }.
  // options.current: prefix of the highlighted node; options.marks: Set of
  // prefixes with a dashed focus box; options.edge: prefix whose incoming
  // edge is emphasised; options.miss: prefix of a missing child (dashed stub);
  // options.faded: Set of prefixes drawn muted (pruned / off the path);
  // options.note(prefix) -> short text drawn under the node.
  function drawTrie(draw, positions, nodes, options = {}) {
    const { path, text, circle } = draw;
    const R = options.radius || 18;
    const fontSize = options.fontSize || 16;
    const current = options.current;
    const marks = options.marks || new Set();
    const path_ = options.path || new Set();
    const faded = options.faded || new Set();
    for (const prefix of Object.keys(nodes)) {
      if (!prefix) continue;
      const parent = positions[prefix.slice(0, -1)];
      const child = positions[prefix];
      const dx = child.x - parent.x;
      const dy = child.y - parent.y;
      const length = Math.hypot(dx, dy) || 1;
      const ux = dx / length;
      const uy = dy / length;
      const strong = options.edge === prefix || path_.has(prefix);
      path(`edge-${prefix}`, {
        d: `M${parent.x + ux * R} ${parent.y + uy * R} L${child.x - ux * (R + 3)} ${child.y - uy * (R + 3)}`,
        stroke: faded.has(prefix) ? FAINT : LINK,
        'stroke-width': strong ? 2.6 : 1.3,
        fill: 'none',
        'marker-end': 'url(#trie-link)'
      });
    }
    if (options.miss != null) {
      const parent = positions[options.miss.slice(0, -1)];
      const target = positions[options.miss] || { x: parent.x + 34, y: parent.y + (options.gap || 60) };
      const ex = parent.x + (target.x - parent.x) * 0.55;
      const ey = parent.y + (target.y - parent.y) * 0.55;
      path('miss', { d: `M${parent.x} ${parent.y + R} L${ex} ${ey}`, stroke: FAINT, 'stroke-width': 1.2, 'stroke-dasharray': '4 4', fill: 'none' });
      text('miss-label', { x: ex + 6, y: ey + 14, 'font-size': 12, class: 'mono', fill: MUTED }, `'${options.miss.at(-1)}' ✗`);
    }
    for (const [prefix, terminal] of Object.entries(nodes)) {
      const { x, y } = positions[prefix];
      const isCurrent = prefix === current;
      const muted = faded.has(prefix);
      circle(`node-${prefix}`, {
        cx: x, cy: y, r: R,
        fill: isCurrent ? FOCUS : PAPER,
        stroke: muted ? FAINT : INK,
        'stroke-width': isCurrent ? 2.2 : 1.3
      });
      if (terminal) circle(`ring-${prefix}`, { cx: x, cy: y, r: R - 4, fill: 'none', stroke: muted ? FAINT : INK, 'stroke-width': 1 });
      text(`char-${prefix}`, { x, y: y + fontSize * 0.36, 'text-anchor': 'middle', 'font-size': fontSize, fill: muted ? FAINT : INK }, prefix ? prefix.at(-1) : '');
      const note = options.note ? options.note(prefix, terminal) : '';
      if (note) {
        // Leaves label underneath; inner nodes label to the side so the text
        // never collides with the child drawn directly below.
        const hasChild = Object.keys(positions).some(key => key.length === prefix.length + 1 && key.startsWith(prefix));
        const side = options.noteSide ? options.noteSide(prefix) : hasChild ? (x <= positions[''].x ? 'right' : 'left') : 'below';
        const attrs = side === 'right'
          ? { x: x + R + 5, y: y + 4, 'text-anchor': 'start' }
          : side === 'left'
            ? { x: x - R - 5, y: y + 4, 'text-anchor': 'end' }
            : { x, y: y + R + 18, 'text-anchor': 'middle' };
        text(`note-${prefix}`, { ...attrs, 'font-size': 11, class: 'mono', fill: muted ? FAINT : MUTED }, note);
      }
      if (marks.has(prefix)) {
        path(`focus-${prefix}`, { d: box(x - R - 5, y - R - 5, 2 * R + 10, 2 * R + 10), fill: 'none', stroke: DASH, 'stroke-dasharray': '4 4' });
      }
    }
  }

  // A named variable label (e.g. "node") with a reference arrow to a point.
  function drawPointer(draw, id, name, labelAt, target, R = 18) {
    const { path, text } = draw;
    const w = Math.max(40, name.length * 8 + 16);
    const side = labelAt.side || (labelAt.x < target.x ? -1 : 1);
    path(`${id}-label`, { d: pill(labelAt.x - w / 2, labelAt.y - 11, w, 22), fill: PAPER, stroke: MUTED, 'stroke-width': 1 });
    text(`${id}-label-text`, { x: labelAt.x, y: labelAt.y + 4, 'text-anchor': 'middle', 'font-size': 12, class: 'mono', fill: INK }, name);
    const fromX = labelAt.x - side * w / 2;
    const dx = target.x - fromX;
    const dy = target.y - labelAt.y;
    const length = Math.hypot(dx, dy) || 1;
    path(`${id}-ref`, { d: `M${fromX} ${labelAt.y} L${target.x - dx / length * (R + 4)} ${target.y - dy / length * (R + 4)}`, stroke: MUTED, 'stroke-width': 1, fill: 'none', 'marker-end': 'url(#trie-ref)' });
  }

  // A string drawn as indexed cells. index is the active cell; marker is the
  // text drawn above it (e.g. "c ↓"); states[i] may be 'done' | 'skip'.
  function drawCells(draw, id, { label, chars, center, top, cell = 34, index = -1, marker, states = [], fontSize = 16, showIndex = true }) {
    const { path, text } = draw;
    const left = center - (chars.length * cell) / 2;
    if (label) text(`${id}-name`, { x: left - 10, y: top + cell / 2 + 5, 'text-anchor': 'end', 'font-size': 12, class: 'mono', fill: MUTED }, label);
    [...chars].forEach((char, i) => {
      const x = left + i * cell;
      const active = i === index;
      const status = states[i];
      path(`${id}-cell-${i}`, { d: box(x, top, cell, cell), fill: active ? FOCUS : PAPER, stroke: active ? INK : FAINT, 'stroke-width': active ? 2 : 1 });
      text(`${id}-char-${i}`, { x: x + cell / 2, y: top + cell / 2 + fontSize * 0.36, 'text-anchor': 'middle', 'font-size': fontSize, fill: status === 'skip' ? FAINT : active || status === 'done' || i < index ? INK : MUTED }, char);
      if (showIndex) text(`${id}-index-${i}`, { x: x + cell / 2, y: top + cell + 13, 'text-anchor': 'middle', 'font-size': 10, class: 'mono', fill: MUTED }, String(i));
    });
    if (marker && index >= 0 && index < chars.length) {
      text(`${id}-marker`, { x: left + index * cell + cell / 2, y: top - 7, 'text-anchor': 'middle', 'font-size': 12, class: 'mono', fill: INK }, marker);
    }
    return { left, cell };
  }

  function defineMarkers(scene) {
    scene.defineMarker('trie-link', { fill: LINK, markerWidth: 7, markerHeight: 7 });
    scene.defineMarker('trie-ref', { fill: MUTED, markerWidth: 6, markerHeight: 6 });
  }

  // Wire a <select data-case> to ?case= and rebuild frames on change.
  function bindCases(select, cases, onChange) {
    const saved = new URLSearchParams(location.search).get('case');
    if (saved && saved in cases) select.value = saved;
    select.addEventListener('change', () => {
      const url = new URL(location.href);
      url.searchParams.set('case', select.value);
      history.replaceState(history.state, '', url);
      onChange(select.value);
    });
    return select.value;
  }

  // Animate a pointer label between two positions, or fade it in when the
  // jump is long (for example back to the root).
  function movePointer({ motion, svg, id, from, to, redraw, done }) {
    if (motion.reduced || (from.x === to.x && from.y === to.y)) return false;
    if (Math.hypot(to.x - from.x, to.y - from.y) > 170 || from.side !== to.side) {
      svg.querySelectorAll(`[data-visual-element^="${id}-"]`).forEach(element => {
        element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      });
      return false;
    }
    redraw(from);
    motion.tween({
      duration: 280,
      update: t => redraw({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, side: to.side }),
      complete: done
    });
    return true;
  }

  window.TrieLesson = { layout, prefixes, childrenOf, drawTrie, drawPointer, drawCells, defineMarkers, bindCases, movePointer, box, pill, colors: { INK, MUTED, FAINT, LINK, PAPER, FOCUS, DASH } };
})();
