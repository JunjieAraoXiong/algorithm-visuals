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
    d.line(a[0] + start * dx / len, a[1] + start * dy / len,
      b[0] - end * dx / len, b[1] - end * dy / len, style);
  }

  function commute(d, frame) {
    const {text, rect, line, circle} = d;
    const roads = frame.rows.slice(1, 4).flatMap(row => row[1]);
    const [mode, steps] = frame.rows[4][1].map(value => numbers(value)[0]);
    const [bestTime, bestFare, winner] = numbers(frame.rows[5][1][0]);
    const routes = [[4, 5, 6, 7], [4, 8, 9, 10, 11, 7], [4, 0, 1, 2]];
    const costs = [[5, 6], [3, 2], [1, 1]];
    const pos = i => [53 + 61 * (i % 4), 56 + 59 * Math.floor(i / 4)];
    const route = mode ? routes[mode - 1] : [];
    const blocked = mode === 3 && frame.line === 'allowed';
    const reject = mode === 1 && frame.line === 'allowed';
    const traveled = reject ? 1 : steps || 0;

    // The grid doubles as a street map. Dashes are the untraveled segments.
    for (let c = 0; c < 4; ++c) text(pos(c)[0], 16, c, 'muted mono', 15);
    for (let r = 0; r < 3; ++r) text(14, pos(4 * r)[1], r, 'muted mono', 15);
    routes.forEach((path, i) => {
      const current = mode === i + 1;
      for (let j = 1; j < path.length; ++j) {
        const done = current && j <= traveled;
        const style = done ? 'active thick arrow' : current ? 'active dash' :
          winner === i + 1 ? 'cool thick' : 'muted dash';
        connect(d, pos(path[j - 1]), pos(path[j]), style, 16, done ? 20 : 16);
      }
    });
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
    if (blocked) {
      connect(d, pos(2), pos(3), 'warm dash', 20, 19);
      connect(d, pos(2), pos(6), 'warm dash', 20, 19);
    }

    // Each segment consumes its own number of minutes on the same scale.
    text(294, 17, '每步耗时', 'muted', 15, 'start');
    text(501, 17, '整程票价', 'muted', 15, 'end');
    costs.forEach(([minutes, fare], i) => {
      const id = i + 1, y = 46 + 57 * i;
      const selected = id === mode;
      const tone = selected ? 'active' : winner === id ? 'cool' : 'muted';
      const complete = id === winner || (mode && id < mode && id !== 3);
      const count = selected ? traveled : complete ? routes[i].length - 1 : 0;
      const length = count * minutes * 9;
      circle(301, y, 13, selected ? 'active' : winner === id ? 'cool' : 'plain');
      text(301, y, id, tone + ' mono bold', 16);
      text(325, y, minutes + ' 分钟', 'ink', 16, 'start');
      text(491, y, fare, frame.line === 'compare' && i < 2 ? 'warm bold' : 'ink mono', 18);
      line(293, y + 26, 428, y + 26, 'muted dash');
      if (count) {
        const width = length / count;
        for (let j = 0; j < count; ++j) {
          rect(293 + j * width, y + 20, width - 3, 12, selected ? 'active' : 'cool', 2);
        }
        text(501, y + 26, blocked && selected ? '封路' : count * minutes + ' 分', tone + ' bold', 16, 'end');
      } else if (frame.line === 'answer' && id === 3) {
        text(501, y + 26, '封路', 'warm', 16, 'end');
      }
    });
    line(16, 209, 504, 209, 'muted');
    text(17, 235, reject ? '检查 S 的相邻街道' : mode ? '方式 ' + mode + ' · ' + steps + ' 步' : '起点 S → 终点 D', 'ink bold', 17, 'start');
    text(503, 235, winner ? '最优  ' + winner + '  ·  ' + bestTime + ' 分钟  ·  票价 ' + bestFare : '暂无完整路线',
      winner ? 'active bold' : 'muted', 17, 'end');
  }

  function fibonacci(d, frame) {
    const {line, text, rect, circle} = d;
    const nodes = [[113, 29], [48, 96], [89, 163], [181, 96], [139, 163], [224, 163], [265, 228]];
    const routes = [[0, 3, 4], [0, 3, 5, 6]];
    const moves = frame.rows[0][1].map(v => v.split(' · ')[1].replace('∅', ''));
    const state = frame.rows[1][1][0];
    const preparing = state.startsWith('size');
    const compare = ['keep', 'common', 'result'].includes(frame.line);
    const done = frame.line === 'result';
    const focus = moves[0] === 'RL' && frame.line !== 'local-left' ? 1 : 0;
    const target = routes[focus][moves[focus].length];
    const active = frame.graph.active;

    for (const [a, b] of frame.graph.edges) {
      let style = 'muted';
      const from = nodes[a], to = nodes[b];
      const upward = done && b === 4;
      if (preparing && active.includes(a) && active.includes(b)) style = 'cool thick';
      if (b === 3 && moves[0]) style = compare ? 'muted dash' : 'active thick';
      if (b === 4 && moves[0].length === 2) style = 'warm thick';
      if ((b === 5 && moves[1].length >= 2) || (b === 6 && moves[1].length === 3)) style = 'cool thick';
      if (frame.line === 'choose' && active.includes(a) && active.includes(b)) style = 'warm dash';
      connect(d, upward ? to : from, upward ? from : to, style + ' arrow', 17, 20);
      const right = to[0] > from[0];
      const label = upward ? 'U' : right ? 'R' : 'L';
      const color = style.split(' ')[0];
      text((from[0] + to[0]) / 2 + (right ? 17 : -17), (from[1] + to[1]) / 2 - 3,
        label, color + ' bold mono', 16);
    }
    nodes.forEach(([x, y], i) => {
      const special = i === 4 ? 'warm' : i === 6 ? 'cool' : '';
      const tone = special || (compare && i === 3 ? 'active' : preparing && active.includes(i) ? 'cool' : 'plain');
      circle(x, y, 17, tone);
      text(x, y, i, (tone === 'plain' ? 'ink' : tone) + ' bold mono', 19);
      if (!preparing && i === (compare ? 3 : target)) {
        const cursor = circle(x, y, 22, 'ghost');
        cursor.style.fill = 'none';
        cursor.dataset.motion = 'route-' + focus;
      }
    });
    text(139, 197, '起点', 'warm bold', 16);
    text(231, 231, '终点', 'cool bold', 16, 'end');
    if (compare) text(215, 93, '祖先', 'active bold', 16, 'start');

    if (preparing) {
      const sizes = numbers(state);
      text(309, 30, '各阶子树大小', 'ink bold', 18, 'start');
      for (let i = 0; i <= 4; ++i) {
        const y = 68 + 35 * i, current = sizes.length === i + 1;
        text(312, y, 'T' + '₀₁₂₃₄'[i], current ? 'active bold' : 'muted mono', 17, 'start');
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
          const color = compare && !j ? 'soft' : !j ? 'active' : tone;
          rect(x - 18, y - 17, 36, 34, color, 5);
          text(x, y, letter, (color === 'soft' ? 'muted' : color) + ' mono bold', 19);
        });
      });
      if (compare) rect(frame.line === 'common' ? 400 : 352, 55, 46, 98, 'ghost', 6).style.fill = 'none';
      const textLines = done ? ['最短路径', 'U  R  R'] : frame.line === 'keep' ? ['共同前缀 R', 'i = 1'] :
        compare ? ['L ≠ R', '分岔于节点 3'] : state.split(' · ');
      textLines.forEach((s, i) => text(310, 179 + i * 29, s, done && i ? 'active bold mono' : 'ink',
        done && i ? 22 : 17, 'start'));
    }
  }

  function dependencies(d, frame, index, frames) {
    const {line, text, rect, circle} = d;
    const nodes = [[61,112], [193,72], [193,152], [326,112], [458,72], [458,152]];
    const rounds = [[0], [1, 2], [3], [4, 5]];
    const pending = frame.rows[1][1].map(Number);
    const before = frames[Math.max(0, index - 1)].rows[1][1].map(Number);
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
      rect(x - 46, 38, 92, 147, outline, 13);
      text(x, 18, '第 ' + (i + 1) + ' 轮', running ? 'active bold' : 'muted', 16);
      const label = unique ? '独占' : running ? (group.length > 1 ? '并行' : '就绪') :
        starting ? '下轮' : finished ? '并行' : '';
      if (label) text(x, 201, label, unique ? 'warm bold' : starting ? 'cool bold' : 'ink', 16);
    });

    // Dashed edges have been satisfied. The two arrows into task 3 are
    // released in source order even though their sources run in parallel.
    for (const [a, b] of frame.graph.edges) {
      const wait = b === 3 && a === 1 ? pending[b] === 2 : pending[b] > 0;
      const newlySatisfied = pending[b] < before[b] && frame.graph.active.includes(a);
      const highlighted = inspect && b === 3 && wait;
      const style = newlySatisfied ? 'active thick' : highlighted ? 'warm thick' : wait ? 'edge' : 'muted dash';
      connect(d, nodes[a], nodes[b], style + ' arrow', 20, 24);
    }
    nodes.forEach(([x, y], id) => {
      const tone = inspect && id === 3 ? 'warm' : now.includes(id) ? 'active' :
        next.includes(id) ? 'cool' : recorded.includes(id) ? 'warm' : pending[id] ? 'soft' : 'plain';
      circle(x, y, 20, tone);
      text(x, y, id, (['soft', 'plain'].includes(tone) ? 'ink' : tone) + ' bold mono', 20);
      if (pending[id]) {
        const countY = y + (id === 1 || id === 4 ? 29 : -29);
        for (let j = 0; j < pending[id]; ++j) {
          circle(x + 13 * (j - (pending[id] - 1) / 2), countY, 4, 'warm');
        }
      }
    });
    line(15, 216, 505, 216, 'muted');
    const selected = frame.rows[1][2][0] ?? (inspect ? 3 : null);
    const status = finished ? '四轮全部完成' : next.length ? '下轮就绪  ' + next.join('、') :
      selected != null && pending[selected] > 0 ? '任务 ' + selected + ' 还需等待 ' + pending[selected] + ' 项' :
      '本轮任务  ' + now.join('、');
    text(16, 239, status, 'ink', 17, 'start');
    text(504, 239, '瓶颈  ' + (recorded.join('、') || '待判断'), recorded.length ? 'warm bold' : 'muted', 17, 'end');
  }

  function groups(d, frame) {
    const {text, rect, line, circle} = d;
    const groupX = [65,195,325,455];
    const members = [[1], [2,3], [4,5,6], [7,8]];
    const positions = [];
    const code = numbers(frame.rows[2][1][0]);
    const leaves = numbers(frame.rows[2][1][1]);
    const degree = frame.rows[1][1];
    const added = frame.graph.edges.length - 4;
    const completed = added === 3;
    const joining = frame.line === 'pop';
    const drawCount = degree[0] === '·';
    const selected = frame.graph.active;
    members.forEach((ids, i) => {
      const x = groupX[i];
      const chosen = ids.some(id => selected.includes(id));
      const leaf = leaves.includes(i);
      const tone = chosen && !completed ? 'active' : leaf && !completed ? 'cool' : 'ghost';
      const height = 46 * ids.length + 8;
      rect(x - 34, 102 - height / 2, 68, height, tone, 24);
      text(x, 15, '组 ' + i, chosen && !completed ? 'active bold' : 'ink bold', 16);
      ids.forEach((id, j) => { positions[id] = [x, 102 + 46 * (j - (ids.length - 1) / 2)]; });
      const caption = completed ? '' : drawCount ? ids.length + ' / 8' : '度数 ' + degree[i];
      if (caption) text(x, 194, caption, leaf ? 'cool bold' : 'muted', 16);
    });
    frame.graph.edges.forEach(([a, b], i) => {
      const style = i < 4 ? 'edge' : completed || selected.includes(a) && selected.includes(b) ?
        'active thick' : 'cool thick';
      connect(d, positions[a], positions[b], style, 15, 15);
    });
    if (joining) {
      const x = groupX[added];
      line(x + 35, 102, x + 95, 102, 'active dash');
    }
    positions.forEach(([x, y], id) => {
      const endpoint = (frame.line === 'pair' || completed) && selected.includes(id);
      circle(x, y, 15, endpoint ? 'active' : 'plain');
      text(x, y, id, endpoint ? 'active bold mono' : 'ink mono', 18);
    });

    if (completed) {
      text(260, 198, '4 组已连通', 'active bold', 18);
      text(260, 234, '(1, 3)    (2, 4)    (6, 8)', 'ink mono', 19);
    } else if (!code.length) {
      text(16, 233, '抽签池', 'muted', 16, 'start');
      members.flatMap((ids, i) => ids.map(() => i)).forEach((id, j) => {
        const chosen = id === 2 && frame.line === 'owner';
        rect(93 + 40 * j, 218, 33, 30, chosen ? 'active' : 'soft', 4);
        text(110 + 40 * j, 233, id, chosen ? 'active bold' : 'ink mono', 17);
      });
      text(503, 233, '共 8 张', 'muted', 16, 'end');
    } else {
      text(16, 232, '编码', 'muted', 16, 'start');
      const current = frame.line === 'pair' ? added - 1 : added;
      code.forEach((id, j) => {
        const used = j < current;
        const using = j === current && (joining || frame.line === 'pair');
        const x = 87 + 44 * j;
        rect(x - 18, 216, 36, 32, used ? 'quiet' : using ? 'active' : 'plain', 5);
        text(x, 232, id, used ? 'muted' : using ? 'active bold mono' : 'ink mono', 18);
        if (used) line(x - 11, 232, x + 11, 232, 'muted');
      });
      text(196, 233, '叶子  ' + (leaves.join('、') || '待选'), 'cool', 16, 'start');
      text(504, 233, '已连 ' + added + ' / 3 条', 'ink', 16, 'end');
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
      text(x + 24, 60, open ? '熔断' : '可用', open ? 'warm bold' : 'muted', 15, 'start');

      // Cylinder outlines keep each server and its own counter together.
      path('M' + (x - 43) + ' 105 v34 a43 10 0 0 0 86 0 v-34', attempted ? color : 'edge');
      path('M' + (x - 43) + ' 105 a43 10 0 1 0 86 0 a43 10 0 1 0 -86 0', attempted ? color : 'edge');
      text(x, 130, names[i], (attempted ? color : 'ink') + ' bold', 17);
      if (current.includes(i)) rect(x - 51, 91, 102, 62, 'ghost', 8).style.fill = 'none';
      text(x, 172, inputs[i] + ' · ' + status, color + (attempted ? ' bold' : ''), 16);
      [0, 1].forEach(j => rect(x - 32 + j * 34, 192, 30, 12, j < failures ? 'warm' : 'soft', 3));
      text(x + 45, 198, failures, failures ? 'warm bold mono' : 'muted mono', 16);
    });
    text(13, 60, '熔断开关', 'muted', 15, 'start');
    text(13, 172, '输入 · 实际', 'muted', 15, 'start');
    text(13, 198, '连续失败', 'muted', 15, 'start');
    text(13, 236, '处理结果', 'muted', 15, 'start');
    history.forEach((v, i) => {
      const tone = v === '·' ? 'ghost' : v === '失败' ? 'warm' : 'active';
      rect(112 + 79 * i, 222, 70, 29, tone, 4);
      text(147 + 79 * i, 237, v, tone === 'ghost' ? 'muted' : tone + ' bold', 16);
    });
  }

  function knight(d, frame) {
    const {rect, circle, line, text, path} = d;
    const cells = frame.rows.slice(1, 6);
    const distances = cells.flatMap(row => row[1]);
    const center = id => [53 + 43 * (id % 5), 52 + 43 * Math.floor(id / 5)];
    const queue = frame.rows[6][1];
    const [r, c] = numbers(queue[0]);
    const head = r * 5 + c;
    const done = frame.line === 'answer';
    const active = cells.flatMap(([, , selected], i) => selected.map(j => 5 * i + j));
    const starts = frame.line === 'queue';
    const moves = [0, 7, 14, 3, 6];
    for (let i = 0; i < 5; ++i) {
      text(center(i)[0], 14, i, 'muted mono', 15);
      text(14, center(i * 5)[1], i, 'muted mono', 15);
    }
    distances.forEach((v, id) => {
      const [x, y] = center(id);
      const tone = id === 6 ? 'warm' : active.includes(id) ? 'active' : id % 2 ? 'soft' : 'plain';
      rect(x - 21.5, y - 21.5, 43, 43, tone, 0);
    });
    if (done) {
      // A knight leaps over the intervening squares. Each arrow connects
      // consecutive landing points on the reconstructed shortest path.
      path('M54 68 Q60 145 124 103', 'active thick arrow');
      moves.slice(2, 4).forEach((v, i) => connect(d, center(moves[i + 1]), center(v), 'active thick arrow', 14, 16));
      path('M168 52 Q104 22 98 75', 'active thick arrow');
    } else if (starts) {
      [7, 11].forEach(id => connect(d, center(0), center(id), 'cool dash arrow', 14, 12));
    } else if (active.length === 1 && active[0] === 11 && frame.line === 'push') {
      connect(d, center(0), center(11), 'active thick arrow', 14, 15);
    } else if (frame.line === 'bounds') {
      connect(d, center(0), [95, 31], 'warm dash arrow', 14, 0);
    } else if (frame.line === 'seen' || (active.length === 2 && frame.line === 'push')) {
      const from = frame.line === 'seen' && active.includes(0) ? 7 : active[0];
      const to = active.find(id => id !== from);
      if (to != null) connect(d, center(from), center(to), (frame.line === 'seen' ? 'warm' : 'active') + ' thick arrow', 14, 15);
    }
    distances.forEach((v, id) => {
      const [x, y] = center(id);
      if (!done && id === head) circle(x, y, 16, 'cool');
      if (id === 6) circle(x, y, 16, 'warm');
      if (v !== '·' && (!done || moves.includes(id))) {
        const color = id === 6 ? 'warm' : !done && id === head ? 'cool' : active.includes(id) ? 'active' : 'ink';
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
        if (i === 0 || i === 4) text(493, y, i ? '终点' : '起点', i ? 'warm bold' : 'active bold', 16, 'end');
      });
      return;
    }

    // One bar for each distance already discovered. New squares extend
    // their bar without rescaling previous levels.
    text(285, 22, '最少步数', 'ink bold', 16, 'start');
    text(501, 22, '已发现', 'muted', 16, 'end');
    for (let level = 0; level <= 4; ++level) {
      const count = distances.filter(n => n === level).length;
      const highlight = level === distances[head];
      const y = 55 + 30 * level;
      text(286, y, level + ' 步', highlight ? 'cool bold' : 'muted', 16, 'start');
      for (let i = 0; i < count; ++i) {
        rect(330 + 12 * i, y - 7, 9, 14, highlight ? 'cool' : 'soft', 2);
      }
      text(502, y, count + ' 格', highlight ? 'cool bold' : 'ink', 16, 'end');
    }
    line(283, 196, 505, 196, 'muted');
    text(285, 224, '队首 (' + r + ',' + c + ')', 'cool bold', 17, 'start');
    text(501, 224, queue[1], 'muted', 16, 'end');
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
