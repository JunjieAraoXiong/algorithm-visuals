/* Specialized diagrams for the graph, tree, and routing traces. Coordinates
   stay fixed through a trace. All changing values come from the saved frame. */
(() => {
  'use strict';

  function numbers(value) {
    return (String(value).match(/\d+/g) || []).map(Number);
  }

  // Stop strokes short of the endpoint labels so an arrowhead stays visible.
  function connect(d, a, b, style, start = 20, end = 22) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    return d.line(a[0] + start * dx / len, a[1] + start * dy / len,
      b[0] - end * dx / len, b[1] - end * dy / len, style);
  }

  function commute(d, frame) {
    const {text, rect, line, circle} = d;
    const roads = frame.rows.slice(1, 4).flatMap(row => row[1]);
    const [mode, steps] = frame.rows[4][1].map(value => numbers(value)[0]);
    const best = numbers(frame.rows[5][1][0]);
    const winner = best[2];
    const routes = [[4, 5, 6, 7], [4, 8, 9, 10, 11, 7], [4, 0, 1, 2]];
    const costs = [[5, 6], [3, 2], [1, 1]];
    const pos = i => [53 + 61 * (i % 4), 58 + 59 * Math.floor(i / 4)];
    const route = mode ? routes[mode - 1] : [];
    const blocked = mode === 3 && frame.line === 'allowed';
    const reject = mode === 1 && frame.line === 'allowed';
    const traveled = reject ? 1 : steps || 0;

    // The grid doubles as a street map. Dashes are the untraveled segments.
    for (let c = 0; c < 4; ++c) text(pos(c)[0], 16, c, 'muted mono', 17);
    for (let r = 0; r < 3; ++r) text(14, pos(4 * r)[1], r, 'muted mono', 17);
    routes.forEach((path, i) => {
      const current = mode === i + 1;
      for (let j = 1; j < path.length; ++j) {
        const done = current && j <= traveled;
        const style = done ? 'active thick arrow' : current ? 'active dash' :
          winner === i + 1 ? 'cool thick' : 'muted dash';
        connect(d, pos(path[j - 1]), pos(path[j]), style, 16, done ? 20 : 16);
      }
    });
    // A rejected neighbour gets the same warm dashed probe as a dead end.
    if (reject) [0, 8].forEach(id => connect(d, pos(4), pos(id), 'warm dash', 20, 19));
    if (blocked) [3, 6].forEach(id => connect(d, pos(2), pos(id), 'warm dash', 20, 19));
    roads.forEach((value, id) => {
      const [x, y] = pos(id);
      const unavailable = (reject && (id === 0 || id === 8)) || (blocked && (id === 3 || id === 6));
      const reached = route.includes(id) && route.indexOf(id) <= traveled;
      const focus = id === route[steps] || (!mode && id === 4);
      const tone = unavailable ? 'warm' : reached || value === 'S' ? 'active' : value === 'D' ? 'cool' : 'plain';
      if (value === 'X') {
        rect(x - 17, y - 17, 34, 34, unavailable ? 'warm' : 'soft', 3);
        line(x - 7, y - 7, x + 7, y + 7, 'warm thick');
        line(x - 7, y + 7, x + 7, y - 7, 'warm thick');
      } else {
        circle(x, y, 16, tone);
        text(x, y + 1, value, (tone === 'plain' ? 'ink' : tone) + ' bold mono', 18);
      }
      if (focus) {
        const cursor = circle(x, y, 21, 'ghost');
        cursor.style.fill = 'none';
        cursor.dataset.motion = 'mode-' + mode;
      }
    });

    // Each segment consumes its own number of minutes on the same scale.
    // The row that holds best is named in the row itself.
    text(292, 16, '方式 · 每步', 'muted', 17, 'start');
    text(504, 16, '票价', 'muted', 17, 'end');
    costs.forEach(([minutes, fare], i) => {
      const id = i + 1, y = 49 + 57 * i;
      const selected = id === mode;
      const tone = selected ? 'active' : winner === id ? 'cool' : 'muted';
      const complete = id === winner || (mode && id < mode && id !== 3);
      const count = selected ? traveled : complete ? routes[i].length - 1 : 0;
      const length = count * minutes * 9;
      circle(305, y, 13, selected ? 'active' : winner === id ? 'cool' : 'plain');
      text(305, y, id, tone + ' mono bold', 17);
      text(327, y, minutes + ' 分钟', 'ink', 17, 'start');
      if (winner === id) text(445, y, 'best', 'cool bold mono', 17, 'end');
      text(498, y, fare, frame.line === 'compare' && i < 2 ? 'warm bold' : 'ink mono', 18, 'end');
      line(293, y + 26, 428, y + 26, 'muted dash');
      if (count) {
        const width = length / count;
        for (let j = 0; j < count; ++j) {
          rect(293 + j * width, y + 20, width - 3, 12, selected ? 'active' : 'cool', 2);
        }
        text(504, y + 26, blocked && selected ? '封路' : '共 ' + count * minutes + ' 分', tone + ' bold', 17, 'end');
      } else if (frame.line === 'answer' && id === 3) {
        text(504, y + 26, '封路', 'warm', 17, 'end');
      }
    });
    line(16, 211, 504, 211, 'muted');
    text(17, 237, reject ? 'S 的邻居不是街道 1' : mode ? '方式 ' + mode + ' · ' + steps + ' 步' : '起点 S → 终点 D', 'ink bold', 17, 'start');
    text(503, 237, 'best = ' + (winner ? '(' + best.join(', ') + ')' : 'None'),
      winner ? 'cool bold mono' : 'muted mono', 17, 'end');
  }

  function fibonacci(d, frame) {
    const {line, text, rect, circle} = d;
    const nodes = [[113, 31], [48, 98], [89, 165], [181, 98], [139, 165], [224, 165], [265, 228]];
    const routes = [[0, 3, 4], [0, 3, 5, 6]];
    // Preorder places every subtree on consecutive labels.
    const subtree = {0: [0, 1, 2, 3, 4, 5, 6], 1: [1, 2], 2: [2], 3: [3, 4, 5, 6], 4: [4], 5: [5, 6], 6: [6]};
    const leftChild = {0: 1, 3: 4, 5: null};
    const moves = frame.rows[0][1].map(v => v.split(' · ')[1].replace('∅', ''));
    const state = frame.rows[1][1][0];
    const preparing = state.startsWith('size');
    const compare = ['keep', 'common', 'result'].includes(frame.line);
    const done = frame.line === 'result';
    const focus = moves[0] === 'RL' && frame.line !== 'local-left' ? 1 : 0;
    const target = routes[focus][moves[focus].length];
    const sizes = numbers(state);
    const order = sizes.length - 1;
    const built = preparing && order >= 2 ? subtree[{2: 1, 3: 3, 4: 0}[order]] : [];

    // A dashed outline groups the subtree whose size or left part is in use.
    function hull(ids, style, label, x, y, anchor = 'middle') {
      const xs = ids.map(i => nodes[i][0]), ys = ids.map(i => nodes[i][1]);
      const left = Math.min(...xs) - 25, top = Math.min(...ys) - 25;
      rect(left, top, Math.max(...xs) - left + 25, Math.max(...ys) - top + 25, style + ' dash', 14).style.fill = 'none';
      text(x, y, label, style === 'active' ? 'active bold' : 'ink', 17, anchor);
    }
    if (built.length) {
      const name = 'T' + '₀₁₂₃₄'[order] + ' = ' + sizes[order];
      if (order === 2) hull(built, 'active', name, 68, 204);
      else hull(built, 'active', name, 284, order === 3 ? 62 : 22, 'end');
    }
    if (frame.line === 'choose' && leftChild[target] != null) {
      const ids = subtree[leftChild[target]];
      const label = 'left = ' + numbers(state)[1];
      if (ids.includes(4)) hull(ids, 'muted', label, 139, 220);
      else hull(ids, 'muted', label, 68, 204);
    }

    for (const [a, b] of frame.graph.edges) {
      let style = 'muted';
      const from = nodes[a], to = nodes[b];
      const upward = done && b === 4;
      if (built.includes(a) && built.includes(b)) style = 'active thick';
      if (b === 3 && moves[0]) style = compare ? 'muted dash' : 'active thick';
      if (b === 4 && moves[0].length === 2) style = 'warm thick';
      if ((b === 5 && moves[1].length >= 2) || (b === 6 && moves[1].length === 3)) style = 'cool thick';
      if (frame.line === 'choose' && frame.graph.active.includes(a) && frame.graph.active.includes(b)) style = 'warm dash';
      connect(d, upward ? to : from, upward ? from : to, style + ' arrow', 17, 20);
      const right = to[0] > from[0];
      const label = upward ? 'U' : right ? 'R' : 'L';
      const color = style.split(' ')[0];
      text((from[0] + to[0]) / 2 + (right ? 17 : -17), (from[1] + to[1]) / 2 - 3,
        label, color + ' bold mono', 17);
    }
    nodes.forEach(([x, y], i) => {
      const special = i === 4 ? 'warm' : i === 6 ? 'cool' : '';
      const tone = special || (compare && i === 3 ? 'active' : 'plain');
      circle(x, y, 17, tone);
      text(x, y, i, (tone === 'plain' ? 'ink' : tone) + ' bold mono', 19);
      if (!preparing && i === (compare ? 3 : target)) {
        const cursor = circle(x, y, 22, 'ghost');
        cursor.style.fill = 'none';
        cursor.dataset.motion = 'route-' + focus;
      }
    });
    text(139, 198, '起点', 'warm bold', 17);
    text(234, 230, '终点', 'cool bold', 17, 'end');
    if (compare) text(215, 95, '祖先', 'active bold', 17, 'start');

    if (preparing) {
      text(309, 30, '各阶子树大小', 'ink bold', 18, 'start');
      for (let i = 0; i <= 4; ++i) {
        const y = 68 + 35 * i, current = sizes.length === i + 1;
        text(312, y, 'T' + '₀₁₂₃₄'[i], current ? 'active bold' : 'muted mono', 18, 'start');
        for (let j = 0; j < sizes[i]; ++j) rect(350 + 16 * j, y - 7, 13, 14, current ? 'active' : 'soft', 2);
        text(494, y, sizes[i] ?? '·', current ? 'active bold' : 'ink mono', 18);
      }
    } else {
      text(309, 30, '从根出发', 'ink bold', 18, 'start');
      moves.forEach((word, i) => {
        const y = 79 + 50 * i;
        const tone = i ? 'cool' : 'warm';
        text(310, y, i ? '到 6' : '到 4', tone + ' bold', 17, 'start');
        Array.from(word).forEach((letter, j) => {
          const x = 375 + 48 * j;
          const shared = compare && !j;
          const color = shared ? 'soft' : !j ? 'active' : tone;
          rect(x - 18, y - 17, 36, 34, color, 5);
          text(x, y, letter, (color === 'soft' ? 'muted' : color) + ' mono bold', 19);
        });
      });
      if (compare && !done) rect(frame.line === 'common' ? 400 : 352, 55, 46, 98, 'ghost', 6).style.fill = 'none';
      if (done) {
        // Each unshared move of a becomes one U; b[i:] is copied as is.
        text(310, 182, '最短路径', 'ink', 17, 'start');
        [['U', 'warm'], ['R', 'cool'], ['R', 'cool']].forEach(([letter, tone], j) => {
          text(318 + 30 * j, 214, letter, tone + ' bold mono', 24, 'start');
        });
        return;
      }
      const [label, left] = numbers(state);
      const textLines = frame.line === 'keep' ? ['共同前缀 R', 'i = 1'] :
        frame.line === 'common' ? ['L ≠ R', '分岔于节点 3'] :
        frame.line === 'choose' ? [state.split(' · ')[0] + '：left = ' + left,
          'label = ' + label + (label <= left ? ' ≤ ' : ' > ') + left + (label <= left ? ' → L' : ' → R')] :
        [state.replace(' · ', '：')];
      textLines.forEach((s, i) => text(310, 182 + i * 29, s, 'ink', 17, 'start'));
    }
  }

  function dependencies(d, frame, index, frames) {
    const {line, text, rect, circle} = d;
    const nodes = [[61,93], [193,60], [193,126], [326,93], [458,60], [458,126]];
    const rounds = [[0], [1, 2], [3], [4, 5]];
    const pending = frame.rows[1][1].map(Number);
    const before = frames[Math.max(0, index - 1)].rows[1][1].map(Number);
    const touched = frame.rows[1][2];
    const [now, next] = frame.rows[2][1].map(numbers);
    const recorded = numbers(frame.rows[3][1][0]);
    const inspect = ['prereq', 'check'].includes(frame.line);
    const finished = frame.line === 'done';
    rounds.forEach((group, i) => {
      const x = nodes[group[0]][0];
      const running = now.includes(group[0]);
      const unique = recorded.includes(group[0]);
      const starting = group.some(id => next.includes(id));
      const outline = running ? 'active' : unique ? 'warm' : starting ? 'cool' : 'ghost';
      rect(x - 46, 28, 92, 130, outline, 13);
      text(x, 14, '第 ' + (i + 1) + ' 轮', running ? 'active bold' : 'muted', 17);
      const label = unique ? '独占' : running ? (group.length > 1 ? '并行' : '就绪') :
        starting ? '下轮' : finished ? '并行' : '';
      if (label) text(x, 174, label, unique ? 'warm bold' : starting ? 'cool bold' : 'ink', 17);
    });

    // Faded dashed edges have already been subtracted from pending. The two
    // arrows into task 3 are released in source order even though their
    // sources run in parallel.
    for (const [a, b] of frame.graph.edges) {
      const wait = b === 3 && a === 1 ? pending[b] === 2 : pending[b] > 0;
      const newlySatisfied = pending[b] < before[b] && frame.graph.active.includes(a);
      const highlighted = inspect && b === 3 && wait;
      const style = newlySatisfied ? 'active thick' : highlighted ? 'warm thick' : wait ? 'edge' : 'muted dash';
      const wire = connect(d, nodes[a], nodes[b], style + ' arrow', 20, 24);
      if (style === 'muted dash') wire.setAttribute('opacity', 0.55);
    }
    nodes.forEach(([x, y], id) => {
      const tone = inspect && id === 3 ? 'warm' : now.includes(id) ? 'active' :
        next.includes(id) ? 'cool' : recorded.includes(id) ? 'warm' : pending[id] ? 'soft' : 'plain';
      circle(x, y, 20, tone);
      text(x, y, id, (['soft', 'plain'].includes(tone) ? 'ink' : tone) + ' bold mono', 20);
    });

    // pending is drawn as the array the code edits, indexed by task.
    line(15, 190, 505, 190, 'muted');
    text(16, 231, 'pending', 'muted mono', 17, 'start');
    pending.forEach((count, id) => {
      const x = 117 + 38 * id;
      const changed = count !== before[id] && index > 0;
      const tone = !touched.includes(id) ? (count ? 'plain' : 'soft') :
        changed || frame.line === 'ready' ? 'active' : inspect ? 'warm' : 'plain';
      text(x, 206, id, 'muted mono', 17);
      rect(x - 16, 217, 32, 29, tone, 4);
      text(x, 232, count, (tone === 'plain' || tone === 'soft' ? (count ? 'ink' : 'muted') : tone) + ' mono bold', 18);
    });
    text(360, 231, 'result', 'muted mono', 17, 'start');
    const result = '[' + recorded.join(', ') + ']';
    if (frame.line === 'record') {
      const width = result.length * 11 + 14;
      rect(511 - width, 216, width, 31, 'ghost', 4).style.fill = 'none';
    }
    text(504, 231, result, recorded.length ? 'warm bold mono' : 'muted mono', 18, 'end');
  }

  function groups(d, frame, index, frames) {
    const {text, rect, line, circle} = d;
    const groupX = [65,195,325,455];
    const members = [[1], [2,3], [4,5,6], [7,8]];
    const positions = [];
    const code = numbers(frame.rows[2][1][0]);
    const leaves = numbers(frame.rows[2][1][1]);
    const degree = frame.rows[1][1];
    const before = frames[Math.max(0, index - 1)].rows[1][1];
    const added = frame.graph.edges.length - 4;
    const completed = frame.line === 'answer';
    const joining = frame.line === 'pop';
    const drawCount = degree[0] === '·';
    // Blue always marks a leaf in the heap; green marks the groups this line uses.
    const heapLine = ['queue', 'push'].includes(frame.line);
    const selected = heapLine ? [] : frame.graph.active;
    members.forEach((ids, i) => {
      const x = groupX[i];
      const chosen = ids.some(id => selected.includes(id));
      const leaf = leaves.includes(i) && !drawCount;
      const tone = completed ? 'ghost' : chosen ? 'active' : leaf ? 'cool' : 'ghost';
      const height = 46 * ids.length + 8;
      rect(x - 34, 100 - height / 2, 68, height, tone, 24);
      text(x, 15, '组 ' + i, chosen && !completed ? 'active bold' : 'ink bold', 17);
      ids.forEach((id, j) => { positions[id] = [x, 100 + 46 * (j - (ids.length - 1) / 2)]; });
      if (completed) return;
      const changed = degree[i] !== before[i] && before[i] !== '·';
      const raised = frame.line === 'extra' && frame.rows[1][2].includes(i);
      const caption = frame.line === 'count' ? ids.length + ' 个节点' :
        drawCount ? '概率 ' + ids.length + '/8' :
        '度数 ' + (changed ? before[i] + '→' : '') + degree[i];
      const style = leaf ? 'cool bold' : degree[i] === '0' ? 'muted' : changed || raised ? 'ink bold' : 'muted';
      text(x, 192, caption, style, 17);
    });
    frame.graph.edges.forEach(([a, b], i) => {
      const current = selected.includes(a) && selected.includes(b);
      const style = i < 4 ? 'edge' : completed || current ? 'active thick' : 'edge thick';
      connect(d, positions[a], positions[b], style, 15, 15);
    });
    if (joining) {
      const x = groupX[added];
      line(x + 35, 100, x + 95, 100, 'active dash');
    }
    positions.forEach(([x, y], id) => {
      const endpoint = ['pair', 'last', 'answer'].includes(frame.line) && selected.includes(id);
      circle(x, y, 15, endpoint ? 'active' : 'plain');
      text(x, y, id, endpoint ? 'active bold mono' : 'ink mono', 18);
    });

    if (completed) {
      text(260, 196, '4 组已连通', 'active bold', 18);
      text(260, 233, '(1, 3)    (2, 4)    (6, 8)', 'ink mono', 19);
    } else if (frame.line === 'count') {
      text(16, 233, 'k = 4', 'ink mono bold', 18, 'start');
      text(504, 233, '至少要加 k − 1 = 3 条跨组边', 'ink', 17, 'end');
    } else if (!code.length) {
      text(16, 233, 'owner', 'muted mono', 17, 'start');
      members.flatMap((ids, i) => ids.map(() => i)).forEach((id, j) => {
        const chosen = id === 2;
        rect(98 + 40 * j, 218, 33, 30, chosen ? 'active' : 'soft', 4);
        text(115 + 40 * j, 233, id, chosen ? 'active bold mono' : 'ink mono', 18);
      });
      text(504, 233, '共 8 张', 'muted', 17, 'end');
    } else {
      text(16, 233, 'code', 'muted mono', 17, 'start');
      const current = frame.line === 'pair' ? added - 1 : added;
      code.forEach((id, j) => {
        const used = j < current;
        const using = j === current && (joining || frame.line === 'pair');
        const x = 89 + 44 * j;
        rect(x - 18, 217, 36, 32, used ? 'quiet' : using ? 'active' : 'plain', 5);
        text(x, 233, id, used ? 'muted' : using ? 'active bold mono' : 'ink mono', 18);
        if (used) line(x - 11, 233, x + 11, 233, 'muted');
      });
      text(186, 233, 'leaves', 'muted mono', 17, 'start');
      text(254, 233, leaves.length ? '[' + leaves.join(', ') + ']' : '—', 'cool bold mono', 18, 'start');
      text(504, 233, '已连 ' + added + ' / 3 条', 'ink', 17, 'end');
    }
  }

  function failover(d, frame) {
    const {text, line, path, rect, circle} = d;
    const [names, inputs, calls, counts, history] = frame.rows.map(row => row[1]);
    const request = numbers(frame.rows[1][0])[0];
    const current = frame.rows[0][2];

    // Calls branch from a single request bus. The open switch is drawn on
    // the branch itself, never on the shared bus leading to the next server.
    rect(12, 11, 83, 37, 'active', 6);
    text(53, 30, '请求 ' + request, 'active bold', 17);
    const stations = [157, 301, 445];
    stations.forEach((x, i) => {
      const status = calls[i], failures = parseInt(counts[i], 10);
      const attempted = status === '失败' || status === '成功';
      const skipped = status === '跳过';
      const open = failures >= 2;
      const color = status === '成功' ? 'active' : status === '失败' ? 'warm' : 'muted';
      const from = i ? stations[i - 1] + 6 : 95;
      const reached = attempted || skipped || (!i && frame.line === 'counts');
      line(from, 30, x - 7, 30, reached ? 'edge arrow' : 'muted dash');
      circle(x, 30, 5, reached ? 'active' : 'plain');
      line(x, 35, x, 47, attempted ? color + ' thick' : 'muted');
      circle(x, 49, 3, open ? 'warm' : 'plain');
      circle(x, 72, 3, open ? 'warm' : 'plain');
      line(x, 52, open ? x - 16 : x, open ? 66 : 69, open ? 'warm thick' : attempted ? color + ' thick' : 'edge');
      line(x, 75, x, 91, attempted ? color + ' thick arrow' : 'muted dash');
      text(x + 22, 60, open ? '熔断' : '可用', open ? 'warm bold' : 'muted', 17, 'start');

      // Cylinder outlines keep each server and its own counter together.
      path('M' + (x - 43) + ' 105 v34 a43 10 0 0 0 86 0 v-34', attempted ? color : 'edge');
      path('M' + (x - 43) + ' 105 a43 10 0 1 0 86 0 a43 10 0 1 0 -86 0', attempted ? color : 'edge');
      text(x, 130, names[i], (attempted ? color : 'ink') + ' bold', 17);
      if (current.includes(i)) rect(x - 51, 91, 102, 62, 'ghost', 8).style.fill = 'none';
      text(x, 172, inputs[i] + ' · ' + status, color + (attempted ? ' bold' : ''), 17);
      [0, 1].forEach(j => rect(x - 32 + j * 34, 192, 30, 12, j < failures ? 'warm' : 'soft', 3));
      text(x + 46, 198, failures, failures ? 'warm bold mono' : 'muted mono', 17);
    });
    text(10, 60, '熔断开关', 'muted', 17, 'start');
    text(10, 172, '输入·实际', 'muted', 17, 'start');
    text(10, 198, 'failures', 'muted mono', 17, 'start');
    text(10, 237, 'result', 'muted mono', 17, 'start');
    history.forEach((v, i) => {
      const tone = v === '·' ? 'ghost' : v === '失败' ? 'warm' : 'active';
      rect(112 + 79 * i, 222, 70, 29, tone, 4);
      text(147 + 79 * i, 237, v, tone === 'ghost' ? 'muted' : tone + ' bold', 17);
    });
  }

  function knight(d, frame) {
    const {rect, circle, line, text, path} = d;
    const cells = frame.rows.slice(1, 6);
    const distances = cells.flatMap(row => row[1]);
    const center = id => [53 + 43 * (id % 5), 52 + 43 * Math.floor(id / 5)];
    const [where, size] = frame.rows[6][1];
    // The blue ring is the popped square (r, c) whose jumps are being tried.
    const expanding = where.startsWith('(r, c)');
    const [r, c] = numbers(where);
    const source = expanding ? r * 5 + c : -1;
    const done = frame.line === 'answer';
    const marked = cells.flatMap(([, , selected], i) => selected.map(j => 5 * i + j));
    const probing = ['seen', 'bounds'].includes(frame.line);
    const fresh = probing || done ? [] : marked.filter(id => id !== source);
    const checked = frame.line === 'seen' ? marked.filter(id => id !== source) : [];
    const lit = done ? marked : fresh;
    const moves = [0, 7, 14, 3, 6];
    for (let i = 0; i < 5; ++i) {
      text(center(i)[0], 14, i, 'muted mono', 17);
      text(14, center(i * 5)[1], i, 'muted mono', 17);
    }
    distances.forEach((v, id) => {
      const [x, y] = center(id);
      const tone = id === 6 ? 'warm' : lit.includes(id) ? 'active' : id % 2 ? 'soft' : 'plain';
      rect(x - 21.5, y - 21.5, 43, 43, tone, 0);
    });
    checked.forEach(id => {
      const [x, y] = center(id);
      rect(x - 17, y - 17, 34, 34, 'ghost', 3).style.fill = 'none';
    });
    if (done) {
      // A knight leaps over the intervening squares. Each arrow connects
      // consecutive landing points on the reconstructed shortest path.
      path('M54 68 Q60 145 124 103', 'active thick arrow');
      moves.slice(2, 4).forEach((v, i) => connect(d, center(moves[i + 1]), center(v), 'active thick arrow', 14, 16));
      path('M168 52 Q104 22 98 75', 'active thick arrow');
    } else if (frame.line === 'bounds') {
      // (r - 1, c + 2) would sit above row 0; the probe stops at the edge.
      connect(d, center(source), [96, 31], 'muted dash arrow', 14, 0);
      line(91, 26, 101, 36, 'warm thick');
      line(91, 36, 101, 26, 'warm thick');
    } else if (checked.length) {
      checked.forEach(id => connect(d, center(source), center(id), 'muted dash arrow', 14, 17));
    } else if (expanding && fresh.length <= 4) {
      fresh.forEach(id => connect(d, center(source), center(id), 'active thick arrow', 14, 15));
    }
    distances.forEach((v, id) => {
      const [x, y] = center(id);
      if (id === 6) circle(x, y, 16, 'warm');
      if (!done && id === source) {
        const ring = circle(x, y, id === 6 ? 20 : 16, 'cool');
        if (id === 6) ring.style.fill = 'none';
        ring.dataset.motion = 'knight';
      }
      if (v !== '·' && (!done || moves.includes(id))) {
        const color = id === 6 ? 'warm' : id === source && !done ? 'cool' : lit.includes(id) ? 'active' : 'ink';
        text(x, y + 1, v, color + ' mono bold', 18);
      }
    });

    if (done) {
      text(285, 23, '最短路线', 'ink bold', 17, 'start');
      text(492, 23, '4 步', 'active bold', 18, 'end');
      moves.forEach((id, i) => {
        const y = 61 + 42 * i;
        if (i) line(305, y - 26, 305, y - 17, 'active');
        circle(305, y, 15, i === 4 ? 'warm' : 'active');
        text(305, y, i, i === 4 ? 'warm mono bold' : 'active mono bold', 17);
        text(347, y, '(' + Math.floor(id / 5) + ', ' + id % 5 + ')', 'ink mono', 18, 'start');
        if (i === 0 || i === 4) text(493, y, i ? '终点' : '起点', i ? 'warm bold' : 'active bold', 17, 'end');
      });
      return;
    }

    // One bar for each distance already discovered. New squares extend
    // their bar without rescaling previous levels.
    const level = fresh.length ? distances[fresh[0]] : null;
    text(285, 22, '最少步数', 'ink bold', 17, 'start');
    text(503, 22, '已发现', 'muted', 17, 'end');
    for (let n = 0; n <= 4; ++n) {
      const count = distances.filter(v => v === n).length;
      const highlight = n === level;
      const y = 55 + 30 * n;
      text(286, y, n + ' 步', highlight ? 'active bold' : 'muted', 17, 'start');
      for (let i = 0; i < count; ++i) {
        rect(330 + 12 * i, y - 7, 9, 14, highlight ? 'active' : 'soft', 2);
      }
      text(503, y, count + ' 格', highlight ? 'active bold' : 'ink', 17, 'end');
    }
    line(283, 196, 505, 196, 'muted');
    const [name, cell] = where.split(expanding ? ' = ' : /(?<=^\S+) /);
    text(285, 224, name, expanding ? 'cool mono' : 'muted', 17, 'start');
    text(expanding ? 349 : 323, 224, cell.replace(', ', ','), (expanding ? 'cool' : 'ink') + ' bold mono', 17, 'start');
    text(503, 224, size, 'muted', 17, 'end');
  }

  Object.assign(window.DBScenes, {
    'optimal-commute-path': commute,
    'path-between-nodes': fibonacci,
    'dependencies': dependencies,
    'group-connection': groups,
    'server-failover': failover,
    'minimum-knight-moves': knight
  });
})();
