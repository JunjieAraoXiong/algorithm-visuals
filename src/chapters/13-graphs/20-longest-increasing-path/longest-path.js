(() => {
  'use strict';
  const root = document.querySelector('[data-learning-layout]');
  const find = selector => root.querySelector(selector);
  const example = find('[data-example]');
  const run = find('[data-run]');
  const focus = find('[data-focus]');
  const program = Array.from(find('[data-program]').children);
  const statements = new Map(program.map(line => [line.dataset.sourceKey, line.textContent.trim()]));
  const examples = {
    classic: {matrix: [[9, 9, 4], [6, 6, 8], [2, 1, 1]], start: 7},
    diamond: {matrix: [[1, 2], [2, 3]], start: 0},
    equal: {matrix: [[7, 7], [7, 7]], start: 0},
    single: {matrix: [[5]], start: 0}
  };
  const directions = [[1, 0, '下'], [-1, 0, '上'], [0, 1, '右'], [0, -1, '左']];
  const pos = (r, c) => '(' + r + ', ' + c + ')';
  const values = path => path.map(cell => cell.value).join(' → ');

  function cellsFor(matrix) {
    return matrix.flatMap((row, r) => row.map((value, c) => ({
      id: r * row.length + c, r, c, value, label: pos(r, c)
    })));
  }

  // Replay the Python in source order. The paths are drawing data only.
  // The Python memo stores one integer per coordinate.
  function execute(cells, cols, start) {
    const rows = cells.length / cols;
    const frames = [];
    const stack = [];
    const memo = cells.map(() => null);
    const paths = [];
    let result = null;
    let longest = [];
    function record(key, title, note, cell, best, path = stack, neighbor = null) {
      frames.push({
        key, title, note, sourceKeys: [key],
        state: {cell, best, result, neighbor, memo: memo.slice(), stack: stack.slice(), path: path.slice()}
      });
    }

    function dfs(cell) {
      const {id, r, c, label, value} = cell;
      stack.push(cell);
      if (memo[id] !== null) {
        record('cached', '命中 memo[' + label + ']，返回 ' + memo[id],
          '格子里的值是 ' + value + '。从这里出发的最长长度已经算过，直接返回 ' + memo[id] +
          '，跳过下面四个方向的搜索。', cell, null, paths[id]);
        stack.pop();
        return memo[id];
      }
      record('known', '进入 dfs' + label,
        'memo 里还没有 ' + label + '。需要算出从数值 ' + value + ' 这格出发，最多能走多少格。', cell);
      let best = 1;
      let path = [cell];
      record('single', '先算上起点 ' + label,
        '这一层的 best 从 1 开始。即使没有更大的邻格，也能走当前这一格。', cell, best);

      // Consecutive rejected directions share a frame. Never skip a recursive call.
      let skipped = [];
      function showSkipped() {
        if (!skipped.length) return;
        const last = skipped.at(-1);
        const note = skipped.map(item => item.reason).join('，') + '。保留 best = ' + best + '。';
        record(last.key, '跳过方向 · ' + skipped.map(item => item.name).join('、'), note, cell, best, stack, last.neighbor);
        const keys = new Set(skipped.map(item => item.key));
        frames.at(-1).sourceKeys = [...keys];
        skipped = [];
      }
      for (const [dr, dc, name] of directions) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
          const key = nr < 0 || nr >= rows ? 'in-row' : 'in-col';
          skipped.push({name, key, reason: name + '方 ' + pos(nr, nc) + ' 越界'});
          continue;
        }
        const neighbor = cells[nr * cols + nc];
        if (neighbor.value <= value) {
          const why = neighbor.value === value ? '同样是 ' + value : neighbor.value + ' 小于 ' + value;
          skipped.push({name, key: 'larger', reason: name + '方 ' + why, neighbor});
          continue;
        }
        showSkipped();
        record('larger', '向' + name + '走到 ' + neighbor.label,
          '从 ' + label + ' 加上方向 ' + pos(dr, dc) + ' 得到 ' + neighbor.label + '。' +
          neighbor.value + ' > ' + value + '，可以继续。', cell, best, [...stack, neighbor], neighbor);
        const length = dfs(neighbor);
        const previous = best;
        if (1 + length > best) path = [cell, ...paths[neighbor.id]];
        best = Math.max(best, 1 + length);
        record('extend', '回到 ' + label + '，best = ' + best,
          'dfs' + neighbor.label + ' 返回 ' + length + '，加上当前这格得到 ' + (1 + length) +
          '。max(' + previous + ', 1 + ' + length + ') = ' + best + (best === previous ? '，保留原来的路径。' : '，更新这一层的最长路径。'),
          cell, best, path, neighbor);
      }
      showSkipped();
      memo[id] = best;
      paths[id] = path;
      record('save', '写入 memo[' + label + '] = ' + best,
        '四个方向都已检查。' + (best === 1 ? '没有更大的邻格，只能走当前这一格。' :
          '从 ' + label + ' 出发的最长路径是 ' + values(path) + '。') + '缓存长度 ' + best + '。', cell, best, path);
      record('return', 'dfs' + label + ' 返回 ' + best,
        stack.length > 1 ? '回到 ' + stack.at(-2).label + ' 后，上一层会把自己加上，再与自己的 best 比较。' :
          start ? '单独调用结束。' + values(path) + ' 共 ' + best + ' 格，其他起点还没有逐个尝试。' :
            '把长度 ' + best + ' 交给外层循环，与当前的 result = ' + result + ' 比较。', cell, best, path);
      stack.pop();
      return best;
    }

    if (start) {
      dfs(start);
      frames[0].note = '单独从 ' + start.label + ' 出发，memo 为空。这里只运行 dfs，不进入外层循环。';
      return frames;
    }
    result = 0;
    record('init', '逐行尝试每个起点', 'result 从 0 开始。右图按坐标排列字典 memo，点号表示这个坐标还没有存入字典。');
    for (const cell of cells) {
      const length = dfs(cell);
      const previous = result;
      if (length > result) longest = paths[cell.id];
      result = Math.max(result, length);
      record('update', '比较起点 ' + cell.label + '，result = ' + result,
        '从 ' + cell.label + ' 出发最多走 ' + length + ' 格。max(' + previous + ', ' + length + ') = ' + result +
        (result > previous ? '，更新全局最长长度。' : '，全局最长长度保持不变。'), cell, null, paths[cell.id]);
    }
    record('answer', '返回最长长度 ' + result,
      '全部 ' + cells.length + ' 个起点都已比较。' + values(longest) + ' 共经过 ' + result +
      ' 个格子。代码只返回长度，箭头标出其中一条最长路径。', longest[0], null, longest);
    return frames;
  }

  // Each part uses an actual snapshot of the chosen example.
  function lesson(frames, start) {
    const finish = frames.at(-1);
    const hit = frames.find(frame => frame.key === 'cached');
    const atStart = frames.filter(frame => frame.state.cell === start);
    const step = key => atStart.findLast(frame => frame.key === key);
    const change = step('extend');
    const parts = [
      ['先查这个坐标的缓存', hit || step('known'), 'known',
        hit ? '例如 memo[' + hit.state.cell.label + '] 已存了长度 ' + hit.state.memo[hit.state.cell.id] +
        '。再次走到这格，直接返回这个长度。相同数值可能出现在不同位置，所以用坐标作键。' :
        '先用坐标查 memo。这个例子没有重复调用，所有起点都需要第一次计算。'],
      ['把当前格算进去', step('single'), 'single',
        'dfs(r, c) 返回从 (r, c) 出发的最长路径长度。只走起点也有 1 格，所以每一层都有自己的 best = 1。'],
      ['只走向严格更大的邻格', change || step('single'), 'extend',
        change ? change.note : '先检查行和列都在界内，再比较数值。这里没有更大的邻格，所以 best 保持 1。'],
      ['四个方向都检查完再缓存', step('save'), 'save',
        '从 ' + start.label + ' 出发最多走 ' + step('save').state.best + ' 格。现在才把最终长度写进 memo，其他调用就可以直接复用。'],
      ['逐行比较所有起点', finish, 'answer',
        'best 只属于当前调用。外层循环用 result 保留所有起点的最大返回值。这个例子最后返回 ' + finish.state.result + '。']
    ];
    const opening = {
      title: '面试思路', part: 0, state: finish.state, sourceKeys: ['def'],
      expression: 'DFS + Memoization · 2D DP',
      note: 'I’ll use DFS to find the longest path starting at each cell. I’ll only move to larger neighbors and cache each length by coordinate. The largest length across all starts is the answer.'
    };
    const blocks = [];
    for (const line of program) {
      if (line.classList.contains('plan')) blocks.push([]);
      else if (blocks.length) blocks.at(-1).push(line.dataset.sourceKey);
    }
    return [opening, ...parts.map(([title, sample, key, note], i) => ({
      title: 'Part ' + (i + 1) + ' · ' + title, part: i + 1,
      state: sample.state, key: sample.key, expression: statements.get(key), sourceKeys: blocks[i], note
    })), ...frames];
  }

  function makeBoard(selector, cells, columns, isMemo) {
    const board = find(selector);
    board.style.setProperty('--size', columns);
    board.replaceChildren();
    function axis(value, row, col) {
      const index = document.createElement('span');
      index.className = row === 1 ? 'axis column-index' : 'axis row-index';
      index.textContent = value;
      index.style.gridArea = row + ' / ' + col;
      index.setAttribute('aria-hidden', 'true');
      board.append(index);
    }
    return cells.map(cell => {
      const {r, c, label, value} = cell;
      if (!r) axis(c, 1, c + 2);
      if (!c) axis(r, r + 2, 1);
      const node = document.createElement(isMemo ? 'span' : 'button');
      node.style.gridArea = (r + 2) + ' / ' + (c + 2);
      if (isMemo) node.dataset.memoCell = label;
      else {
        node.type = 'button';
        node.textContent = value;
        node.title = '单独运行 dfs' + label;
        node.setAttribute('aria-label', label + ' 的值为 ' + value + '，' + node.title);
        node.addEventListener('click', () => install(example.value, cell.id, 0));
      }
      board.append(node);
      return node;
    });
  }

  let matrixNodes, memoNodes, cells, start;
  function paint({cell, neighbor, memo, path}) {
    for (const point of cells) {
      const id = point.id;
      const node = matrixNodes[id], entry = memoNodes[id];
      const index = path.indexOf(point);
      const next = index < 0 ? null : path[index + 1];
      node.className = 'tile' + (index >= 0 ? ' route' : '') +
        (point === cell ? ' current' : point === neighbor ? ' neighbor' : '');
      if (next) node.dataset.toward = next.r > point.r ? 'down' : next.r < point.r ? 'up' :
        next.c > point.c ? 'right' : 'left';
      else delete node.dataset.toward;
      entry.textContent = memo[id] ?? '·';
      entry.className = 'tile' + (memo[id] === null ? ' empty' : '') +
        (point === cell ? ' current' : point === neighbor ? ' neighbor' : '');
      entry.setAttribute('aria-label', 'memo[' + point.label + '] ' + (memo[id] ?? '尚未计算'));
    }
  }

  function render({frame, state}) {
    const {cell, best, result, stack, path} = state;
    const writing = frame.part !== undefined;
    const preview = frame.part === 0;
    const final = preview || frame.key === 'answer';
    paint(state);
    find('[data-phase]').textContent = (start ? '单格 DFS · ' : '') + frame.title;
    find('[data-path-label]').textContent = final ? '最长路径' : frame.key === 'cached' ? '对应路径' :
      ['extend', 'save', 'return', 'update'].includes(frame.key) ? '起点路径' : '当前路径';
    find('[data-path]').textContent = values(path) || '—';
    find('[data-stack-label]').textContent = preview ? '起点' : '调用栈';
    find('[data-stack]').textContent = preview ? cell.label + ' · 点击左图任意格单独运行 DFS' :
      stack.length ? stack.map(item => item.label).join(' → ') : '空';
    find('[data-best]').textContent = best ?? '—';
    find('[data-result]').textContent = result ?? '—';
    find('[data-expression]').textContent = frame.expression || statements.get(frame.key).replace(/^and /, '');
    find('[data-explanation]').textContent = frame.note;
    find('[data-explanation]').lang = preview ? 'en' : 'zh-CN';
    run.textContent = writing ? '直接运行' : '回到思路';
    find('[data-code-panel] h2').textContent = preview ? '五步计划' :
      writing && frame.part < 5 ? '分步写代码' : '完整 Python 代码';
    let part = 0;
    for (const line of program) {
      const plan = line.classList.contains('plan');
      if (plan) part++;
      line.hidden = writing && !plan && part > frame.part;
    }
  }

  const trace = window.AlgorithmVisualCore.createTrace({
    root, onRender: render, cloneState: state => state,
    formatStepOption: (frame, index) => (index + 1) + '. ' + frame.title
  });
  function install(name, id, initialStep, compareId) {
    example.value = Object.hasOwn(examples, name) ? name : 'classic';
    const data = examples[example.value];
    const cols = data.matrix[0].length;
    if (find('[data-matrix]').dataset.boardName !== example.value) {
      cells = cellsFor(data.matrix);
      matrixNodes = makeBoard('[data-matrix]', cells, cols, false);
      memoNodes = makeBoard('[data-memo]', cells, cols, true);
      find('[data-matrix]').dataset.boardName = example.value;
    }
    start = Number.isInteger(id) ? cells[id] : null;
    const sample = cells[data.start];
    const url = new URL(location.href);
    url.searchParams.set('example', example.value);
    if (start) url.searchParams.set('start', start.r + '-' + start.c);
    else url.searchParams.delete('start');
    history.replaceState(history.state, '', url);
    focus.textContent = start ? '对比完整运行' : '单看 dfs' + sample.label;
    const frames = execute(cells, cols, start);
    const steps = start ? frames : lesson(frames, sample);
    if (compareId !== undefined) {
      initialStep = steps.findIndex(f => f.part === undefined && f.state.stack.length === 1 &&
        f.state.cell.id === compareId && (f.key === 'known' || f.key === 'cached'));
    }
    trace.setFrames(steps, {initialStep});
  }

  run.addEventListener('click', () => {
    if (start) install(example.value, null, 0);
    else trace.showStep(trace.frame.part === undefined ? 0 : trace.frames.findIndex(f => f.part === undefined));
  });
  focus.addEventListener('click', () => {
    if (start) install(example.value, null, 0, start.id);
    else install(example.value, examples[example.value].start, 0);
  });
  example.addEventListener('change', () => install(example.value, null, trace.frame.part ?? 0));
  for (const button of document.querySelectorAll('[data-compare]')) {
    button.addEventListener('click', () => {
      const id = examples.classic.start;
      if (button.dataset.compare === 'fresh') install('classic', id, 0);
      else install('classic', null, 0, id);
      find('.trace-scene').focus({preventScroll: true});
      root.scrollIntoView({block: 'start'});
    });
  }
  const params = new URLSearchParams(location.search);
  const selected = params.get('example');
  const input = Object.hasOwn(examples, selected) ? examples[selected] : examples.classic;
  const selectedCell = cellsFor(input.matrix).find(cell => cell.r + '-' + cell.c === params.get('start'));
  install(selected, selectedCell?.id);
})();
