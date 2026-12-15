(() => {
  'use strict';
  const root = document.querySelector('[data-learning-layout]');
  const find = selector => root.querySelector(selector);
  const example = find('[data-example]');
  const run = find('[data-run]');
  const programs = Array.from(root.querySelectorAll('[data-program]'));
  const statements = new Map(Array.from(root.querySelectorAll('[data-source-key]'),
    el => [el.dataset.sourceKey, el.textContent.trim()]));

  // The same fixed coordinates and adjacency order are used in both traversals.
  const examples = {
    path: {
      graph: [[1, 4], [0, 2], [1], [4], [0, 3]],
      points: [[210, 48], [125, 156], [40, 48], [380, 48], [295, 156]]
    },
    mixed: {
      graph: [[1], [0], [3, 4], [2, 4], [2, 3]],
      points: [[64, 48], [64, 156], [260, 48], [167, 156], [353, 156]]
    },
    square: {
      graph: [[1, 3], [0, 2], [1, 3], [0, 2]],
      points: [[115, 48], [305, 48], [305, 156], [115, 156]]
    },
    triangle: {
      graph: [[1, 2], [0, 2], [0, 1]],
      points: [[210, 48], [105, 156], [315, 156]]
    },
    isolated: {
      graph: [[1], [0, 2], [1], []],
      points: [[45, 48], [145, 156], [245, 48], [370, 156]]
    }
  };

  // A plan step pairs the new block of code with a real state from the example.
  const startPlan = {
    title: '记录每个节点的组别', at: 'init',
    note: '用节点编号作下标。0 表示还没分组，1 和 -1 表示两个组。取相反数就能切换组别。'
  };
  const plans = {
    bfs: [
      startPlan,
      {title: '从未染色的节点出发', at: 'queue',
        note: '每次遇到还没分组的起点，就把它放进组 1 并入队。外层循环让我们也能走到不连通的部分。'},
      {title: '取出 u，逐个检查邻居 v', at: 'neighbors',
        note: '队列里存节点编号。取出 u 后，只查看 graph[u] 里的邻居。图中加粗的边就是现在要检查的那条边。'},
      {title: '检查冲突，再给新邻居染色', at: 'paint',
        note: '同组就返回 False。尚未分组就先写入 -color[u] 再入队。已经异组的邻居无需再次入队。'},
      {title: '检查完所有分量才返回', at: 'answer'}
    ],
    dfs: [
      startPlan,
      {title: '在 dfs(u) 中检查每条边', at: 'neighbors',
        note: '进入 dfs(u) 时，u 已经有了颜色。逐个看它的邻居，如果一条边的两个端点同色，就立刻返回 False。'},
      {title: '先染色，再递归', at: 'paint',
        note: '只对还没分组的 v 递归。先给它相反的颜色，沿边走回来就能认出已分组的节点。子调用失败时，上一层也要返回 False。'},
      {title: '启动每个连通分量的 DFS', at: 'start',
        note: '遍历所有起点。跳过已经检查过的节点，给新分量的起点染色后再调用 dfs(start)。'},
      {title: '区分两处 return True', at: 'answer'}
    ]
  };

  function buildTrace(method, graph) {
    const recursive = method === 'dfs';
    const key = name => recursive ? 'dfs-' + name : name;
    const frames = [];
    const color = graph.map(() => 0);
    const work = []; // Recursive call stack or FIFO queue.
    let conflict = null;
    function record(line, title, note, u, v) {
      const outer = ['seed', 'queue', 'start', 'skip'].includes(line);
      frames.push({line, title, note, sourceKeys: [key(line)],
        state: {color: [...color], work: [...work], u, v, outer, conflict}});
    }

    // Check the existing endpoints before assigning a color, as in the Python.
    function visitNeighbors(u) {
      for (const v of graph[u]) {
        record('neighbors', '检查边 ' + u + '–' + v,
          'u = ' + u + '，v = ' + v + '。节点 ' + u + ' 属于组 ' + color[u] + '，所以它的邻居必须属于组 ' + (-color[u]) + '。', u, v);
        if (color[v] === color[u]) {
          conflict = [u, v];
          const shared = graph[u].find(id => graph[v].includes(id));
          record('conflict', '发现同色边 ' + u + '–' + v,
            'color[' + u + '] 和 color[' + v + '] 都是 ' + color[u] + '。' +
            (shared === undefined ? '这条边的两端同组，分组失败。' :
              '两点都与 ' + shared + ' 相邻，必须同组。但边 ' + u + '–' + v + ' 又要求它们异组。'), u, v);
          if (recursive) record('reject', 'dfs(' + u + ') 返回 False',
            '边 ' + u + '–' + v + ' 不满足条件。停止访问其他邻居，把失败结果交给调用者。', u, v);
          return false;
        }
        if (color[v] !== 0) {
          record('new', '已在对面，继续检查',
            '节点 ' + v + ' 已有颜色 ' + color[v] + '，和 ' + u + ' 异组。保留它的颜色，也不用再' +
            (recursive ? '递归。' : '入队。'), u, v);
          continue;
        }
        record('new', '邻居 ' + v + ' 尚未分组',
          'color[' + v + '] 是 0。第一次遇到这个邻居，它的组别由当前节点决定。', u, v);
        color[v] = -color[u];
        record('paint', '给节点 ' + v + ' 染色',
          'color[' + u + '] = ' + color[u] + '，取相反数得到 ' + color[v] + '。先写入 color[' + v + ']，再' +
          (recursive ? '进入下一层。' : '把它放到队尾。'), u, v);
        if (recursive) {
          record('call', '准备调用 dfs(' + v + ')', '暂停 dfs(' + u + ')。先检查从 ' + v + ' 出发的分支。', u, v);
          if (!dfs(v)) {
            record('propagate', '向上一层返回 False',
              'dfs(' + v + ') 已发现冲突，dfs(' + u + ') 也必须返回 False。', u, v);
            return false;
          }
        } else {
          work.push(v);
          record('push', '节点 ' + v + ' 入队', '把 ' + v + ' 加到队尾。现在继续检查 ' + u + ' 的其他邻居。', u, v);
        }
      }
      return true;
    }

    function dfs(u) {
      work.push(u);
      record('visit', '进入 dfs(' + u + ')', '当前节点的颜色为 ' + color[u] + '，有 ' + graph[u].length + ' 个邻居。', u);
      const ok = visitNeighbors(u);
      if (ok) record('done', 'dfs(' + u + ') 返回 True',
        graph[u].length ? '当前调用要检查的边和分支都已通过，返回上一层。' : '孤立节点没有邻居，循环直接结束。', u);
      work.pop();
      return ok;
    }

    function bfs(start) {
      work.push(start);
      record('queue', '起点 ' + start + ' 入队', '新队列里只有节点 ' + start + '，它同时是队首和队尾。', start);
      while (work.length) {
        const u = work.shift();
        record('pop', '从队首取出 ' + u, 'u = ' + u + '，graph[' + u + '] = [' + graph[u].join(', ') + ']。' +
          (graph[u].length ? '接下来逐个检查这些邻居。' : '这是孤立节点，没有邻居需要检查。'), u);
        if (!visitNeighbors(u)) return false;
      }
      record('loop', '当前分量检查完毕', '从 ' + start + ' 出发能走到的节点都已检查。回到外层循环，看看还有没有未分组的节点。');
      return true;
    }

    record('init', '初始化 color', '共有 ' + graph.length + ' 个节点。每个位置初始都是 0，表示还没有分组。');
    for (let start = 0; start < graph.length; start++) {
      if (color[start] !== 0) {
        record('skip', '跳过起点 ' + start, 'color[' + start + '] = ' + color[start] + '。此前的遍历已覆盖这个节点，不再启动新搜索。', start);
        continue;
      }
      color[start] = 1;
      record('seed', '从节点 ' + start + ' 开始新分量',
        '节点 ' + start + ' 尚未被之前的搜索覆盖。这个分量的第一种颜色可以任选，这里选 1。', start);
      if (recursive) record('start', '从 ' + start + ' 启动 DFS', '检查从 ' + start + ' 能到达的所有节点。', start);
      if (!(recursive ? dfs(start) : bfs(start))) {
        const [a, b] = conflict;
        record('stop', '无法二分，返回 False',
          '节点 ' + a + ' 和 ' + b + ' 相邻且同组。即使交换整个分量的颜色，这两个端点仍然同组。',
          recursive ? undefined : a, recursive ? undefined : b);
        break;
      }
    }
    if (!conflict) record('answer', '可以二分，返回 True',
      '所有分量都已检查。组 1 有 {' + graph.map((_, i) => i).filter(i => color[i] === 1).join(', ') +
      '}，组 -1 有 {' + graph.map((_, i) => i).filter(i => color[i] === -1).join(', ') + '}。每条边都连接不同的组。');

    const opening = {
      title: '面试思路', expression: method.toUpperCase() + ' + Two-coloring',
      note: 'I’ll use ' + method.toUpperCase() + ' to color each connected component. I’ll give every new neighbor the opposite color. If an edge ever joins two nodes of the same color, the graph can’t be bipartite.',
      sourceKeys: [key('def')], state: frames[0].state, part: 0
    };
    const blocks = Array.from(find('[data-program="' + method + '"]').children);
    const parts = [];
    for (const line of blocks) {
      if (line.classList.contains('plan')) parts.push([]);
      else if (parts.length) parts.at(-1).push(line.dataset.sourceKey);
    }
    const steps = plans[method].map(({title, at, note}, index) => {
      const sample = frames.find(frame => frame.line === at) || frames.at(-1);
      const finish = recursive ? '内部的 True 只代表当前调用成功。' : '队列清空只代表当前分量检查完毕。';
      return {
        title: 'Part ' + (index + 1) + ' · ' + title, part: index + 1,
        state: sample.state, expression: statements.get(key(at)), sourceKeys: parts[index],
        note: note || finish + (conflict ? '这个例子会因同色边提前返回 False，走不到最后一行。' : '只有外层循环走完，才可以返回 True。')
      };
    });
    return [opening, ...steps, ...frames];
  }

  function item(tag, attributes, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function draw({u, v, outer, color, conflict}, {graph, points}) {
    const svg = find('[data-graph]');
    const labels = ['未分组', '组 1', '组 -1'];
    const summary = color.map((c, i) => i + ' ' + labels[c === -1 ? 2 : c]);
    const edges = [];
    const description = item('desc', {id: 'graph-desc'});
    svg.replaceChildren(item('title', {id: 'graph-title'}, '无向图的两组节点'), description);
    for (const [a, neighbors] of graph.entries()) {
      for (const b of neighbors) {
        if (b < a) continue;
        edges.push(a + '–' + b);
        const [x1, y1] = points[a], [x2, y2] = points[b];
        const bad = conflict?.includes(a) && conflict.includes(b);
        const active = (a === u && b === v) || (a === v && b === u);
        const group = item('g', {class: 'edge' + (bad ? ' conflict' : active ? ' active' : '')});
        group.append(item('line', {x1, x2, y1, y2}));
        if (bad) {
          const x = (x1 + x2) / 2, y = (y1 + y2) / 2;
          group.append(item('circle', {cx:x, cy:y, r:13}), item('text', {x, y}, '×'));
        }
        svg.append(group);
      }
    }
    points.forEach(([x,y], i) => {
      const hot = i === u || i === v;
      const group = item('g', {transform:'translate(' + x + ' ' + y + ')', class:'vertex', 'data-color':color[i]});
      group.append(item('circle', {r:22}), item('text', {x:0, y:color[i] ? -7 : 0}, i));
      if (color[i]) group.append(item('text', {class:'sign', x:0, y:10}, color[i] === 1 ? '+1' : '−1'));
      if (hot) {
        group.append(item('circle', {r:26, class:'ring'}));
        group.append(item('text', {class:'variable', x:0, y:y < 100 ? -38 : 38}, outer ? 'start' : i === v ? 'v' : 'u'));
      }
      svg.append(group);
    });
    description.textContent = '边 ' + edges.join('、') + '。' + summary.join('，') +
      (conflict ? '。冲突边 ' + conflict.join('–') : '');
  }

  function render({frame, state}) {
    const {color, work, u, v} = state;
    const method = methods.value;
    const data = examples[example.value];
    const writing = frame.part !== undefined;
    draw(state, data);
    find('[data-phase]').textContent = (writing ? '' : method.toUpperCase() + ' · ') + frame.title;
    const cells = (selector, values) => {
      const row = find(selector);
      row.replaceChildren(...values.map((value, i) => {
        const cell = document.createElement('span');
        cell.textContent = value;
        if (i === u || i === v) cell.className = 'current';
        if (selector === '[data-colors]') cell.dataset.color = value;
        return cell;
      }));
    };
    cells('[data-indices]', color.map((_, i) => i));
    cells('[data-colors]', color);
    const isInput = frame.part === 0;
    find('[data-work-label]').textContent = isInput ? 'graph' : method === 'bfs' ? 'queue' : '调用栈';
    find('[data-work]').textContent = isInput ? JSON.stringify(data.graph) :
      !work.length ? '空' : method === 'bfs' ? '队首  [ ' + work.join(', ') + ' ]  队尾' : work.map(id => 'dfs(' + id + ')').join(' → ');
    find('[data-expression]').textContent = frame.expression || statements.get(frame.sourceKeys[0]);
    find('[data-explanation]').textContent = frame.note;
    find('[data-explanation]').lang = isInput ? 'en' : 'zh-CN';
    run.textContent = writing ? '直接运行' : '回到思路';
    find('[data-code-panel] h2').textContent = isInput ? '五步计划' :
      writing && frame.part < plans[method].length ? '分步写代码' : '完整 Python 代码';
    let block = 0;
    for (const line of find('[data-program="' + method + '"]').children) {
      const comment = line.classList.contains('plan');
      if (comment) block++;
      line.hidden = writing && block > frame.part && !comment;
    }
  }

  const trace = window.AlgorithmVisualCore.createTrace({
    root, onRender: render, cloneState: state => state,
    formatStepOption: (frame, index) => (index + 1) + '. ' + frame.title
  });
  function install(method, selected, initialStep) {
    example.value = Object.hasOwn(examples, selected) ? selected : 'path';
    const url = new URL(location.href);
    url.searchParams.set('example', example.value);
    history.replaceState(history.state, '', url);
    programs.forEach(code => {code.hidden = code.dataset.program !== method;});
    trace.setFrames(buildTrace(method, examples[example.value].graph), {initialStep});
  }
  const methods = window.AlgorithmVisualMethods.create({
    root, defaultMethod:'bfs', onChange: method => install(method, example.value)
  });
  const firstRun = () => plans[methods.value].length + 1;
  run.addEventListener('click', () => trace.showStep(trace.frame.part === undefined ? 0 : firstRun()));
  example.addEventListener('change', () => install(methods.value, example.value, Math.min(trace.step, firstRun())));
  install(methods.value, new URLSearchParams(location.search).get('example'));
})();
