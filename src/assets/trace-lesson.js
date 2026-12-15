/* Declarative lesson frames. The shared trace controller owns navigation,
   step restoration and synchronization with the Python panel. */
(() => {
  'use strict';
  const root = document.querySelector('[data-learning-layout]');
  const scene = root.querySelector('.trace-scene');
  const frames = JSON.parse(document.querySelector('[data-trace-frames]').textContent);
  const lines = new Map(Array.from(root.querySelectorAll('[data-source-key]'),
    line => [line.dataset.sourceKey, line.textContent.trim()]));

  function svgElement(type, attrs = {}, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', type);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    if (text != null) el.textContent = text;
    return el;
  }

  function graphView({ nodes, edges, active, directed }) {
    const svg = svgElement('svg', {viewBox: '0 0 400 200', role: 'img', 'aria-labelledby': 'scene-title scene-desc'});
    const points = new Map(nodes.map(([id, label, x, y]) => [id, {label, x, y}]));
    const connections = edges.map(([a,b]) => points.get(a).label + (directed ? ' → ' : ' ↔ ') + points.get(b).label);
    svg.append(svgElement('title', {id:'scene-title'}, '节点与连接'),
      svgElement('desc', {id:'scene-desc'}, [
        '节点 ' + nodes.map(n => n[1]).join('、'), ...connections,
        '当前关注 ' + (active.map(id => points.get(id).label).join('、') || '无')
      ].join('。')));
    if (directed) {
      const marker = svgElement('marker', {id:'trace-tip', viewBox: '0 0 10 10', refX:9, refY:5,
        markerWidth:6, markerHeight:6, orient:'auto'});
      marker.append(svgElement('path', {d:'M0 0 L10 5 L0 10 Z', fill:'currentColor'}));
      const defs = svgElement('defs');
      defs.append(marker);
      svg.append(defs);
    }
    for (const [source, target] of edges) {
      const from = points.get(source), to = points.get(target);
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const dx = (to.x - from.x) / distance, dy = (to.y - from.y) / distance;
      const line = svgElement('line', {x1:from.x+dx*18, y1:from.y+dy*18, x2:to.x-dx*20, y2:to.y-dy*20,
        stroke:'currentColor', 'stroke-width':1.6});
      if (directed) line.setAttribute('marker-end', 'url(#trace-tip)');
      svg.append(line);
    }
    for (const [id, label, x, y] of nodes) {
      const node = svgElement('g', {class: active.includes(id) ? 'trace-node is-current' : 'trace-node'});
      node.append(svgElement('circle', {cx:x, cy:y, r:18}),
        svgElement('text', {x, y:y+5, 'text-anchor':'middle'}, label));
      svg.append(node);
    }
    return svg;
  }

  function dataRow([label, values, active = []]) {
    const row = document.createElement('div');
    row.className = 'trace-row';
    const name = document.createElement('dt');
    name.textContent = label;
    const cells = document.createElement('dd');
    for (const [index, value] of values.entries()) {
      const cell = document.createElement('span');
      cell.textContent = String(value);
      if (active.includes(index)) {
        cell.className = 'is-current';
        cell.setAttribute('aria-label', '当前 ' + value);
      }
      cells.append(cell);
    }
    row.append(name, cells);
    return row;
  }

  const trace = window.AlgorithmVisualCore.createTrace({
    root,
    cloneState: state => state, // Read-only snapshots, including when stepping back.
    getFrameSourceKeys: frame => [frame.line],
    formatStepOption: (frame, i) => (i + 1) + '. ' + lines.get(frame.line),
    onRender({frame}) {
      const rows = document.createElement('dl');
      rows.className = 'trace-rows';
      rows.append(...frame.rows.map(dataRow));
      scene.replaceChildren(...(frame.graph ? [graphView(frame.graph)] : []), rows);
      root.querySelector('.operation code').textContent = lines.get(frame.line);
      root.querySelector('.operation p').textContent = frame.note;
    }
  });
  trace.setFrames(frames);
})();
