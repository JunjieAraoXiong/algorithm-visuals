(() => {
  'use strict';

  function item(tag, attrs, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // Positions depend only on the example, never on the current BFS frontier.
  function layout(words) {
    const columns = [['hit'], ['hot'], ['dot', 'lot'], ['dog', 'log'], ['cog']]
      .map(column => column.filter(word => words.has(word))).filter(column => column.length);
    const gap = Math.min(116, 300 / Math.max(1, columns.length - 1));
    return columns.map((column, i) => column.map((name, row) => ({
      name, x: 180 + (i - (columns.length - 1) / 2) * gap,
      y: column.length === 1 ? 77 : row ? 105 : 49
    })));
  }

  // A one-letter relation is undirected. Add an arrow only when the search
  // has a parent for this word or a final route explicitly uses this edge.
  function edge(a, b, state, matches) {
    const {word, nei, parent, path} = state;
    const i = path.indexOf(a.name), j = path.indexOf(b.name);
    const route = i >= 0 && j >= 0 && Math.abs(i - j) === 1;
    const arrow = route || parent[b.name] === a.name || parent[a.name] === b.name;
    const reverse = route ? i > j : parent[a.name] === b.name;
    const [from, to] = reverse ? [b, a] : [a, b];
    const checking = (a.name === word && b.name === nei) || (a.name === nei && b.name === word);
    const bucket = matches.has(a.name) && matches.has(b.name);
    const kind = route ? 'route' : checking ? 'checking' : bucket ? 'shared' : arrow ? 'found' : '';
    const dx = to.x - from.x, dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    // Stop just outside the rounded box and leave room for the queue outline.
    const pad = Math.min(22 / Math.abs(dx), 13 / Math.abs(dy)) * length;
    const tip = length - pad - (arrow ? 5 : 0);
    const group = item('g', {
      class: 'word-edge ' + kind,
      'data-edge': from.name + '-' + to.name,
      transform: `translate(${from.x} ${from.y}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`
    });
    group.append(item('line', {x1: pad, x2: tip}));
    if (arrow) group.append(item('path', {d: `M${tip} 0 l-7 -4 v8 Z`}));
    return group;
  }

  function drawWord({name, x, y}, state, slot) {
    const {beginWord, endWord, word, nei, queue, levels, path, result} = state;
    const current = name === word, candidate = name === nei;
    const failed = name === endWord && result === 0;
    const kind = path.includes(name) ? 'route' : failed ? 'blocked' : current ? 'current' :
      candidate ? 'candidate' : levels[name] ? 'found' : '';
    const group = item('g', {
      class: 'word-node ' + kind, 'data-node': name, transform: `translate(${x} ${y})`
    });
    if (queue.includes(name)) {
      group.append(item('rect', {class: 'waiting', x: -26, y: -17, width: 52, height: 34, rx: 7}));
    }
    group.append(item('rect', {class: 'box', x: -22, y: -13, width: 44, height: 26, rx: 4}),
      item('text', {class: 'spelling', y: -0.5}, name));
    if (slot >= 0) {
      // Underline the letter replaced by * in each member of this bucket.
      const center = (slot - 1) * 9;
      group.append(item('line', {class: 'slot', x1: center - 4, x2: center + 4, y1: 8, y2: 8}));
    }
    if (name === beginWord || name === endWord) {
      group.append(item('text', {class: 'endpoint', y: -29}, name === beginWord ? '起点' : '终点'));
    }
    if (failed || ((current || candidate) && !path.length)) {
      const label = failed ? '不可达' : current && candidate ? 'word=nei' : current ? 'word' : 'nei';
      group.append(item('text', {class: 'role', y: y < 77 ? -24 : 26}, label));
    }
    return group;
  }

  window.renderWordGraph = (svg, state) => {
    const {beginWord, endWord, wordList, levels, queue, word, nei, pattern, path, result} = state;
    const words = new Set([beginWord, ...wordList]);
    const columns = layout(words);
    const nodes = columns.flat();
    const slot = pattern ? pattern.search(/[*_]/) : -1;
    const matches = new Set(slot < 0 ? [] : nodes.map(node => node.name).filter(name =>
      [...name].every((letter, i) => i === slot || letter === pattern[i])));
    const desc = item('desc', {id: 'word-graph-desc'});
    svg.setAttribute('viewBox', '0 0 360 140');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-labelledby', 'word-graph-title word-graph-desc');
    svg.replaceChildren(item('title', {id: 'word-graph-title'}, '单词转换图与 BFS 层数'), desc);

    const pairs = [];
    for (const [i, a] of nodes.entries()) {
      for (const b of nodes.slice(i + 1)) {
        if ([...a.name].filter((letter, k) => letter !== b.name[k]).length !== 1) continue;
        pairs.push(a.name + ' 与 ' + b.name);
        svg.append(edge(a, b, state, matches));
      }
    }
    const notes = ['起点 ' + beginWord, words.has(endWord) ? '终点 ' + endWord : '词表中没有 ' + endWord,
      '只差一个字母的词对有 ' + (pairs.join('、') || '零对')];
    for (const column of columns) {
      const level = column.map(node => levels[node.name]).find(Boolean);
      if (level) {
        const names = column.map(node => node.name).filter(name => levels[name]);
        const active = names.includes(word) && !path.length;
        svg.append(item('text', {class: active ? 'level current' : 'level', x: column[0].x, y: 9}, 'res=' + level));
        notes.push('第 ' + level + ' 层已发现 ' + names.join('、'));
      }
      for (const node of column) svg.append(drawWord(node, state, matches.has(node.name) ? slot : -1));
    }
    if (word) notes.push('当前词 ' + word);
    if (slot >= 0) notes.push('模式 ' + pattern + ' 匹配 ' + [...matches].join('、'));
    if (nei) notes.push('正在检查 ' + nei);
    notes.push(queue.length ? '从队首到队尾依次为 ' + queue.join('、') : '队列为空');
    if (path.length) notes.push('最短路径 ' + path.join(' 到 '));
    if (result !== null) notes.push('返回 ' + result);
    desc.textContent = notes.join('。');
  };
})();
