// Directed edges exist independently of the current DFS traversal.
(() => {
  function element(tag, attrs, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  window.renderPathDag = (svg, cells, state) => {
    const {cell, neighbor, blocked, path, memo, status} = state;
    const rows = cells.at(-1).r + 1, cols = cells.at(-1).c + 1;
    const title = element('title', {id: 'dag-title'}, '从小到大的有向边');
    const desc = element('desc', {id: 'dag-desc'});
    svg.replaceChildren(title, desc);
    svg.setAttribute('viewBox', '0 0 ' + (cols * 71 + 9) + ' ' + (rows * 71 + 18));
    svg.style.setProperty('--rows', rows);
    const x = n => 55 + n.c * 71;
    const y = n => 64 + n.r * 71;
    const label = (cx, cy, text) => svg.append(element('text', {x: cx, y: cy, class: 'index'}, text));
    const description = [];
    for (const from of cells) {
      if (from.r === 0) label(x(from), 19, from.c);
      if (from.c === 0) label(12, y(from), from.r);
      for (const to of cells) {
        if (Math.abs(from.r - to.r) + Math.abs(from.c - to.c) !== 1 || to.value <= from.value) continue;
        const check = cell === from && neighbor === to && !blocked;
        const used = path.includes(from) && path[path.indexOf(from) + 1] === to;
        const angle = Math.atan2(to.r - from.r, to.c - from.c) * 180 / Math.PI;
        const arrow = element('path', {
          transform: 'translate(' + x(from) + ' ' + y(from) + ') rotate(' + angle + ')',
          'data-edge': from.id + '-' + to.id, d: 'M23 0 H46 M39 -5 L46 0 39 5',
          class: check ? 'candidate' : used ? 'selected' : ''
        });
        svg.append(arrow);
        description.push(from.label + ' 到 ' + to.label);
      }
    }
    for (const n of cells) {
      const current = n === cell;
      const kind = current ? (status === 'hit' ? 'reused' : 'executing') :
        n === neighbor ? (blocked ? 'rejected' : 'candidate') :
          path.includes(n) || memo[n.id] !== null ? 'complete' : '';
      const group = element('g', {transform: 'translate(' + x(n) + ' ' + y(n) + ')', class: kind});
      group.append(element('rect', {x:-20, y:-20, width:40, height:40, rx:4}), element('text', {x:0, y:0}, n.value));
      if (current) group.append(element('rect', {x:-23, y:-23, width:46, height:46, rx:5, class:'ring'}));
      svg.append(group);
    }
    if (blocked && neighbor) {
      const cx = state.equal ? (x(cell) + x(neighbor)) / 2 : x(neighbor) + 17;
      const cy = state.equal ? (y(cell) + y(neighbor)) / 2 : y(neighbor) - 17;
      const mark = element('g', {class:'rejected', transform:'translate(' + cx + ' ' + cy + ')'});
      mark.append(element('circle', {r:10}), element('text', {x:0,y:0}, '×'));
      svg.append(mark);
    }
    desc.textContent = description.length ? '有向边 ' + description.join('，') : '没有递增的相邻格。';
  };
})();
