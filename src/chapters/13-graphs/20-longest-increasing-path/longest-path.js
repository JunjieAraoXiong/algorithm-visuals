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
    fork: {matrix: [[1, 4, 5], [2, 3, 3]], start: 0},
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
    const frames = [], stack = [], locals = [], history = [];
    const memo = cells.map(() => null);
    const paths = [];
    let result = null;
    let longest = [];
    function record(key, title, note, cell, path = stack, details = {}) {
      const local = locals.at(-1);
      const best = local?.best ?? null;
      const call = local?.call;
      if (call) call.best = best;
      const status = key === 'cached' ? 'hit' : key === 'return' ? 'return' :
        key === 'save' ? 'write' : key === 'answer' ? 'done' : 'active';
      const state = {
        cell, best, result, status, memo: memo.slice(), stack: stack.slice(), path: path.slice(),
        locals: locals.map(({call, ...variables}) => variables),
        history: history.map(entry => ({...entry})), ...details
      };
      frames.push({key, title, note, sourceKeys: [key], state});
    }

    function dfs(cell) {
      const {id, r, c, label, value} = cell;
      const parent = locals.at(-1)?.call;
      if (parent) parent.status = 'waiting';
      const call = {cell, parent: parent?.cell ?? null, status: 'active', length: null, best: null};
      history.push(call);
      const local = {call, r, c, value, best: null, dr: null, dc: null, nr: null, nc: null};
      locals.push(local);
      stack.push(cell);
      function leave(length) {
        locals.pop();
        stack.pop();
        if (parent) parent.status = 'active';
        return length;
      }
      const cached = memo[id] !== null;
      record('known', (cached ? '再查 ' : '进入 dfs') + label,
        cached ? '这个坐标已有完整答案，下一行直接读出长度。' :
          '字典里还没有这个坐标。从数值 ' + value + ' 出发能走多远，需要这次调用来计算。',
        cell, stack, {evaluation: [label + ' in memo', cached ? 'True' : 'False']});
      if (cached) {
        call.status = 'hit';
        call.length = memo[id];
        record('cached', '命中 memo[' + label + ']，返回 ' + memo[id],
          '格子里的数值是 ' + value + '，缓存的路径长度是 ' + memo[id] + '。从同一格出发，后续选择相同，不用再展开。',
          cell, paths[id], {evaluation: ['return memo[' + label + ']', 'return ' + memo[id]]});
        return leave(memo[id]);
      }
      local.best = 1;
      let path = [cell];
      record('single', '先算上起点 ' + label,
        parent ? '新调用有自己的 best = 1。上一层暂停，仍保留 best = ' + parent.best + '。' :
          '即使没有更大的邻格，也能走当前这一格。每层的 best 都从 1 开始。', cell);

      for (const [dr, dc, name] of directions) {
        const nr = r + dr, nc = c + dc;
        Object.assign(local, {dr, dc, nr, nc});
        const outsideRow = nr < 0 || nr >= rows;
        const outsideCol = nc < 0 || nc >= cols;
        if (outsideRow || outsideCol) {
          const check = outsideRow ? '0 <= ' + nr + ' < ' + rows : '0 <= ' + nc + ' < ' + cols;
          record(outsideRow ? 'in-row' : 'in-col', label + ' 向' + name + '越界',
            label + ' 加上 ' + pos(dr, dc) + ' 得到 ' + pos(nr, nc) + '。' +
            (outsideRow ? '行' : '列') + '下标越界，跳过这次访问。', cell, stack,
            {blocked: true, evaluation: [check, 'False']});
          continue;
        }
        const neighbor = cells[nr * cols + nc];
        const valid = neighbor.value > value;
        const equal = neighbor.value === value;
        const evaluation = ['0 ≤ ' + nr + ' < ' + rows + ' ✓', '0 ≤ ' + nc + ' < ' + cols + ' ✓',
          neighbor.value + ' > ' + value, valid ? 'True' : 'False'];
        const reason = equal ? '相等的格子之间没有边。若允许相等，就能在两格之间来回走，形成环。' :
          valid ? '只从小数指向大数。每步都变大，沿箭头无法回到原点，因此不需要 visited。' :
            '向' + name + '会从 ' + value + ' 降到 ' + neighbor.value + '。有向边指向当前格，不能逆向走。';
        record('larger', label + ' 向' + name + (valid ? '可走' : equal ? '相等，跳过' : '变小，跳过'),
          reason, cell, valid ? [...stack, neighbor] : stack, {neighbor, evaluation, blocked: !valid, equal});
        frames.at(-1).sourceKeys = ['in-row', 'in-col', 'larger'];
        if (!valid) continue;
        const before = local.best;
        const previousPath = path;
        const length = dfs(neighbor);
        if (1 + length > before) path = [cell, ...paths[neighbor.id]];
        local.best = Math.max(before, 1 + length);
        const returned = {r: nr, c: nc, length};
        record('extend', '回到 ' + label + '，best = ' + local.best,
          '把当前格加到返回的 ' + length + ' 格前面。' + (local.best === before ?
            '这条分支没有更长，保留原来的 ' + before + '。' : '这一层从 ' + before + ' 更新到 ' + local.best + '。'),
          cell, path, {neighbor, before, previousPath, returned, evaluation: [
            'max(' + before + ', 1 + dfs' + neighbor.label + ')', 'max(' + before + ', 1 + ' + length + ')',
            'max(' + before + ', ' + (1 + length) + ')', 'best = ' + local.best
          ]});
      }
      const best = local.best;
      memo[id] = best;
      paths[id] = path;
      call.length = best;
      record('save', '写入 memo[' + label + '] = ' + best,
        '四个方向都已检查。' + (best === 1 ? '没有更大的邻格，只能走当前这一格。' :
          '从 ' + label + ' 出发的最长路径是 ' + values(path) + '。') + '缓存长度 ' + best + '。', cell, path,
        {evaluation: ['memo[' + label + '] = ' + best]});
      call.status = 'done';
      record('return', 'dfs' + label + ' 返回 ' + best,
        parent ? '回到 ' + parent.cell.label + ' 后，上一层会把自己加上，再与自己的 best 比较。' :
          start ? '单独调用结束。' + values(path) + ' 共 ' + best + ' 格，其他起点没有逐个尝试。' :
            '把长度 ' + best + ' 交给外层循环，与当前的 result = ' + result + ' 比较。', cell, path,
        {evaluation: ['return ' + best]});
      return leave(best);
    }

    if (start) {
      dfs(start);
      frames[0].note = '单独从 ' + start.label + ' 出发，memo 为空。这里只运行 dfs，不进入外层循环。';
      return frames;
    }
    result = 0;
    record('init', '初始化 memo 和 result', '字典起初为空，点号表示还没有缓存。按行尝试每个起点，result 从 0 开始。');
    for (const cell of cells) {
      const length = dfs(cell);
      const previous = result;
      if (length > result) longest = paths[cell.id];
      result = Math.max(result, length);
      record('update', '比较起点 ' + cell.label + '，result = ' + result,
        '从 ' + cell.label + ' 出发最多走 ' + length + ' 格。' +
        (result > previous ? '它比之前的路径更长，更新全局记录。' : '全局最长长度保持不变。'), cell, paths[cell.id],
        {returned: {r: cell.r, c: cell.c, length}, evaluation: [
          'max(' + previous + ', dfs' + cell.label + ')', 'max(' + previous + ', ' + length + ')', 'result = ' + result
        ]});
    }
    record('answer', '返回最长长度 ' + result,
      '比较完全部 ' + cells.length + ' 个起点。' + values(longest) + ' 共 ' + result +
      ' 格。代码只返回长度，箭头标出其中一条最长路径。', longest[0], longest, {evaluation: ['return ' + result]});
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
    board.style.setProperty('--rows', cells.length / columns);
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

  // Pick milestones from the real trace so both modes agree on the answers.
  function concepts(frames) {
    const pick = (key, test = () => true) => frames.find(f => f.key === key && test(f.state));
    const selected = new Map();
    function include(frame, title, note, view) {
      if (frame) selected.set(frame, {...frame, title, note: note || frame.note, view});
    }
    include(frames[0], '每个格子都是一个起点',
      'dfs(r, c) 返回从这格出发能经过的最多格数，包含自己。最后取所有起点的最大值。', 'matrix');
    include(pick('known'), '先用坐标查找答案', '同一个格子的后续选择固定。第一次到达时要算出答案，以后再来只需查表。', 'matrix');
    include(pick('single'), '只走一格也有长度 1',
      '把当前格算进去。若四周都不能走，1 就是这一层的答案。', 'matrix');
    include(pick('larger', s => !s.blocked), '小数指向大数，形成 DAG',
      '每个箭头都让数值变大，走下去就不可能绕回原点。单条路径上无需 visited。', 'graph');
    include(pick('larger', s => s.equal), '相等的邻格没有边', null, 'graph');
    include(pick('save'), '首次写入 memo', null, 'dfs');
    const hit = pick('cached', s => s.stack.length > 1);
    include(hit, '再次到达，命中缓存', null, 'dfs');
    const extensions = frames.filter(f => f.key === 'extend');
    const comparison = extensions.findLast(f => f.state.before > 1 && f.state.stack.length === 1) || extensions.at(-1);
    include(comparison, '比较分支，保留更长的路径', null, 'dfs');
    include(frames.findLast(f => f.key === 'update' && f.state.result === frames.at(-1).state.result),
      '比较起点，保留全局最大值', null, 'matrix');
    include(frames.at(-1), '返回最长路径的长度', null, 'matrix');
    return frames.filter(frame => selected.has(frame)).map(frame => selected.get(frame));
  }

  function questionFor(frame) {
    const {key, state} = frame;
    if (frame.part !== undefined) return;
    if (key === 'extend') {
      const {before, neighbor, returned, best} = state;
      const options = [...new Set([before, returned.length, best, 1 + returned.length, 1, 2, 3, 4])];
      return {prompt: '当前 best = ' + before + '，dfs' + neighbor.label + ' 返回 ' + returned.length +
        '。这一层的 best 会是多少？', choices: options.slice(0, 4).sort((a, b) => a - b), correct: best};
    }
    if (key === 'larger' && state.equal) {
      return {prompt: '相邻两格都是 ' + state.cell.value + '。把 > 改成 >= 会怎样？',
        choices: ['仍然无环', '可以来回走成环'], correct: '可以来回走成环'};
    }
    if (mode === 'concept' && key === 'larger' && !state.blocked) {
      return {prompt: '为什么沿这条边搜索不需要 visited？',
        choices: ['路径上的值严格递增', '矩阵里的值都不同'], correct: '路径上的值严格递增'};
    }
    if (mode === 'concept' && key === 'known') {
      return {prompt: '两个数值相同的格子，应该用什么作为 memo 的键？',
        choices: ['数值', '坐标'], correct: '坐标', reason: '数值相同的格子可以有不同邻居，能走的长度也可能不同。'};
    }
    if (key === 'answer') {
      return {prompt: '哪个性质保证总时间是 O(mn)？', choices: ['每格只展开一次', '矩阵是正方形'], correct: '每格只展开一次',
        reason: '多个起点可以调用同一格，但只展开一次，每次展开最多查四个方向。'};
    }
  }

  let answered = new Map();
  const predict = find('[data-predict]');
  function ask(frame, question) {
    const box = find('[data-quiz]');
    const reveal = find('[data-reveal]');
    box.hidden = !question;
    if (!question) return;
    function respond(value) {
      const feedback = value === undefined ? '答案是 ' + question.correct + '。' :
        value === question.correct ? '答对了。' : '你选了 ' + value + '，正确答案是 ' + question.correct + '。';
      answered.set(frame, feedback + (question.reason || frame.note));
      trace.render();
      find('.trace-scene').focus({preventScroll: true});
    }
    find('[data-choices]').replaceChildren(...question.choices.map(choice => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.choice = String(choice);
      button.textContent = choice;
      button.addEventListener('click', () => respond(choice));
      return button;
    }));
    reveal.onclick = () => respond();
  }

  function beforeAnswer(frame, state) {
    if (frame.key === 'extend') {
      const locals = state.locals.map((item, index) =>
        index === state.locals.length - 1 ? {...item, best: state.before} : item);
      const history = state.history.map(item => item.status === 'active' ? {...item, best: state.before} : item);
      return {...state, locals, history, path: state.previousPath, best: state.before, returned: null};
    }
    if (frame.key === 'larger') return {...state, blocked: false, neighbor: null};
    return state;
  }

  let matrixNodes, memoNodes, cells, start;
  const params = new URLSearchParams(location.search);
  predict.checked = params.get('predict') === '1';
  const views = ['matrix', 'graph', 'dfs'];
  let selectedView = views.includes(params.get('view')) ? params.get('view') : null;
  let mode = params.get('mode') === 'concept' ? 'concept' : 'execution';

  function setParam(name, value) {
    const url = new URL(location.href);
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
    history.replaceState(history.state, '', url);
  }

  function paint(state, view) {
    const {cell, neighbor, memo, path, blocked, status, history} = state;
    find('.boards').hidden = view === 'dfs';
    find('.tree-panel').hidden = view !== 'dfs';
    find('[data-dag]').toggleAttribute('hidden', view !== 'graph');
    find('[data-matrix]').hidden = view !== 'matrix';
    find('[data-caption]').textContent = view === 'graph' ? 'DAG · 从小到大' : 'matrix · 格子数值';
    for (const button of root.querySelectorAll('[data-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    }
    for (const button of root.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    if (view === 'graph') window.renderPathDag(find('[data-dag]'), cells, state);
    if (view === 'dfs') {
      window.renderPathCalls(find('[data-call-tree]'), history, cells, status === 'hit' ? history.at(-1) : null);
      find('[data-tree-caption]').textContent = history.length ?
        '实线表示首次调用，虚线表示复用缓存。' : '从第一个起点开始，保留每条已探索的分支。';
    }
    for (const point of cells) {
      const id = point.id;
      const node = matrixNodes[id], entry = memoNodes[id];
      const index = path.indexOf(point);
      const next = index < 0 ? null : path[index + 1];
      const active = status === 'hit' ? ' reused' : ['done','write','return'].includes(status) ? ' complete' : ' executing';
      const kind = point === cell ? ' current' + active : point === neighbor ? (blocked ? ' rejected' : ' neighbor') : '';
      node.className = 'tile' + (index >= 0 ? ' route' : '') + kind;
      if (next) node.dataset.toward = next.r > point.r ? 'down' : next.r < point.r ? 'up' :
        next.c > point.c ? 'right' : 'left';
      else delete node.dataset.toward;
      entry.textContent = memo[id] ?? '·';
      entry.className = 'tile' + (memo[id] === null ? ' empty' : ' stored') + kind;
      entry.setAttribute('aria-label', 'memo[' + point.label + '] ' + (memo[id] ?? '尚未计算'));
    }
  }

  function render({frame, state}) {
    const writing = frame.part !== undefined;
    const preview = frame.part === 0;
    const final = preview || frame.key === 'answer';
    const question = predict.checked && !answered.has(frame) ? questionFor(frame) : null;
    if (question) state = beforeAnswer(frame, state);
    const {cell, best, result, stack, path} = state;
    const view = selectedView || frame.view || 'matrix';
    const runtime = !writing && mode === 'execution' && !final;
    root.dataset.runtime = String(runtime);
    paint(state, view);
    find('[data-phase]').textContent = question ? '先预测，再执行' : (start ? '单格 · ' : '') + frame.title;
    find('[data-path-label]').textContent = final ? '最长路径' : frame.key === 'cached' ? '对应路径' :
      ['extend', 'save', 'return', 'update'].includes(frame.key) ? '起点路径' : '当前路径';
    find('[data-path]').textContent = values(path) || '—';
    find('[data-stack-label]').textContent = preview ? '起点' : '调用栈';
    find('[data-stack]').textContent = preview ? cell.label + (view === 'matrix' ? ' · 点击左图任意格单独运行 DFS' : '') :
      stack.length ? stack.map(item => item.label).join(' → ') : '空';
    find('[data-best]').textContent = best ?? '—';
    find('[data-result]').textContent = result ?? '—';
    const frames = find('[data-dfs-frames]');
    frames.hidden = !runtime;
    if (runtime) window.AlgorithmDfsFrames.render(frames, {
      frames: state.locals, result, standalone: !!start, returned: state.returned, status: state.status
    });
    else frames.replaceChildren();
    const operation = find('.operation');
    operation.dataset.event = state.blocked ? 'blocked' : state.status;
    find('[data-expression]').textContent = frame.expression || statements.get(frame.key).replace(/^and /, '');
    window.AlgorithmExpression.render(find('[data-evaluation]'), question || writing ? [] : state.evaluation);
    find('[data-explanation]').textContent = question?.prompt || answered.get(frame) || frame.note;
    find('[data-explanation]').lang = preview ? 'en' : 'zh-CN';
    ask(frame, question);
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
    formatStepOption: (frame, index) => {
      let name = frame.title;
      if (mode === 'execution' && frame.part === undefined && frame.key === 'extend') {
        name = '比较 ' + frame.state.cell.label + ' 经 ' + frame.state.neighbor.label + ' 的分支';
      }
      return String(index + 1).padStart(2, '0') + '. ' + name;
    }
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
    if (start || compareId !== undefined) mode = 'execution';
    const sample = cells[data.start];
    setParam('example', example.value);
    setParam('start', start && start.r + '-' + start.c);
    setParam('mode', mode === 'concept' ? mode : null);
    setParam('view', selectedView);
    focus.textContent = start ? '对比完整运行' : '单看 dfs' + sample.label;
    const frames = execute(cells, cols, start);
    const steps = start ? frames : mode === 'concept' ? concepts(frames) : lesson(frames, sample);
    if (compareId !== undefined) {
      initialStep = steps.findIndex(f => f.part === undefined && f.state.stack.length === 1 &&
        f.state.cell.id === compareId && f.key === 'known');
    }
    answered = new Map();
    trace.setFrames(steps, {initialStep});
  }

  run.addEventListener('click', () => {
    if (start || mode === 'concept') {
      mode = 'execution';
      selectedView = null;
      install(example.value, null, 0);
    } else trace.showStep(trace.frame.part === undefined ? 0 : trace.frames.findIndex(f => f.part === undefined));
  });
  focus.addEventListener('click', () => {
    if (start) install(example.value, null, 0, start.id);
    else install(example.value, examples[example.value].start, 0);
  });
  for (const button of root.querySelectorAll('[data-view]')) {
    button.addEventListener('click', () => {
      selectedView = button.dataset.view;
      setParam('view', selectedView);
      trace.render();
    });
  }
  for (const button of root.querySelectorAll('[data-mode]')) {
    button.addEventListener('click', () => {
      if (mode === button.dataset.mode && !start) return;
      mode = button.dataset.mode;
      selectedView = null;
      install(example.value, null, 0);
    });
  }
  // A learner stepping with the keyboard can reveal the substitution before advancing.
  function revealFirst(event) {
    if (find('[data-quiz]').hidden || event.target.closest('select, input, [data-code-scroll]')) return;
    event.preventDefault();
    event.stopPropagation();
    find('[data-reveal]').click();
  }
  find('[data-action="next"]').addEventListener('click', revealFirst, {capture: true});
  root.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' && !event.altKey && !event.metaKey && !event.ctrlKey) revealFirst(event);
  }, {capture: true});
  predict.addEventListener('change', () => {
    setParam('predict', predict.checked ? '1' : null);
    answered.clear();
    trace.render();
  });
  example.addEventListener('change', () => install(example.value, null, trace.frame.part ?? 0));
  for (const button of document.querySelectorAll('[data-compare]')) {
    button.addEventListener('click', () => {
      const target = button.dataset.compare;
      const id = examples.classic.start;
      mode = 'execution';
      selectedView = target === 'edges' ? 'graph' : target === 'reuse' ? 'dfs' : null;
      if (target === 'fresh') install('classic', id, 0);
      else if (target === 'scan') install('classic', null, 0, id);
      else {
        install('fork', null, 0);
        trace.showStep(trace.frames.findIndex(f => f.part === undefined &&
          (target === 'edges' ? f.state.equal : f.key === 'cached')));
      }
      find('.trace-scene').focus({preventScroll: true});
      root.scrollIntoView({block: 'start'});
    });
  }
  const selected = params.get('example');
  const input = Object.hasOwn(examples, selected) ? examples[selected] : examples.classic;
  const selectedCell = cellsFor(input.matrix).find(cell => cell.r + '-' + cell.c === params.get('start'));
  install(selected, selectedCell?.id);
})();
