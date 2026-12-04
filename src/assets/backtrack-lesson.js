// Shared drawing and trace wiring for the Backtracking chapter.
//
// A lesson page keeps its own Python source, simulation and wording. It runs
// the algorithm in JavaScript through a recorder: every call becomes a node of
// the recursion tree, and every executed line becomes one frame. This file
// lays the final tree out once (so nodes never move while the search grows),
// then draws the revealed part of the tree, the current call, and the page's
// state panels (path, res, used, sets, boards) for each frame.
//
// Colors are theme palette keys so the dark theme can remap SVG attributes.
(() => {
  'use strict';

  const INK = '#272727';
  const PAPER = '#fffdf8';
  const LINK = '#333';
  const MUTED = '#555';
  const DASH = '#777';
  const FAINT = '#999';
  const RULE = '#b7b7b1';
  const SOFT = '#f4f1e7';
  const SHADE = '#eeece2';
  const FOCUS = '#e9e5d9';
  const BAD = '#8a2f2f';
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  const clone = value => JSON.parse(JSON.stringify(value));
  const textWidth = (value, size) => [...String(value)].reduce((width, ch) => width + (ch.charCodeAt(0) > 255 ? size : size * 0.62), 0);

  function box(x, y, w, h, r = 3) {
    if (!r) return `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
    return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
  }

  /**
   * Records the recursion tree and the frames while the page's simulation
   * runs. Node status: 'open' (explored), 'answer' (recorded into res),
   * 'pruned' (rejected before or right after the call), 'skipped'
   * (duplicate branch never entered), 'dead' (explored, produced nothing).
   */
  function recorder() {
    const nodes = [];
    const byId = new Map();
    const status = {};
    const frames = [];
    let revealed = 0;

    function node(id, parent, { label = '', edge = '', caption = '' } = {}) {
      if (byId.has(id)) throw new Error(`Duplicate recursion node ${id}`);
      const entry = { id, parent, label: String(label), edge: String(edge), caption: String(caption), order: nodes.length };
      nodes.push(entry);
      byId.set(id, entry);
      revealed = nodes.length;
      status[id] = status[id] || 'open';
      return id;
    }

    function mark(id, value) {
      if (!byId.has(id)) throw new Error(`Unknown recursion node ${id}`);
      status[id] = value;
    }

    function pathTo(id) {
      const path = [];
      for (let current = id; current !== null && current !== undefined; current = byId.get(current)?.parent) path.unshift(current);
      return path;
    }

    // One frame per executed line or meaningful operation.
    function frame({ label, keys, line, text, cur = null, phase = '', panels = [], flash = null, board = null }) {
      frames.push({
        stepLabel: label,
        sourceKeys: keys,
        line,
        explanation: text,
        phase,
        state: {
          cur,
          revealed,
          path: cur === null ? [] : pathTo(cur),
          status: { ...status },
          panels: clone(panels),
          flash,
          board: board ? clone(board) : null
        }
      });
    }

    return { node, mark, frame, get nodes() { return nodes; }, get frames() { return frames; } };
  }

  // Leaves spread evenly; every parent sits over its children. Computed once
  // for the final tree, so the drawing only reveals nodes, never moves them.
  function layoutTree(nodes) {
    const children = new Map(nodes.map(node => [node.id, []]));
    const roots = [];
    for (const node of nodes) {
      if (node.parent === null || node.parent === undefined) roots.push(node);
      else children.get(node.parent).push(node);
    }
    const unit = {};
    let leaf = 0;
    let depth = 0;
    const place = (node, level) => {
      depth = Math.max(depth, level);
      const kids = children.get(node.id);
      kids.forEach(kid => place(kid, level + 1));
      const x = kids.length ? (unit[kids[0].id].x + unit[kids.at(-1).id].x) / 2 : leaf++ + 0.5;
      unit[node.id] = { x, level, leaf: !kids.length };
    };
    roots.forEach(root => place(root, 0));
    return { unit, leaves: Math.max(leaf, 1), depth };
  }

  // Room above a row of cells for index numbers and pointer tags. A panel
  // reserves it whenever its items can carry them, so rows never jump.
  function pointerSpace(panel) {
    if (panel.kind !== 'cells') return 0;
    const items = panel.items || [];
    const hasTag = items.some(item => 'tag' in item);
    const hasSub = items.some(item => item.sub !== undefined);
    return (hasTag ? 13 : 0) + (hasSub ? 9 : 0);
  }

  function mount(options) {
    const { root, frames, nodes, tree = true, nodeCaptionAll = false, describe, levelGap: gaps = null } = options;
    const core = window.AlgorithmVisualCore;
    const stage = root.querySelector('[data-stage]');
    const svg = root.querySelector('[data-scene]');
    const phaseEl = root.querySelector('[data-phase]');
    const expressionEl = root.querySelector('[data-expression]');
    const explanationEl = root.querySelector('[data-explanation]');
    const scene = core.createSvgScene(svg);
    const motion = core.createMotionController();
    const shape = tree ? layoutTree(nodes) : null;
    let geometry = null;
    let transitionFrom = null;

    function panelHeight(panel, width, ps = pointerSpace(panel)) {
      if (panel.kind === 'grid') {
        const n = panel.cells.length;
        const size = Math.min(panel.cell || 30, Math.floor(width / panel.cells[0].length));
        return 18 + n * size + 6;
      }
      if (panel.kind === 'chips') {
        let x = 0;
        let rows = 1;
        for (const item of panel.items) {
          const w = Math.max(24, textWidth(item, 10) + 12);
          if (x && x + w > width) { rows += 1; x = 0; }
          x += w + 6;
        }
        return 18 + rows * 24 + 4;
      }
      if (panel.kind === 'text') return 18 + 18;
      return 18 + ps + 24 + 6;
    }

    // Size a panel by its tallest version across the whole trace, so growing
    // chips or a late pointer never push the rest of the stage down mid-trace.
    function tallest(panel, width, ps) {
      let height = panelHeight(panel, width, ps);
      for (const other of frames) {
        const same = other.state.panels.find(candidate => candidate.label === panel.label && candidate.kind === panel.kind);
        if (same) height = Math.max(height, panelHeight(same, width, ps));
      }
      return height;
    }

    function layout(state) {
      const W = Math.max(280, stage.clientWidth);
      const narrow = W < 520;
      const pad = narrow ? 8 : 14;
      const inner = W - 2 * pad;
      const panels = state.panels || [];
      const side = panels.filter(panel => panel.side);
      const below = panels.filter(panel => !panel.side);
      let y = 8;
      let treeGeom = null;
      let sideGeom = null;

      if (tree) {
        // Put side panels (a board) beside the tree whenever the tree keeps at least 28px per leaf.
        const wantSide = side.length ? Math.max(...side.map(panel => Math.min(panel.cell || 30, 30) * panel.cells[0].length)) + 24 : 0;
        const sideW = wantSide && (inner - wantSide) / shape.leaves >= 28 ? wantSide : 0;
        const treeW = inner - sideW;
        const slot = treeW / shape.leaves;
        const r = Math.max(9, Math.min(15, slot * 0.34));
        const levelGap = gaps ? gaps[narrow ? 1 : 0] : (narrow ? 50 : 58);
        const top = y + r + 6;
        const pos = {};
        for (const [id, unit] of Object.entries(shape.unit)) {
          pos[id] = { x: pad + unit.x * slot, y: top + unit.level * levelGap, leaf: unit.leaf };
        }
        const treeBottom = top + shape.depth * levelGap + r + 26;
        treeGeom = { pos, r, slot, top, bottom: treeBottom };
        if (sideW) {
          let sy = y + 4;
          sideGeom = side.map(panel => {
            const h = tallest(panel, sideW - 14);
            const g = { x: pad + treeW + 18, y: sy, w: sideW - 18, h };
            sy += h + 8;
            return g;
          });
          y = Math.max(treeBottom, sy);
        } else {
          y = treeBottom;
          below.unshift(...side);
        }
      } else {
        below.unshift(...side);
      }

      // Consecutive panels that share a `group` sit side by side in equal columns.
      const rows = [];
      for (let index = 0; index < below.length;) {
        const group = below[index].group;
        let end = index + 1;
        while (group && end < below.length && below[end].group === group) end += 1;
        const gap = 12;
        let members = below.slice(index, end);
        let w = (inner - gap * (members.length - 1)) / members.length;
        // Too narrow for a member's label: stack the group instead of overlapping labels.
        if (members.length > 1 && Math.max(...members.map(panel => labelWidth(panel.label))) > w - 4) {
          end = index + 1;
          members = [below[index]];
          w = inner;
        }
        // Members of one group share their pointer room, so their boxes line up.
        const ps = Math.max(...members.map(pointerSpace));
        const h = Math.max(...members.map(panel => tallest(panel, w, members.length > 1 ? ps : undefined)));
        members.forEach((panel, k) => rows.push({ panel, x: pad + k * (w + gap), y, w, h, ps: members.length > 1 ? ps : undefined }));
        y += h + 6;
        index = end;
      }
      const H = Math.ceil(y + 6);
      geometry = { W, H, pad, narrow, treeGeom, sideGeom, sidePanels: sideGeom ? side : [], rows };
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('height', H);
      stage.style.height = `${H}px`;
    }

    function drawTree(draw, state, t, from) {
      const { path, text, circle } = draw;
      const g = geometry.treeGeom;
      const onPath = new Set(state.path);
      const visible = nodes.slice(0, state.revealed);
      const fresh = from ? new Set(nodes.slice(from.revealed, state.revealed).map(node => node.id)) : new Set();
      for (const node of visible) {
        if (node.parent === null || node.parent === undefined) continue;
        const a = g.pos[node.parent];
        const b = g.pos[node.id];
        const st = state.status[node.id];
        const hot = onPath.has(node.id) && onPath.has(node.parent);
        const ghost = st === 'pruned' || st === 'skipped';
        const opacity = fresh.has(node.id) ? t : 1;
        path(`e-${node.id}`, {
          d: `M${a.x} ${a.y + g.r} L${b.x} ${b.y - g.r}`,
          stroke: hot ? INK : ghost ? FAINT : RULE,
          'stroke-width': hot ? 2.3 : 1.2,
          'stroke-dasharray': ghost ? '4 3' : null,
          fill: 'none',
          opacity
        });
        if (node.edge) {
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const left = b.x < a.x - 1;
          const right = b.x > a.x + 1;
          text(`el-${node.id}`, {
            x: mx + (left ? -5 : right ? 5 : 6),
            y: my + 3,
            'text-anchor': left ? 'end' : 'start',
            'font-size': geometry.narrow ? 8.5 : 9.5,
            fill: hot ? INK : MUTED,
            'font-family': MONO,
            opacity
          }, node.edge);
        }
      }
      const parents = new Set(visible.map(node => node.parent));
      for (const node of visible) {
        const p = g.pos[node.id];
        const st = state.status[node.id];
        const current = state.cur === node.id;
        const answer = st === 'answer';
        const ghost = st === 'pruned' || st === 'skipped';
        const dead = st === 'dead';
        const opacity = fresh.has(node.id) ? t : 1;
        const fill = answer ? INK : current ? FOCUS : onPath.has(node.id) ? SOFT : PAPER;
        circle(`n-${node.id}`, {
          cx: p.x, cy: p.y, r: g.r,
          fill,
          stroke: ghost || (dead && !current) ? FAINT : answer || current || onPath.has(node.id) ? INK : FAINT,
          'stroke-width': answer || current ? 1.8 : 1.2,
          'stroke-dasharray': ghost || dead ? '3 3' : null,
          opacity
        });
        const size = node.label.length > 2 ? g.r * 0.62 : g.r * 0.85;
        text(`nv-${node.id}`, {
          x: p.x, y: p.y + size * 0.36,
          'text-anchor': 'middle',
          'font-size': size,
          fill: answer ? PAPER : ghost ? FAINT : INK,
          'font-family': MONO,
          opacity
        }, node.label);
        if (ghost) {
          text(`nx-${node.id}`, {
            x: p.x + g.r * 0.75, y: p.y - g.r * 0.55,
            'font-size': geometry.narrow ? 9 : 10,
            fill: st === 'pruned' ? BAD : INK,
            'font-family': MONO,
            opacity
          }, st === 'pruned' ? '✕' : '↷');
        }
        const caption = node.caption && (answer || dead || (nodeCaptionAll && p.leaf) || (current && !parents.has(node.id)));
        if (caption) {
          // Edges to children leave from below the node, so a parent's caption sits to its right.
          const beside = parents.has(node.id);
          text(`nc-${node.id}`, {
            x: beside ? p.x + g.r + (current ? 7 : 3) : p.x,
            y: beside ? p.y + 3 : p.y + g.r + (current ? 15 : 11),
            'text-anchor': beside ? 'start' : 'middle',
            'font-size': geometry.narrow ? 7.5 : 8.5,
            fill: answer ? INK : MUTED,
            'font-family': MONO,
            opacity
          }, node.caption);
        }
      }
      if (state.cur !== null && g.pos[state.cur]) {
        const to = g.pos[state.cur];
        const prev = from && from.cur !== null && g.pos[from.cur] ? g.pos[from.cur] : to;
        const cx = prev.x + (to.x - prev.x) * t;
        const cy = prev.y + (to.y - prev.y) * t;
        circle('cur-ring', { cx, cy, r: g.r + 4.5, fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' });
      }
    }

    // Approximate width of a 10.5px monospace label: CJK and fullwidth characters are twice as wide.
    function labelWidth(label) {
      let width = 0;
      for (const ch of String(label || '')) width += /[\u2E80-\uFFEF]/.test(ch) ? 10.5 : 6.3;
      return width;
    }

    function drawPanel(draw, panel, g, key, state, t, from) {
      const { path, text } = draw;
      text(`${key}-label`, { x: g.x, y: g.y + 11, 'font-size': 10.5, fill: MUTED, 'font-family': MONO }, panel.label);
      if (panel.kind === 'text') {
        text(`${key}-text`, { x: g.x, y: g.y + 30, 'font-size': 11, fill: INK, 'font-family': MONO }, panel.text);
        return;
      }
      if (panel.kind === 'chips') {
        if (!panel.items.length) {
          text(`${key}-empty`, { x: g.x, y: g.y + 32, 'font-size': 10, fill: FAINT, 'font-family': MONO }, panel.empty || '[]');
          return;
        }
        let x = g.x;
        let y = g.y + 18;
        const previous = from ? (from.panels.find(other => other.label === panel.label)?.items.length ?? 0) : panel.items.length;
        panel.items.forEach((item, index) => {
          const w = Math.max(24, textWidth(item, 10) + 12);
          if (x > g.x && x + w > g.x + g.w) { x = g.x; y += 24; }
          const isNew = index >= previous;
          const opacity = isNew ? t : 1;
          path(`${key}-c-${index}`, { d: box(x, y, w, 19), fill: PAPER, stroke: INK, 'stroke-width': 1.2, opacity });
          text(`${key}-v-${index}`, { x: x + w / 2, y: y + 13.5, 'text-anchor': 'middle', 'font-size': 10, fill: INK, 'font-family': MONO, opacity }, item);
          if (isNew || (panel.flash === index)) path(`${key}-r-${index}`, { d: box(x - 2.5, y - 2.5, w + 5, 24, 4), fill: 'none', stroke: DASH, 'stroke-width': 1.1, 'stroke-dasharray': '3 3', opacity });
          x += w + 6;
        });
        return;
      }
      if (panel.kind === 'grid') {
        const cols = panel.cells[0].length;
        const size = Math.min(panel.cell || 30, Math.floor(g.w / cols));
        const y0 = g.y + 18;
        panel.cells.forEach((row, r) => row.forEach((cell, c) => {
          const x = g.x + c * size;
          const y = y0 + r * size;
          const kind = cell.s || '';
          const fill = kind === 'queen' || kind === 'new' ? FOCUS : kind === 'attack' ? SHADE : kind === 'given' ? SOFT : PAPER;
          path(`${key}-g-${r}-${c}`, { d: box(x, y, size, size, 0), fill, stroke: RULE, 'stroke-width': 1 });
          if (cell.t) {
            text(`${key}-t-${r}-${c}`, {
              x: x + size / 2, y: y + size / 2 + size * 0.17,
              'text-anchor': 'middle',
              'font-size': size * 0.5,
              fill: kind === 'given' ? MUTED : kind === 'bad' ? BAD : INK,
              'font-family': MONO,
              'font-weight': kind === 'queen' || kind === 'new' || kind === 'fill' ? 'bold' : null
            }, cell.t);
          }
          if (kind === 'try' || kind === 'bad' || kind === 'new') {
            path(`${key}-f-${r}-${c}`, { d: box(x + 2, y + 2, size - 4, size - 4, 2), fill: 'none', stroke: kind === 'bad' ? BAD : INK, 'stroke-width': 1.3, 'stroke-dasharray': '3 2' });
          }
        }));
        if (panel.box) {
          const n = panel.cells.length;
          for (let k = 0; k <= n; k += panel.box) {
            path(`${key}-bh-${k}`, { d: `M${g.x} ${y0 + k * size} H${g.x + cols * size}`, stroke: INK, 'stroke-width': 1.6, fill: 'none' });
            path(`${key}-bv-${k}`, { d: `M${g.x + k * size} ${y0} V${y0 + n * size}`, stroke: INK, 'stroke-width': 1.6, fill: 'none' });
          }
        } else {
          path(`${key}-frame`, { d: box(g.x, y0, cols * size, panel.cells.length * size, 0), fill: 'none', stroke: INK, 'stroke-width': 1.2 });
        }
        return;
      }
      // 'cells': a row of boxes with optional pointer tags above them.
      const items = panel.items || [];
      const y = g.y + 18 + (g.ps ?? pointerSpace(panel));
      if (!items.length) {
        path(`${key}-empty`, { d: box(g.x, y, 34, 22), fill: 'none', stroke: FAINT, 'stroke-width': 1.1, 'stroke-dasharray': '4 3' });
        text(`${key}-empty-t`, { x: g.x + 17, y: y + 15, 'text-anchor': 'middle', 'font-size': 10, fill: FAINT, 'font-family': MONO }, panel.empty || '空');
        return;
      }
      let x = g.x;
      const previousCount = from ? (from.panels.find(other => other.label === panel.label)?.items?.length ?? 0) : items.length;
      const widths = items.map(item => Math.max(24, textWidth(item.t, 11) + 12));
      const total = widths.reduce((sum, w) => sum + w, 0) + 5 * (items.length - 1);
      const squeeze = total > g.w ? g.w / total : 1;
      items.forEach((item, index) => {
        const w = widths[index] * squeeze;
        const hot = item.s === 'hot';
        const dim = item.s === 'dim';
        const bad = item.s === 'bad';
        const grown = panel.stack && index >= previousCount;
        const opacity = grown ? t : 1;
        path(`${key}-c-${index}`, {
          d: box(x, y, w, 22),
          fill: hot ? FOCUS : dim ? SHADE : PAPER,
          stroke: dim ? FAINT : bad ? BAD : INK,
          'stroke-width': hot ? 1.7 : 1.15,
          'stroke-dasharray': bad ? '3 2' : null,
          opacity
        });
        text(`${key}-v-${index}`, {
          x: x + w / 2, y: y + 15,
          'text-anchor': 'middle',
          'font-size': 11,
          fill: dim ? FAINT : bad ? BAD : INK,
          'font-family': MONO,
          'font-weight': hot ? 'bold' : null,
          opacity
        }, item.t);
        if (item.sub !== undefined) {
          text(`${key}-s-${index}`, { x: x + w / 2, y: y - 3, 'text-anchor': 'middle', 'font-size': 8, fill: FAINT, 'font-family': MONO }, item.sub);
        }
        if (item.tag) {
          // Keep a pointer label over the first or last cell inside the stage.
          const tagWidth = textWidth(item.tag, 9.5);
          const tagX = Math.min(Math.max(x + w / 2, tagWidth / 2 + 2), geometry.W - tagWidth / 2 - 2);
          text(`${key}-tag-${index}`, { x: tagX, y: y - (item.sub !== undefined ? 12 : 4), 'text-anchor': 'middle', 'font-size': 9.5, fill: INK, 'font-family': MONO, 'font-weight': 'bold' }, item.tag);
        }
        x += w + 5 * squeeze;
      });
      if (panel.stack && from) {
        const before = from.panels.find(other => other.label === panel.label)?.items || [];
        if (before.length === items.length + 1) {
          const gone = before.at(-1);
          const w = Math.max(24, textWidth(gone.t, 11) + 12);
          path(`${key}-ghost`, { d: box(x, y, w, 22), fill: 'none', stroke: FAINT, 'stroke-width': 1.1, 'stroke-dasharray': '3 3', opacity: 1 - t });
          text(`${key}-ghost-t`, { x: x + w / 2, y: y + 15, 'text-anchor': 'middle', 'font-size': 11, fill: FAINT, 'font-family': MONO, opacity: 1 - t }, gone.t);
        }
      }
    }

    function draw(state, t = 1, from = null) {
      if (!geometry || !state) return;
      scene.update(api => {
        if (tree) drawTree(api, state, t, from);
        geometry.sidePanels.forEach((panel, index) => drawPanel(api, panel, geometry.sideGeom[index], `sp${index}`, state, t, from));
        geometry.rows.forEach((row, index) => drawPanel(api, row.panel, row, `p${index}`, state, t, from));
      });
    }

    function render({ frame, state, step, frames: all }) {
      if (phaseEl) phaseEl.textContent = frame.phase || '';
      expressionEl.textContent = frame.line;
      explanationEl.textContent = frame.explanation;
      stage.setAttribute('aria-label', `${describe || '回溯演示'}：第 ${step + 1} / ${all.length} 步。${frame.explanation}`);
      layout(state);
      draw(state, 1, null);
    }

    const trace = core.createTrace({
      root,
      cloneState: clone,
      motion,
      onRender: render,
      onBeforeStep: ({ beforeState }) => { motion.cancel(); transitionFrom = beforeState; },
      onTransition: ({ state }) => {
        const from = transitionFrom;
        transitionFrom = null;
        if (!from || motion.reduced) { draw(state, 1, null); return; }
        motion.tween({ duration: 340, update: eased => draw(state, eased, from), complete: () => draw(state, 1, null) });
      },
      formatStepOption: (frame, index) => `${index + 1}. ${frame.stepLabel}`
    });

    new ResizeObserver(() => { motion.cancel(); if (trace.state) { layout(trace.state); draw(trace.state, 1, null); } }).observe(stage);
    trace.setFrames(frames);
    return trace;
  }

  // Small formatting helpers shared by the lesson pages.
  const fmt = {
    list: values => `[${values.map(value => typeof value === 'string' ? `'${value}'` : value).join(', ')}]`,
    nums: values => `[${values.join(', ')}]`,
    cells: (values, extra = () => ({})) => values.map((value, index) => ({ t: String(value), ...extra(value, index) }))
  };

  window.BacktrackLesson = Object.freeze({ recorder, mount, fmt });
})();
