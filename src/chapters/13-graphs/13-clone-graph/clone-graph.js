(() => {
  'use strict';
  const root = document.querySelector('[data-learning-layout]');
  const find = selector => root.querySelector(selector);
  const example = find('[data-example]');
  const run = find('[data-run]');
  const source = new Map(Array.from(root.querySelectorAll('[data-source-key]'),
    line => [line.dataset.sourceKey, line.textContent.trim()]));
  const graphs = {
    square: [[2, 4], [1, 3], [2, 4], [1, 3]],
    triangle: [[2, 3], [1, 3], [1, 2]],
    pair: [[2], [1]],
    single: [[]],
    empty: []
  };
  const prime = id => id + '′';
  const list = ids => '[' + ids.map(prime).join(', ') + ']';

  // Each teaching step reveals one more block of the same Python program.
  const plan = [
    {
      title: '面试思路', sourceKeys: ['signature'], expression: 'DFS + Hash Map',
      note: 'I’ll use DFS and map each node to its clone before visiting its neighbors. That lets me reuse the same clone on a cycle. For each neighbor, I’ll append the clone returned by DFS.'
    },
    {
      title: 'Part 1 · 处理空图，准备映射', sourceKeys: ['guard', 'none', 'map'],
      note: '没有起点就返回 None。把字典建在 dfs 外面，让所有递归调用共享同一份记录。'
    },
    {
      title: 'Part 2 · 再次访问时返回谁？', sourceKeys: ['dfs', 'check', 'reuse'],
      note: 'dfs(node) 要把副本交给调用者。用原节点对象作键，同一张表既能判断是否访问过它，也能取回对应的副本。'
    },
    {
      title: 'Part 3 · 创建并立即登记', sourceKeys: ['create', 'register'],
      note: '先保存新对象，再去找邻居。即使邻居列表还没填好，遇到回边时也能取到这个对象。'
    },
    {
      title: 'Part 4 · 连接邻居', sourceKeys: ['neighbors', 'append'],
      note: '先等 dfs(nei) 返回邻居的副本，再把它追加到当前 copy 的邻居列表。新建和复用的副本都要连接。'
    },
    {
      title: 'Part 5 · 返回副本', sourceKeys: ['return', 'result'],
      note: 'return copy 把副本交给上一层。最外面的 return dfs(node) 从起点启动递归，最后把起点的副本交给调用者。'
    }
  ];

  // Snapshots are taken at the corresponding statement. A clone can exist
  // before registration, and a reference can exist before its reverse does.
  function buildTrace(method, graph) {
    const recursive = method === 'dfs';
    const frames = recursive ? plan.slice() : [];
    const path = [];
    const copies = new Map();

    function record(key, title, note, node, {other, link, pending} = {}) {
      const neighbors = new Map(Array.from(copies, ([id, ids]) => [id, [...ids]]));
      frames.push({
        title, note, sourceKeys: [key],
        state: {path: [...path], neighbors, node, other, link, pending}
      });
    }

    if (!graph.length) {
      record(recursive ? 'guard' : 'empty', '检查起点', '输入 [] 没有起点，条件成立。');
      record(recursive ? 'none' : 'blank', '返回 None', '没有节点需要复制，直接返回 None。');
      return frames;
    }

    function dfs(node) {
      const caller = path.at(-1);
      path.push(node);
      if (copies.has(node)) {
        const detail = copies.get(node).length ? '副本已经存在。' : '邻居列表还是空的，但副本已经登记。';
        record('reuse', '再次访问 ' + node + '，返回 ' + prime(node),
          detail + '直接返回 ' + prime(node) + ' 给 dfs(' + caller + ')，这一步还没有执行 append。',
          node, {other: caller});
        path.pop();
        return node;
      }
      record('check', '查找节点 ' + node, '字典里没有节点 ' + node + '，需要创建副本。', node, {other: caller});
      record('create', '创建 ' + prime(node), '新节点的值也是 ' + node + '，邻居列表独立且为空。字典还没有这条记录。', node, {pending: true});
      copies.set(node, []);
      record('register', '登记 ' + node + ' → ' + prime(node),
        '现在其他调用可以取回 ' + prime(node) + '。' + (graph[node - 1].length ? '接下来才开始访问邻居。' : '它没有邻居，循环执行零次。'), node);
      for (const nei of graph[node - 1]) {
        record('neighbors', '从 ' + node + ' 访问 ' + nei, '取出原图邻居 ' + nei + '。当前调用要等 dfs(' + nei + ') 返回才能把副本接上。', node, {other: nei});
        const returned = dfs(nei);
        copies.get(node).push(returned);
        const reverse = copies.get(nei).includes(node);
        record('append', '连接 ' + prime(node) + ' → ' + prime(nei),
          '回到 dfs(' + node + ')，把刚返回的 ' + prime(returned) + ' 加进 ' + prime(node) + ' 的邻居列表。' +
          (reverse ? '两个方向都已写入，合成一条无向边。' : '反向引用还没写入，所以只画单向箭头。'),
          node, {other: nei, link: true});
      }
      record('return', '完成 ' + prime(node), prime(node) + ' 的邻居列表为 ' + list(copies.get(node)) +
        (caller ? '。将它返回给 dfs(' + caller + ')，让上一层继续执行 append。' : '。将起点的副本返回给 cloneGraph。'), node);
      path.pop();
      return node;
    }

    function bfs() {
      copies.set(1, []);
      record('first', '登记 1 → 1′', '先为起点创建 1′ 并登记。两个节点的值相同，各自拥有独立的邻居列表。', 1);
      path.push(1);
      record('start', '起点入队', '队列存放原节点，准备读取它们的邻居。', 1);
      while (path.length) {
        const curr = path.shift();
        record('pop', '取出节点 ' + curr, '从队首取出 ' + curr + '，开始填充 ' + prime(curr) + ' 的邻居列表。', curr);
        for (const adj of graph[curr - 1]) {
          const known = copies.has(adj);
          record('seen', '查找邻居 ' + adj, known
            ? '已经有 ' + prime(adj) + '，跳过创建和入队。接下来仍然需要连边。'
            : '还没有登记节点 ' + adj + '，需要为它创建副本。', curr, {other: adj});
          if (!known) {
            copies.set(adj, []);
            record('copy', '登记 ' + adj + ' → ' + prime(adj), '先保存 ' + prime(adj) + '，后续遇到它时可以直接复用。', adj);
            path.push(adj);
            record('push', '节点 ' + adj + ' 入队', '把原节点 ' + adj + ' 放在队尾，稍后补全它的副本。', adj);
          }
          copies.get(curr).push(adj);
          record('link', '连接 ' + prime(curr) + ' → ' + prime(adj),
            '把 ' + prime(adj) + ' 写入 ' + prime(curr) + ' 的邻居列表。' + (copies.get(adj).includes(curr)
              ? '两个方向的引用都已写好，合成一条无向边。' : '反向引用尚未写入，所以暂时只画一个箭头。'),
            curr, {other: adj, link: true});
        }
      }
    }

    if (recursive) {
      record('map', '初始化 oldToNew', '起点是节点 1。字典为空，所有副本都还没有创建。', 1);
      dfs(1);
    } else {
      bfs();
    }
    record(recursive ? 'result' : 'done', '返回起点 1′',
      '返回 1′。从它出发能访问全部 ' + graph.length + ' 个新节点，每个邻居引用都指向副本。', 1);
    return frames;
  }

  const coordinates = [
    [], [[80, 78]], [[30, 78], [130, 78]],
    [[80, 25], [25, 130], [135, 130]],
    [[30, 28], [130, 28], [130, 128], [30, 128]]
  ];
  function svgItem(tag, attrs, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function drawGraph(kind, graph, adjacency, state) {
    const svg = find('[data-' + kind + ']');
    const clone = kind === 'copy';
    const label = clone ? prime : String;
    const positions = coordinates[graph.length];
    // Keep screen-reader order aligned with the map even when BFS finds 4 before 3.
    const summary = [...adjacency.keys()].sort((a, b) => a - b).map(id =>
      label(id) + ' 的邻居为 ' + (adjacency.get(id).map(label).join('、') || '空'));
    if (clone && state?.pending) summary.push(prime(state.node) + ' 尚未登记');
    svg.replaceChildren(
      svgItem('title', {id: kind + '-title'}, svg.previousElementSibling.textContent),
      svgItem('desc', {id: kind + '-desc'}, summary.join('。') || (graph.length ? '尚未创建副本' : '空图'))
    );
    if (!graph.length) {
      svg.append(svgItem('text', {x: 80, y: 78}, 'None'));
      return;
    }
    for (const [id, neighbors] of adjacency) {
      for (const target of neighbors) {
        const both = adjacency.get(target).includes(id);
        if (both && id > target) continue;
        const [x, y] = positions[id - 1];
        const [endX, endY] = positions[target - 1];
        const distance = Math.hypot(endX - x, endY - y);
        const dx = (endX - x) / distance, dy = (endY - y) / distance;
        const active = state?.other && (!clone || state.link) &&
          ((state.node === id && state.other === target) || (state.node === target && state.other === id));
        const edge = svgItem('g', {class: active ? 'edge active' : 'edge'});
        const tipX = endX - 20 * dx, tipY = endY - 20 * dy;
        edge.append(svgItem('line', {x1: x + 20 * dx, y1: y + 20 * dy, x2: tipX, y2: tipY}));
        if (!both) {
          edge.append(svgItem('path', {d: 'M -9 -5 L 0 0 L -9 5',
            transform: 'translate(' + tipX + ' ' + tipY + ') rotate(' + Math.atan2(dy, dx) * 180 / Math.PI + ')'}));
        }
        svg.append(edge);
      }
    }
    positions.forEach(([cx, cy], index) => {
      const id = index + 1;
      const current = id === state?.node;
      const exists = adjacency.has(id) || (current && state.pending);
      const node = svgItem('g', {class: !exists ? 'absent' : current ? 'current' : 'vertex'});
      node.append(svgItem('circle', {cx, cy, r: 19}));
      if (exists) node.append(svgItem('text', {x: cx, y: cy}, label(id)));
      if (current && exists) node.append(svgItem('circle', {cx, cy, r: 24, class: 'ring'}));
      svg.append(node);
    });
  }

  function renderGraph(frame) {
    const graph = graphs[example.value];
    const original = new Map(graph.map((neighbors, i) => [i + 1, neighbors]));
    const state = frame.state;
    // While writing, point out the corresponding objects in the target graph.
    const focus = !state && frame !== plan[0] && graph.length
      ? {node: 1, other: frame === plan[4] ? graph[0][0] : null, link: frame === plan[4]}
      : state;
    const mapped = state ? state.neighbors : original;
    const dfs = methods.value === 'dfs';
    find('[data-phase]').textContent = state ? (dfs ? 'DFS' : 'BFS') + ' · ' + frame.title : frame.title;
    find('[data-map-name]').textContent = dfs ? 'oldToNew' : 'copies';
    find('[data-copy-label]').textContent = state ? '当前副本' : '目标副本';
    drawGraph('original', graph, original, focus);
    drawGraph('copy', graph, mapped, focus);
    const rows = graph.map((_, i) => {
      const row = document.createElement('li');
      const id = i + 1;
      row.textContent = mapped.has(id) ? id + ' → ' + prime(id) : '·';
      if (!mapped.has(id)) row.setAttribute('aria-hidden', 'true');
      if (mapped.has(id) && focus?.node === id) row.classList.add('selected');
      return row;
    });
    find('[data-map]').replaceChildren(...rows);
    find('[data-path-label]').textContent = !state ? '邻接表' : dfs ? '调用栈' : '队列';
    find('[data-path]').textContent = !state ? JSON.stringify(graph) :
      !state.path.length ? '空' : dfs ? state.path.join(' → ') : '队首  ' + state.path.join(' → ') + '  队尾';
    find('[data-value-label]').textContent = state ? '当前状态' : '深拷贝';
    const value = find('[data-neighbors]');
    if (!graph.length) value.textContent = 'None';
    else if (!state) {
      const details = [
        '1 和 1′ 的值相同，指向不同对象', 'node = 1，起点存在', 'dfs(1) → 1′',
        'oldToNew[节点 1] = 1′', '1′.neighbors = ' + list(graph[0]), 'return 1′'
      ];
      value.textContent = details[plan.indexOf(frame)];
    }
    else if (mapped.has(state.node) || state.pending) value.textContent =
      prime(state.node) + '.neighbors = ' + list(mapped.get(state.node) || []);
    else value.textContent = dfs ? 'node = ' + state.node + '，尚未登记' : 'copies = {}';
  }

  function renderCode(frame, step) {
    const writing = !frame.state;
    const program = find('[data-program="' + methods.value + '"]');
    let part = 0, number = 0;
    for (const line of program.children) {
      if (line.classList.contains('plan')) part++;
      line.hidden = writing && part > step && !line.classList.contains('plan') && line.dataset.sourceKey !== 'dfs';
      if (!line.hidden) line.dataset.lineNumber = ++number;
    }
    find('[data-code-panel] h2').textContent = writing && step < plan.length - 1
      ? (step ? '分步写代码' : '五步计划') : '完整 Python 代码';
    run.hidden = methods.value !== 'dfs';
    run.textContent = writing ? '直接运行' : '回到思路';
    find('.operation code').textContent = frame.expression || source.get(frame.sourceKeys.at(-1));
    find('.operation p').textContent = frame.note;
    find('.operation p').lang = frame === plan[0] ? 'en' : 'zh-CN';
  }

  const trace = window.AlgorithmVisualCore.createTrace({
    root,
    cloneState: state => state,
    formatStepOption: (frame, index) => (index + 1) + '. ' + frame.title,
    onRender({frame, step}) {
      renderCode(frame, step);
      renderGraph(frame);
    }
  });

  function install(method, selected, initialStep) {
    example.value = Object.hasOwn(graphs, selected) ? selected : method === 'dfs' ? 'square' : 'triangle';
    const url = new URL(location.href);
    url.searchParams.set('example', example.value);
    history.replaceState(history.state, '', url);
    for (const code of root.querySelectorAll('[data-program]')) code.hidden = code.dataset.program !== method;
    trace.setFrames(buildTrace(method, graphs[example.value]), {initialStep});
  }
  const methods = window.AlgorithmVisualMethods.create({
    root, defaultMethod: 'dfs', onChange: method => install(method, example.value)
  });
  example.addEventListener('change', () => {
    const initialStep = methods.value === 'dfs' ? Math.min(trace.step, plan.length) : 0;
    install(methods.value, example.value, initialStep);
  });
  run.addEventListener('click', () => trace.showStep(trace.frame.state ? 0 : plan.length));
  install(methods.value, new URLSearchParams(location.search).get('example'));
})();
