/* Draw each state from its recorded trace. Positions stay fixed on rewind. */
(() => {
  'use strict';

  const values = (frame, row) => frame.rows[row][1];
  const selected = (frame, row) => frame.rows[row][2] || [];
  const first = (frame, row) => values(frame, row)[0];

  function lazyArray({ text, rect, path, arrow }, frame, index) {
    // A single evaluated index can follow one of two paths out of b.
    const views = [
      { name: 'a', x: 12, y: 105, label: '原数组' },
      { name: 'b', x: 184, y: 105, label: '共享缓存' },
      { name: 'c', x: 390, y: 47, label: '倍增' },
      { name: 'd', x: 390, y: 163, label: '平方' }
    ];
    const current = index < 4 ? index :
      views.findIndex((_, i) => selected(frame, i + 2).length > 0);
    const i = index < 4 ? null : selected(frame, 1)[0];
    const cacheHit = frame.line === 'cached';
    const link = target => {
      if (target > index) return 'muted dash';
      if (current === target && !cacheHit) return 'active thick';
      return 'edge';
    };
    const columnWidth = 38;
    const branch = first(frame, 0).startsWith('d.') ? 3 : 2;
    text(13, 19, first(frame, 0), 'ink mono bold', 18, 'start');
    arrow(130, 126, 178, 126, link(1));
    text(154, 106, '+1', current === 1 && !cacheHit ? 'active bold' : 'ink', 18);
    path('M302 126 H318 Q330 126 330 114 V80 Q330 68 342 68 H384', link(2) + ' arrow');
    path('M302 126 H318 Q330 126 330 138 V172 Q330 184 342 184 H384', link(3) + ' arrow');
    text(358, 48, '×2', current === 2 ? 'active bold' : 'ink', 17);
    text(357, 164, 'x²', current === 3 ? 'active bold' : 'ink', 17);
    views.forEach(({ name, x, y, label }, v) => {
      const created = v <= index;
      const focus = current === v;
      const tone = focus ? 'active bold' : created ? 'ink' : 'muted';
      text(x + 57, y - 19, name + ' · ' + label, tone, 17);
      values(frame, v + 2).forEach((value, col) => {
        const pending = value === '' || value === '·';
        const inPath = i === col && (v === 1 || v === branch || v === 0 && branch === 2);
        const highlight = focus && (i == null || inPath);
        const style = highlight ? 'active' : !created ? 'ghost' :
          inPath && !pending ? 'cool' : pending ? 'soft' : 'plain';
        const left = x + col * columnWidth;
        rect(left, y, columnWidth, 42, style, 2);
        if (created) text(left + 19, y + 21, pending ? '·' : value,
          highlight ? 'active bold mono' : pending ? 'muted' : 'ink mono', 20);
        if (v === 0) text(left + 19, y + 60, col, i === col ? 'active bold mono' : 'muted mono', 17);
      });
    });
    // The local stack of views still waiting for fn, top on the right.
    const stack = [, , , , ['c', 'b'], ['c'], [], [], ['c'], [], [], ['d'], [], []][index];
    if (stack) {
      text(13, 197, 'pending', 'ink mono', 17, 'start');
      const pushed = frame.line === 'push' || frame.line === 'cached';
      stack.forEach((name, j) => {
        rect(96 + j * 36, 183, 32, 28, pushed ? 'active' : 'plain', 3);
        text(112 + j * 36, 197, name, (pushed ? 'active' : 'ink') + ' bold mono', 18);
      });
      if (!stack.length) text(96, 197, '[ ]', 'muted mono', 17, 'start');
    }
    const count = [3, 4, 5].flatMap(row => values(frame, row)).filter(Number.isFinite).length;
    const detail = [
      '虚线框是将要创建的视图', 'b 已连接，暂不求值', 'c 依赖 b', 'c 和 d 共享 b',
      '依次压入 c、b', 'b[0] = 2 + 1 = 3', 'c[0] = 3 × 2 = 6', '6 ≠ 10，继续',
      'b[1] = 4 + 1 = 5', 'c[1] = 5 × 2 = 10', '下标 2 无需计算',
      '直接取出 b[0] = 3', 'd[0] = 3² = 9', '平方只计算了一次'
    ];
    text(13, 236, detail[index], 'ink', 17, 'start');
    text(507, 236, '函数调用 ' + count + ' 次', 'active bold', 17, 'end');
  }

  // First pass: each view owns a tuple of functions over one shared values
  // list. Nothing runs until indexOf pushes values[i] through that tuple.
  function lazyFirstPass({ text, rect, path, line, arrow }, frame, index, frames) {
    const names = frames.at(-1).views.map(([name]) => name);
    const fnsOf = new Map(frame.views);
    const cardY = k => 46 + 40 * k;
    const left = 304, cellW = 40, top = 52;
    text(13, 19, frame.op, 'ink mono bold', 18, 'start');

    names.forEach((name, k) => {
      const y = cardY(k);
      const fns = fnsOf.get(name);
      const focus = frame.focus === name;
      rect(12, y, 30, 30, focus ? 'active' : fns ? 'plain' : 'ghost', 4);
      text(27, y + 15, name, (focus ? 'active' : fns ? 'ink' : 'muted') + ' bold mono', 18);
      if (!fns) {
        text(50, y + 15, '尚未创建', 'muted', 16, 'start');
        return;
      }
      const tuple = fns.length === 1 ? '(' + fns[0] + ',)' : '(' + fns.join(', ') + ')';
      text(50, y + 15, 'fns = ' + tuple, focus ? 'active bold mono' : 'ink mono', 17, 'start');
    });

    // Every created view reaches the same values list: one list, never copied.
    const centers = names.filter(name => fnsOf.has(name)).map((_, k) => cardY(k) + 15);
    const busX = 286, mid = top + 21;
    centers.forEach(y => line(276, y, busX, y, 'muted'));
    line(busX, Math.min(mid, ...centers), busX, Math.max(mid, ...centers), 'muted');
    arrow(busX, mid, left - 3, mid, 'muted');
    text(left, top - 12, 'values', 'muted mono', 16, 'start');
    frame.values.forEach((value, col) => {
      const x = left + col * cellW;
      const mark = frame.marks[col];
      const lit = mark === 'cur' || mark === 'hit';
      rect(x, top, cellW, 42, lit ? 'active' : mark === 'miss' ? 'soft' : 'plain', 2);
      text(x + cellW / 2, mid, value, lit ? 'active bold mono' : mark === 'miss' ? 'muted mono' : 'ink mono', 19);
      text(x + cellW / 2, top + 58, col, lit ? 'active bold mono' : 'muted mono', 16);
    });
    if (frame.skipped) {
      const from = left + (frame.i + 1) * cellW + 4;
      const to = left + frame.values.length * cellW - 4;
      path('M' + from + ' ' + (top + 70) + ' V' + (top + 76) + ' H' + to + ' V' + (top + 70), 'muted');
      text((from + to) / 2, top + 92, '未计算', 'muted', 16);
    }

    // The local variable value, reassigned once per function in fns.
    const rowY = 206;
    if (frame.chain) {
      const [start, ...steps] = frame.chain;
      text(13, rowY, 'i = ' + frame.i, 'active bold mono', 17, 'start');
      let x = 76;
      const box = (value, lit) => {
        rect(x, rowY - 17, 48, 34, lit ? 'active' : 'plain', 3);
        text(x + 24, rowY, value, lit ? 'active bold mono' : 'ink mono', 19);
      };
      box(start, frame.line === 'loop');
      for (let j = 0; j < steps.length; j += 2) {
        const lit = frame.fresh === 'all' || (frame.fresh === steps[j] && j === steps.length - 2);
        arrow(x + 52, rowY, x + 124, rowY, lit ? 'active' : 'edge');
        text(x + 88, rowY - 15, steps[j], lit ? 'active bold mono' : 'ink mono', 16);
        x += 128;
        box(steps[j + 1], lit);
      }
      if (frame.cmp) {
        const [hit, target] = frame.cmp;
        text(x + 60, rowY, (hit ? '= ' : '≠ ') + target, hit ? 'active bold mono' : 'ink mono', 19, 'start');
      }
    } else if (frame.line === 'miss') {
      const target = /indexOf\((-?\d+)\)/.exec(frame.op)[1];
      text(13, rowY, frame.values.length + ' 个元素都不等于 ' + target, 'ink', 17, 'start');
    }

    const before = new Map(index ? frames[index - 1].calls : []);
    frame.calls.forEach(([fn, count], k) => {
      const changed = index > 0 && before.get(fn) !== count;
      text(13 + k * 200, 246, fn + ' 调用 ' + count + ' 次', changed ? 'active bold' : 'ink', 17, 'start');
    });
  }

  function ticTacToe({ text, rect, path, line, circle, arrow }, frame, index) {
    // The same four directions appear on the board and in the compass.
    const x = col => 67 + 62 * col;
    const y = row => 65 + 62 * row;
    const axes = [[1, 0], [0, 1], [1, 1], [1, -1]];
    const axis = index < 8 ? -1 : index === 8 ? 0 : index === 9 ? 1 : 2;
    // run only exists while move() scans the lines through (1, 2).
    const run = index >= 13 ? 3 : index >= 11 ? 2 : index >= 8 ? 1 : 0;
    const cursor = [[0, 1], [1, 2], [2, 3]][index - 11];
    const key = first(frame, 4);
    const drawMark = (cx, cy, mark, tone) => {
      if (mark === 'X') {
        line(cx - 13, cy - 13, cx + 13, cy + 13, tone + ' thick');
        line(cx + 13, cy - 13, cx - 13, cy + 13, tone + ' thick');
      } else if (mark === 'O') {
        path('M' + (cx - 15) + ' ' + cy + 'a15 15 0 1 0 30 0a15 15 0 1 0 -30 0', tone + ' thick');
      }
    };
    for (let col = 0; col < 4; col++) text(x(col), 16, col, 'muted mono', 17);
    for (let row = 0; row < 3; row++) {
      text(16, y(row), row, 'muted mono', 17);
      values(frame, row + 1).forEach((mark, col) => {
        const focus = selected(frame, row + 1).includes(col);
        const gap = (index === 3 || index === 4) && row === 1 && col === 2 ||
          (index === 5 || index === 6) && row === 1 && col === 0;
        rect(x(col) - 31, y(row) - 31, 62, 62, focus ? 'active' : 'plain', 0);
        if (gap) {
          rect(x(col) - 21, y(row) - 21, 42, 42, 'ghost', 4);
          text(x(col), y(row), '空', 'warm bold', 18);
        }
        drawMark(x(col), y(row), mark, focus ? 'active' : mark === 'X' ? 'edge' : 'cool');
      });
    }
    if (axis >= 0) {
      const [dx, dy] = axes[axis];
      for (const sign of [-1, 1]) {
        const counted = sign < 0 ? run >= 2 : run >= 3;
        const stopped = axis !== 2;
        const color = counted ? 'active thick' : stopped ? 'warm dash' : 'muted dash';
        const end = stopped ? 38 : 41;
        line(x(2) + sign * dx * 19, y(1) + sign * dy * 19,
          x(2) + sign * dx * end, y(1) + sign * dy * end, color);
        if (stopped) {
          // Horizontal and vertical scans stop at an empty neighbour.
          const sx = x(2 + dx * sign), sy = y(1 + dy * sign);
          rect(sx - 21, sy - 21, 42, 42, 'ghost', 4);
          text(sx, sy, '空', 'warm bold', 18);
        }
      }
    }
    if (cursor) {
      // (r, c) is the square the scan is reading on this line.
      const [r, c] = cursor;
      path('M' + (x(c) - 26) + ' ' + (y(r) - 26) + 'h52v52h-52Z', 'active dash');
    }
    const nextTurn = index === 4 ? '继续，轮到 O' : '继续，轮到 X';
    const moveLabel = cursor ? 'r, c = ' + cursor.join(', ') :
      frame.line === 'continue' ? nextTurn : index ? key : '3 行 × 4 列';
    text(160, 242, moveLabel, cursor ? 'active mono' : 'ink mono', 17);
    const compassTitle = ['横向 · 两侧为空', '竖向 · 两侧为空', '左上 ↔ 右下', '左上方 +1', '回到 (1, 2)', '右下方 +1', 'X 获胜'];
    text(405, 19, compassTitle[index - 8] || '四个判胜方向', index === 14 ? 'active bold' : 'ink bold', 17);
    for (const [j, [dx, dy]] of axes.entries()) {
      for (const sign of [-1, 1]) {
        const len = (dx && dy ? 43 : 61) * sign;
        const counted = sign < 0 ? run >= 2 : run >= 3;
        const tone = j !== axis ? 'muted' : axis < 2 ? 'warm thick' :
          counted ? 'active thick' : 'active dash';
        arrow(405, 106, 405 + len * dx, 106 + len * dy, tone);
      }
    }
    circle(405, 106, 10, axis < 0 ? 'plain' : 'active');
    for (let j = 0; j < 3; j++) rect(342 + 44 * j, 193, 38, 13, j < run ? 'active' : 'ghost', 3);
    text(405, 233, index < 8 ? 'k = 3' : 'run = ' + run + ' / 3', run === 3 ? 'active bold mono' : 'ink mono', 18);
  }

  function revenue({ text, rect, line, circle, arrow, path }, frame, index) {
    // Left: referrals. Right: personal revenue and the direct credit on one scale.
    const totals = values(frame, 2);
    const focus = selected(frame, 2)[0];
    const query = index >= 7;
    const candidates = values(frame, 3);
    const sorted = index >= 8;
    const rowOrder = sorted ? [...candidates, 2] : values(frame, 1);
    const chosen = id => index === 9 && candidates.slice(0, 2).includes(id);
    const positions = [[52, 63], [52, 131], [52, 199], [130, 63], [130, 131]];
    text(90, 18, '推荐关系', 'ink bold', 18);
    text(196, 18, sorted ? '总收入升序' : '客户总收入', 'ink bold', 18, 'start');
    for (const [a, b] of [[0, 1], [1, 2]]) {
      const connected = Number.isFinite(totals[b]);
      arrow(52, positions[a][1] + 21, 52, positions[b][1] - 23, connected ? 'edge' : 'muted dash');
      if (frame.line === 'credit' && focus === a) {
        // The referral points down; the credit travels back up one level only.
        const top = positions[a][1], bottom = positions[b][1], mid = (top + bottom) / 2;
        path('M66 ' + (bottom - 14) + ' Q96 ' + mid + ' 66 ' + (top + 14), 'active thick arrow');
        text(90, mid, '+' + [10, 14, 6, 20, 20][b], 'active bold', 18, 'start');
      }
    }
    positions.forEach(([x, y], id) => {
      const present = Number.isFinite(totals[id]);
      const highlight = chosen(id) || focus === id;
      const excluded = query && id === 2;
      circle(x, y, 19, excluded ? 'warm' : highlight ? 'active' : present ? 'plain' : 'ghost');
      text(x, y, id, excluded ? 'warm bold' : highlight ? 'active bold' : present ? 'ink' : 'muted', 18);
    });
    const left = 236, scale = 9, limit = left + 20 * scale;
    text(limit, 18, '门槛 20', 'warm bold', 18);
    rowOrder.forEach((id, rank) => {
      const y = 53 + rank * 36;
      const amount = totals[id];
      const selectedId = chosen(id);
      const highlight = focus === id || selectedId;
      const excluded = query && id === 2;
      const tone = excluded ? 'warm' : highlight ? 'active' : Number.isFinite(amount) ? 'ink' : 'muted';
      text(left - 21, y, id, tone + ' mono bold', 18);
      if (!Number.isFinite(amount)) {
        line(left, y, left + 216, y, 'muted dash');
        return;
      }
      const own = [10, 14, 6, 20, 20][id];
      rect(left, y - 11, own * scale, 22, excluded ? 'warm' : highlight ? 'active' : 'soft', 3);
      if (amount > own) {
        rect(left + own * scale, y - 11, (amount - own) * scale, 22, highlight ? 'active' : 'cool', 3);
        // The wide first credit carries the word, left-aligned to clear the threshold.
        const wide = (amount - own) * scale >= 100;
        text(wide ? left + own * scale + 5 : left + (own + amount) * scale / 2, y,
          '+' + (amount - own) + (wide ? ' 奖励' : ''),
          highlight ? 'active bold' : 'cool bold', 18, wide ? 'start' : 'middle');
      }
      text(left + amount * scale + 11, y, amount, tone + ' bold mono', 18, 'start');
      if (selectedId) text(494, y, '✓', 'active bold', 19);
      if (excluded) text(319, y, '未达标', 'warm', 18, 'start');
    });
    line(limit, 34, limit, 216, 'warm dash');
    const caption = query ? '达标 ' + candidates.length + ' 人' :
      totals.every(Number.isFinite) ? '三位客户收入为 20' : '虚线圆为待加入客户';
    text(16, 241, caption, 'muted', 18, 'start');
    text(500, 241, first(frame, 0), 'active bold mono', 18, 'end');
  }

  function mockMap({ text, line, circle, rect, arrow }, frame, index) {
    const now = Number(first(frame, 0).split(' ')[2]);
    const start = now - 300;
    const writes = values(frame, 3).filter(Number.isFinite);
    const reads = values(frame, 4).filter(Number.isFinite);
    const x = time => 120 + (time - 10) * 174;
    const querying = start >= 10;
    const reading = frame.line === 'get-avg';
    const writing = frame.line === 'put-avg';
    // Zooming in on the first two seconds keeps the half-second cutoff legible.
    text(15, 18, 't = ' + now + ' 秒', 'ink bold mono', 18, 'start');
    text(505, 18, '窗口 (' + start + ', ' + now + ']', 'ink mono', 17, 'end');
    if (querying) {
      rect(87, 61, x(start) - 87, 116, 'quiet', 2);
      line(x(start), 55, x(start), 177, 'warm dash').dataset.motion = 'cutoff';
      text(x(start), 44, '≤ ' + start + ' 过期', 'warm bold', 17).dataset.motion = 'cutoff-label';
    } else {
      line(x(now), 54, x(now), 177, 'active dash').dataset.motion = 'now';
      text(x(now), 44, '现在', 'active bold', 17).dataset.motion = 'now-label';
    }
    for (const [y, label] of [[83, 'PUT'], [131, 'GET']]) {
      text(41, y, label, 'ink bold mono', 17);
      line(87, y, 499, y, 'edge');
    }
    arrow(87, 174, 506, 174);
    for (const time of [10, 10.5, 11, 11.5, 12]) {
      line(x(time), 169, x(time), 179);
      text(x(time), 194, time + 's', 'muted mono', 17);
    }
    const mark = (cx, cy, time, label, present, future, active) => {
      const expired = time <= start;
      const tone = expired && present ? 'warm' : active ? 'active' : !present ? 'muted' : 'ink';
      circle(cx, cy, 17, !present ? 'ghost' : expired ? 'warm' : active ? 'active' : 'plain');
      if (!future) text(cx, cy, label, tone + ' bold mono', 17);
      if (expired && !present) line(cx - 13, cy + 13, cx + 13, cy - 13, 'warm');
    };
    [10, 10.5, 12].forEach((time, j) => {
      const live = writes.includes(time);
      const future = index < [1, 2, 5][j];
      mark(x(time), 83, time, j + 1, live, future, live && (writing || index === [1, 2, 5][j]));
    });
    // Both reads share t = 11. Separate the markers, keeping the common tick.
    for (const dir of [-1, 1]) {
      line(x(11) + dir * 20, 149, x(11), 164, 'muted');
      const future = index < (dir < 0 ? 3 : 4);
      const present = !future && (dir < 0 ? index < 10 : index < 11);
      mark(x(11) + dir * 20, 131, 11, dir < 0 ? 'x' : 'z', present, future,
        present && (reading || index === (dir < 0 ? 3 : 4)));
    }
    text(14, 235, '键 x → ' + first(frame, 2), 'ink bold', 17, 'start');
    if (reading || writing) {
      text(505, 235, (writing ? '写入 ' : '读取 ') + first(frame, 5), 'active bold', 17, 'end');
    } else if (querying) {
      text(505, 235, index === 6 ? '队头 10 待移除' : '仍有一次读取待移除', 'warm bold', 17, 'end');
    } else if (index === 0) {
      text(505, 235, '虚线圈是之后的调用', 'muted', 17, 'end');
    } else {
      text(505, 235, '写入 ' + writes.length + ' 次     读取 ' + reads.length + ' 次', 'ink', 17, 'end');
    }
  }

  function snapshotSet({ text, circle, line, arrow }, frame, index) {
    // A row is visible where its lifespan crosses the captured version.
    const x = version => 124 + version * 83;
    const [versionLabel, live] = first(frame, 1).split(/\s{2,}/);
    const version = Number(versionLabel.slice(1));
    const captured = index >= 3;
    const old = captured && index < 10;
    const cursor = old ? 2 : version;
    // The iterator only scans the history prefix that existed when it was made.
    const prefix = old ? 2 : 3;
    const scanning = frame.line === 'check' || frame.line === 'yield';
    text(14, 18, '操作顺序', 'ink bold', 17, 'start');
    ['初始', '+7', '+9', '−7', '+7'].forEach((event, v) => {
      const tone = v === version ? 'active bold' : v > version ? 'muted' : 'ink';
      text(x(v), 18, event, tone, 17);
      text(x(v), 44, 'v' + v, tone + ' mono', 17);
      line(x(v), 60, x(v), 192, captured && cursor === v ? 'cool dash' : 'muted dash');
    });
    arrow(102, 60, 503, 60);
    text(14, 87, '7 · 首次', 'ink', 17, 'start');
    text(14, 130, '9', 'ink', 17, 'start');
    text(14, 173, '7 · 重加', 'ink', 17, 'start');
    const birth = values(frame, 3);
    const end = values(frame, 4);
    const result = [];
    birth.forEach((born, i) => {
      const y = 87 + i * 43;
      if (!Number.isFinite(born)) {
        line(105, y, 491, y, 'muted dash');
        return;
      }
      // Lines are neutral history; only the record this line edits is green.
      const closed = Number.isFinite(end[i]);
      const appended = frame.line === 'append' && selected(frame, 2).includes(i);
      const closing = frame.line === 'close' && selected(frame, 4).includes(i);
      const stop = closed ? x(end[i]) : x(version) + 39;
      const tone = appended ? 'active' : 'edge';
      line(x(born), y, stop, y, tone + ' thick');
      circle(x(born), y, 6, appended ? 'active' : 'plain');
      if (closed) {
        circle(stop, y, 7, closing ? 'active' : 'plain');
        text(stop + 16, y, '删除', closing ? 'active bold' : 'warm', 17, 'start');
      } else {
        arrow(stop - 17, y, stop, y, tone);
      }
      if (!captured || i >= prefix) return;
      const visible = !closed || cursor < end[i];
      const reading = scanning && selected(frame, 2).includes(i);
      const readBefore = index === 9 && i === 0;
      if (visible) result.push(values(frame, 2)[i]);
      if (visible && (reading || readBefore)) {
        const tone = reading ? 'active' : 'cool';
        circle(x(cursor), y, 11, tone);
        if (frame.line === 'yield' || readBefore) text(x(cursor), y, '✓', tone + ' bold', 17);
      } else if (visible) {
        circle(x(cursor), y, 8, 'cool');
      } else if (reading) {
        circle(x(cursor), y, 11, 'warm');
        text(x(cursor), y, '✕', 'warm bold', 17);
      }
    });
    if (captured) {
      text(x(cursor), 207, old ? '旧快照' : '新快照', 'cool bold', 17);
    }
    text(14, 236, frame.line === 'contains' ? first(frame, 0) : '当前 ' + versionLabel + '  ' + live, 'ink bold', 17, 'start');
    const snap = !captured ? '尚未创建迭代器' : index === 8 ? 'it 已读 [7]' :
      (index >= 10 ? '新快照' : index === 9 ? 'it 已读' : 'it 可见') + ' [' + result.join(', ') + ']';
    text(505, 236, snap, captured ? 'active bold' : 'muted', 17, 'end');
  }

  function hitCounter({ text, rect, circle, line, path }, frame, index, frames) {
    const [start, now] = JSON.parse(first(frame, 1));
    const times = values(frame, 3);
    const counts = values(frame, 4);
    const slots = [2, 3, 301, 302];
    const columns = [72, 160, 318, 406];
    const total = first(frame, 5);
    const afterGap = now === 602;
    const left = afterGap ? 463 : start < 2 ? 21 : columns[slots.indexOf(start)] - 36;
    const right = afterGap ? 499 : columns[slots.indexOf(now)] + 36;
    text(14, 19, '窗口 ' + first(frame, 1), 'ink bold', 18, 'start');
    text(505, 19, 'total = ' + total, 'active bold mono', 19, 'end');
    // Group the event dots by second. A gap in the axis skips empty seconds.
    rect(left, 53, right - left, 102, 'quiet', 3);
    // The window frame moves only when _expire advances its left edge.
    path('M' + left + ' 153 V52 H' + right + ' V153', frame.line === 'expire' ? 'active thick' : 'edge thick');
    line(14, 155, 230, 155);
    line(255, 155, afterGap ? 434 : 506, 155);
    for (const x of [237, 248]) line(x - 4, 163, x + 4, 147);
    if (afterGap) {
      // A second break: 303–601 have no requests either.
      line(448, 155, 506, 155);
      for (const x of [437, 445]) line(x - 3, 161, x + 3, 149);
      line(481, 155, 481, 162);
      text(481, 177, now + 's', 'active mono', 17);
    }
    slots.forEach((time, s) => {
      const x = columns[s];
      const j = times.indexOf(time);
      const head = j === 0;
      const tail = j >= 0 && !Number.isFinite(times[j + 1]);
      const expired = time < start;
      const count = j < 0 ? 0 : counts[j];
      const max = time === 2 ? 2 : 1;
      // Highlight only the request this hit() added.
      const added = frame.line === 'increase' && j >= 0 && selected(frame, 3).includes(j);
      const tone = expired ? 'warm' : j >= 0 ? 'ink' : 'muted';
      for (let n = 0; n < max; n++) {
        const present = n < count;
        const y = 126 - 44 * n;
        const dot = added && n === count - 1 ? 'active' : tone;
        circle(x, y, 17, present ? (dot === 'ink' ? 'plain' : dot) : 'ghost');
        if (present) text(x, y, '1', dot + ' bold mono', 18);
        else if (expired) line(x - 10, y + 10, x + 10, y - 10, 'warm');
      }
      line(x, 155, x, 162);
      text(x, 177, time + 's', (added ? 'active' : tone) + ' mono', 17);
      if (head || tail) text(x, 202, head && tail ? '头尾' : head ? '队头' : '队尾', 'muted', 17);
    });
    const operation = first(frame, 0);
    text(14, 237, operation, 'ink mono', 17, 'start');
    let calculation = counts.filter(Number.isFinite).join(' + ') || '空队列';
    if (frame.line === 'decrease') calculation = first(frames[index - 1], 5) + ' − 2 = ' + total;
    if (frame.line === 'expire') {
      const expired = counts.filter((_, i) => times[i] < start);
      calculation = '待扣除 ' + expired.join(' + ');
    }
    text(504, 237, calculation, frame.line === 'expire' ? 'warm bold' : 'active bold', 17, 'end');
  }

  function rleIterator({ text, rect, path, line, arrow }, frame, index) {
    // This lower ribbon is explanatory only. The iterator keeps just i and used.
    const counts = values(frame, 2), symbols = values(frame, 3), remaining = values(frame, 4);
    const run = selected(frame, 1)[0] ?? counts.length;
    const groups = [[46, 102], [], [242, 298, 354], [462]];
    const centers = [74, 186, 298, 462];
    const [pos, used] = values(frame, 5);
    const [needed, result] = values(frame, 6);
    const required = index ? Number(needed.split(' ')[1]) : 0;
    const request = Number(first(frame, 0).match(/\((\d+)\)/)?.[1] || 0);
    const taken = request - required;
    const cursor = counts.reduce((sum, n, j) => sum + n - remaining[j], 0);
    const firstNew = cursor - taken;
    let offset = 0;
    centers.forEach((cx, j) => {
      const current = j === run;
      const tone = current ? 'active' : j < run ? 'muted' : 'ink';
      const empty = counts[j] === 0;
      text(cx, 18, current ? 'i = ' + 2 * j : '[' + (2 * j) + ', ' + (2 * j + 1) + ']', tone + ' mono', 17);
      rect(cx - 45, 36, 90, 40, current ? 'active' : 'plain', 5);
      line(cx, 37, cx, 75, 'muted');
      text(cx - 22, 56, counts[j], (empty ? 'warm' : tone) + ' bold mono', 19);
      text(cx + 22, 56, symbols[j], tone + ' bold mono', 19);
      if (empty) {
        line(cx, 77, cx, 120, 'warm dash');
        text(cx, 146, '空段', 'warm', 17);
        return;
      }
      for (let n = 0; n < counts[j]; n++, offset++) {
        const x = groups[j][n];
        const eaten = offset < cursor;
        const fresh = eaten && offset >= firstNew;
        const target = !eaten && offset < cursor + required;
        const kind = fresh ? 'active' : eaten ? 'quiet' : target ? 'cool' : 'plain';
        path('M' + cx + ' 78 L' + x + ' 117', current ? 'active' : 'muted');
        rect(x - 24, 124, 48, 44, kind, 4);
        text(x, 146, symbols[j], (eaten && !fresh ? 'muted' : fresh ? 'active' : 'ink') + ' bold mono', 19);
        if (eaten && !fresh) line(x - 17, 151, x + 17, 141, 'muted');
        if (offset === cursor && !eaten) {
          arrow(x, 190, x, 172, 'active');
          text(x, 203, '下一个', 'active', 17);
        }
        if (fresh && offset === cursor - 1 && frame.line === 'done') {
          text(x, 187, '返回', 'active bold', 17);
        }
      }
    });
    text(14, 241, index === 0 ? '每段 [次数, 值]' : first(frame, 0), 'ink bold mono', 17, 'start');
    const position = run === counts.length ? pos + ' · 末尾' : frame.line === 'left' ?
      'left = ' + remaining[run] : used;
    text(259, 241, position, 'muted mono', 17);
    // Blue squares are the elements still owed to this call, as the count says.
    const owed = index > 0 && frame.line !== 'done' && frame.line !== 'empty';
    const message = index === 0 ? '共 6 个元素' : owed ? '还需 ' + required + ' 个' : result;
    text(505, 241, message, frame.line === 'empty' ? 'warm bold' : owed ? 'cool bold' : 'active bold', 17, 'end');
  }

  Object.assign(window.DBScenes, {
    'lazy-array': (draw, frame, index, frames) => (frame.views ? lazyFirstPass : lazyArray)(draw, frame, index, frames),
    'modified-tic-tac-toe': ticTacToe,
    'customer-revenue-management-api': revenue,
    'mock-hashmap': mockMap,
    'snapshot-interface': snapshotSet,
    'hit-counter': hitCounter,
    'rle-iterator': rleIterator
  });
})();
