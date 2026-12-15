(() => {
  'use strict';

  function svgItem(tag, attrs, text) {
    const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) item.setAttribute(name, value);
    if (text !== undefined) item.textContent = text;
    return item;
  }

  // Reserve positions from the whole matrix. Revealing a new branch must never
  // move a previous call, even when a different starting cell reaches it again.
  function layout(cells) {
    const nodes = cells.map(cell => ({...cell, parents: [], children: [], depth: 0}));
    for (const node of nodes) {
      for (const next of nodes) {
        if (next.value <= node.value || Math.abs(node.r - next.r) + Math.abs(node.c - next.c) !== 1) continue;
        node.children.push(next);
        next.parents.push(node);
      }
    }
    for (const node of [...nodes].sort((a, b) => a.value - b.value)) {
      for (const next of node.children) next.depth = Math.max(next.depth, node.depth + 1);
    }
    const depth = Math.max(...nodes.map(node => node.depth));
    const width = depth >= 4 ? 54 : 64;
    if (!depth) {
      // With no calls between cells, keep the original matrix arrangement.
      const rows = Math.max(...nodes.map(node => node.r)) + 1;
      const cols = Math.max(...nodes.map(node => node.c)) + 1;
      for (const node of nodes) {
        node.x = 180 + (node.c - (cols - 1) / 2) * 96;
        node.y = 72 + (node.r - (rows - 1) / 2) * 46;
      }
      return {nodes, width};
    }

    // Short branches can start closer to their children. Keep a free lane
    // above and below the layers for calls that skip intermediate columns.
    const columns = Array.from({length: depth + 1}, (_, d) => nodes.filter(node => node.depth === d));
    for (const root of [...columns[0]]) {
      if (!root.children.length) continue;
      const target = Math.min(...root.children.map(node => node.depth)) - 1;
      if (target && columns[target].length < 3) {
        columns[0].splice(columns[0].indexOf(root), 1);
        root.depth = target;
        columns[target].push(root);
      }
    }
    const stride = Math.min(125, (352 - width) / depth);
    columns.forEach((column, d) => {
      for (const node of column) {
        node.x = 180 + (d - depth / 2) * stride;
        node.ideal = node.parents.length ?
          node.parents.reduce((sum, parent) => sum + parent.y, 0) / node.parents.length : 144;
      }
      if (d) column.sort((a, b) => a.ideal - b.ideal || a.children.length - b.children.length);
      column.forEach((node, i) => {
        node.y = column.length === 1 && node.parents.length ? node.ideal :
          72 + (i - (column.length - 1) / 2) * (column.length === 2 ? 58 : 43);
      });
    });
    return {nodes, width};
  }

  function connect(from, to, width, hit, current) {
    let x, y, route, angle = 0;
    if (to.depth > from.depth + 1) {
      const side = to.y < 72 ? -1 : 1;
      const lane = 72 + side * 69;
      const start = from.y + side * 17;
      x = to.x;
      y = to.y + side * 20;
      angle = -side * 90;
      route = `M${from.x} ${start} V${lane - 5 * side} q0 ${5 * side} 5 ${5 * side} H${x - 5} q5 0 5 ${-5 * side} V${y}`;
    } else {
      const left = from.x + width / 2;
      x = to.x - width / 2 - 2;
      const mid = (left + x) / 2;
      const offset = Math.sign(to.y - from.y) * 9;
      y = to.y - offset;
      route = `M${left} ${from.y + offset} C${mid} ${from.y + offset} ${mid} ${y} ${x} ${y}`;
    }
    const edge = svgItem('g', {class: 'call-edge' + (hit ? ' memo-edge' : '') + (current ? ' live-edge' : '')});
    edge.append(
      svgItem('path', {d: route, class: 'cutout'}),
      svgItem('path', {d: route, class: 'line'}),
      svgItem('path', {d: 'M-6 -3.5 0 0 -6 3.5Z', transform: `translate(${x} ${y}) rotate(${angle})`})
    );
    return edge;
  }

  function drawNode(node, width, call, isHit) {
    const status = isHit ? 'hit' : call.status;
    const label = status === 'hit' ? '命中 ' + call.length :
      status === 'done' ? '返回 ' + call.length : call.best == null ? '查 memo' : 'best ' + call.best;
    const group = svgItem('g', {
      class: 'call-node ' + status, transform: `translate(${node.x} ${node.y})`, 'data-cell': node.id
    });
    const bounds = {x: -width / 2, y: -17, width, height: 34, rx: 4};
    group.append(svgItem('rect', bounds));
    const name = svgItem('text', {y: -7}, node.value);
    name.append(svgItem('tspan', {class: 'coord', dx: 3}, `(${node.r},${node.c})`));
    group.append(name, svgItem('text', {y: 8, class: 'length'}, label));
    return group;
  }

  window.renderPathCalls = (svg, history, cells, currentHit = null) => {
    const title = svgItem('title', {id: 'calls-title'}, 'DFS 递归调用图');
    const desc = svgItem('desc', {id: 'calls-desc'});
    svg.setAttribute('viewBox', '0 0 360 144');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-labelledby', 'calls-title calls-desc');
    svg.replaceChildren(title, desc);
    if (!history.length) {
      desc.textContent = '还没有调用 dfs。';
      svg.append(svgItem('text', {x: 180, y: 72, class: 'no-calls'}, '尚未调用 dfs'));
      return;
    }

    const {nodes, width} = layout(cells);
    const seen = new Map();
    const descriptions = [];
    for (const call of history) {
      const {cell, parent, status} = call;
      const hit = status === 'hit';
      const current = status === 'active' || (hit && currentHit?.cell.id === cell.id &&
        currentHit.parent?.id === parent?.id);
      if (parent) svg.append(connect(nodes[parent.id], nodes[cell.id], width, hit, current));
      if (!seen.has(cell.id)) seen.set(cell.id, call);
      const result = hit ? '命中缓存，返回 ' + call.length : status === 'done' ? '返回 ' + call.length :
        (status === 'waiting' ? '等待子调用' : '执行中') + (call.best == null ? '' : '，best 为 ' + call.best);
      descriptions.push((parent ? '从 ' + parent.label + ' 调用 ' : '起点 ') +
        'dfs' + cell.label + '，数值 ' + cell.value + '，' + result);
    }
    for (const [id, call] of seen) {
      const hit = currentHit?.cell.id === id;
      svg.append(drawNode(nodes[id], width, hit ? currentHit : call, hit));
    }
    desc.textContent = descriptions.join('。');
  };
})();
