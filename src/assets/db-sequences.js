// Each view is a pure projection of an immutable worked-example frame.
(() => {
  'use strict';
  const tone = style => ['active', 'warm', 'cool'].includes(style) ? style :
    style === 'ghost' || style === 'quiet' ? 'muted' : 'ink';

  function token(d, cx, cy, width, value, style = 'plain', height = 34, size = 18) {
    d.rect(cx - width / 2, cy - height / 2, width, height, style, 5);
    d.text(cx, cy, value, tone(style) + ' mono bold', size);
  }

  function bracket(d, x1, x2, y, style = 'edge') {
    return d.path(`M${x1} ${y - 7}v7H${x2}v-7`, style);
  }

  function ribbon(d, x1, y1, x2, y2, style) {
    const mid = (y1 + y2) / 2;
    d.path(`M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`, style + ' arrow');
  }

  function encoder(d, f, step) {
    const {text, line, path} = d;
    const {rows, line: key} = f;
    const decode = key === 'repeat' || key === 'extract';
    const packed = decode ? key === 'extract' : rows[0][1][0] === 0;
    const tail = decode ? rows[0][2][0] === 2 : rows[0][1][0] === 1;
    const stream = [...Array(9).fill(3), ...Array(2).fill([0, 1, 2, 3]).flat(), 1, 1];
    const base = tail ? 17 : packed ? 9 : 0;
    const count = tail ? 2 : packed ? 8 : decode || step >= 3 ? 9 : 8;
    const cursor = ({0: 0, 2: 8, 4: 9, 5: 9})[step] ?? (packed && !decode && step > 6 ? 17 : -1);
    const x = i => 26 + 26 * i;
    const digit = decode ? rows[1][2][0] : null;
    const read = decode ? (tail ? 19 : packed ? 10 + digit : 9) : 0;
    const focus = decode ? '还原流' : '输入流';
    text(14, 15, focus, 'ink bold', 16, 'start');
    text(506, 15, decode ? '已还原 ' + read + ' / 19' :
      cursor >= 0 ? 'pending = ' + stream[cursor] : tail ? '流末尾' : '每个值占 2 位',
      cursor >= 0 ? 'warm mono bold' : 'muted', 16, 'end');

    stream.forEach((value, i) => {
      const current = i >= base && i < base + count;
      const style = decode ? (i >= read ? 'ghost' : current ? 'active' : 'soft') :
        i === cursor ? 'warm' : current && step > 0 ? 'active' : 'plain';
      token(d, x(i), 50, 24, decode && i >= read ? '' : value, style, 32, 17);
    });
    bracket(d, x(base) - 11, x(base + count - 1) + 11, 78,
      step === 0 ? 'muted dash' : 'active thick');

    if (packed) {
      const bits = decode ? rows[2][1] : rows[1][1];
      const chosen = decode ? [digit] : rows[1][2];
      bits.forEach((group, i) => {
        const cx = 50 + 60 * i;
        const hot = chosen.includes(i);
        const done = group !== '·';
        const style = !done ? 'ghost' : hot ? (decode ? 'warm' : 'active') : 'soft';
        if (hot && decode) ribbon(d, cx, 111, x(base + i), 81, 'warm thick');
        if (!decode && done) {
          if (hot) ribbon(d, x(base + i), 81, cx, 110, 'active thick');
          else line(x(base + i), 82, cx, 110, 'muted');
        }
        token(d, cx, 131, 52, done ? group : '', style, 36, 20);
      });
      const value = decode ? rows[3][1][0] :
        key === 'batch' || key === 'same' ? '8 个数 × 2 位 = 16 位' : rows[3][1][0];
      text(260, 176, value, 'ink mono bold', 19);
    } else if (decode) {
      const value = stream[base];
      const center = (x(base) + x(base + count - 1)) / 2;
      ribbon(d, 260, 112, center, 81, 'active thick');
      token(d, 260, 135, 190, '值 ' + value + ' × ' + count + ' 次', 'active', 38, 20);
      ribbon(d, tail ? 418 : 102, 207, 260, 157, 'active');
    } else {
      const determined = step !== 0;
      const source = (x(base) + x(base + count - 1)) / 2;
      if (tail) path('M479 81 V85 H146 Q128 85 128 101 V119', 'active arrow');
      else ribbon(d, source, 81, 128, 119, determined ? 'active' : 'muted dash');
      token(d, 128, 146, 200, determined ? '相同值 ' + stream[base] + ' × ' + count : '块内全相同？',
        determined ? 'active' : 'plain', 46, 19);
      path('M229 146 H254 Q266 146 266 134 V121 Q266 111 278 111 H313',
        determined ? 'active thick arrow' : 'edge arrow');
      path('M229 146 H254 Q266 146 266 158 V171 Q266 181 278 181 H313', 'muted dash arrow');
      token(d, 409, 111, 178, 'RLE · 记次数', determined ? 'active' : 'plain');
      token(d, 409, 181, 178, 'BP · 逐个写位', 'ghost');
      text(291, 98, '是', determined ? 'active' : 'muted', 15);
      text(291, 168, '否', 'muted', 15);
    }
    const [, blocks, changed] = decode ? rows[0] : rows[4];
    if (blocks[0] === '·') {
      line(20, 214, 500, 214, 'muted');
      text(20, 236, cursor === 9 ? '下一块从 0 开始' : step === 2 ? '第 9 个值也等于 3' :
        step === 3 ? 'count 从 8 增到 9' : '尚未输出编码块', 'muted', 16, 'start');
    } else {
      blocks.forEach((b, i) => {
        if (b !== '·') token(d, 102 + i * 158, 231, 148, b, changed.includes(i) ? 'active' : 'soft');
      });
    }
  }

  // A group has a separate origin because input order is not number-line order.
  function interval(d, f, step) {
    const {text, line, circle} = d;
    const {rows} = f;
    const active = rows[0][2][0];
    const target = rows[1][2][0];
    const origins = [93, 222, 437];
    const pitch = 42;
    const spans = [[8, 10], [1, 5], [12, 13]];
    const mapped = [];
    function segment(x, y, n, color) {
      line(x, y, x + pitch * n, y, color + ' thick');
      for (let i = 0; i <= n; i++) {
        const p = x + i * pitch;
        const point = circle(p, y, 5, color);
        if (i < n) point.style.fill = 'var(--db-stroke)';
      }
    }
    text(14, 22, '输入', 'muted', 16, 'start');
    text(14, 74, '整数', 'muted', 16, 'start');
    text(14, 112, '下标', 'muted', 16, 'start');
    spans.forEach(([start, end], i) => {
      const x = origins[i], n = end - start;
      const hot = active === i;
      text(x + n * pitch / 2, 22, rows[0][1][i], hot ? 'active bold mono' : 'ink mono', 18);
      segment(x, 48, n, hot ? 'active' : 'edge');
      for (let j = 0; j < n; j++) {
        const idx = mapped.length;
        const point = x + pitch * j;
        mapped.push(point);
        const deleting = idx === target && step >= 5;
        const bold = rows[2][2].includes(idx);
        text(point, 74, start + j, deleting ? 'warm bold mono' : bold ? 'active bold mono' : 'ink mono', 19);
        if (deleting) line(point - 10, 85, point + 10, 63, 'warm thick');
        if (idx === target) token(d, point, 112, 34, idx, 'warm', 28);
        else text(point, 112, idx, 'muted mono', 17);
      }
    });
    const equations = ['idx = 4', '4 ≥ 2', '10 − 8 = 2', 'idx = 4 − 2 = 2',
      '2 < 4', 'point = 1 + 2 = 3', '1 ≤ x < 3', '4 ≤ x < 5', '保留后续区间', '7 − 1 = 6 个整数'];
    text(16, 155, equations[step], 'ink mono bold', 18, 'start');
    if (step < 5) {
      const start = step >= 3 ? 2 : 0;
      bracket(d, mapped[start] - 14, mapped[target] + 14, 136, 'warm');
      text((mapped[start] + mapped[target]) / 2, 155,
        '偏移 ' + (target - start), 'warm bold', 16);
    } else {
      d.arrow(mapped[target], 130, mapped[target], 181, 'warm dash');
      text(mapped[target] + 15, 155, '删除 3', 'warm bold', 16, 'start');
    }
    text(14, 205, '输出', 'muted', 16, 'start');
    const starts = [origins[0], origins[1], origins[1] + pitch * 3, origins[2]];
    const lengths = [2, 2, 1, 1];
    if (step < 2) {
      line(77, 205, 495, 205, 'muted dash');
      text(282, 234, '按原顺序保留区间', 'muted', 16);
    }
    rows[4][1].forEach((label, i) => {
      if (label === '·') return;
      const hot = rows[4][2].includes(i);
      segment(starts[i], 205, lengths[i], hot ? 'active' : 'edge');
      text(starts[i] + pitch * lengths[i] / 2, 236, label, hot ? 'active bold mono' : 'ink mono', 17);
    });
  }

  // Only the current reference is traced. Drawing all links would cross
  // because the first logical piece comes from the end of the book.
  function stringCover(d, f, step, frames) {
    const {text, line} = d;
    const book = frames[0].rows[3][1];
    const src = i => 116 + 56 * i;

    const merging = step >= 7, cut = step >= 3;
    const target = merging ? f.rows[1][2] : f.rows[3][2];
    const trimmed = step >= 6;
    const focus = merging ? [[0, 1], [0, 1, 2], [2], [2, 3], [2, 3], [0, 1, 2, 3]][step - 7] : trimmed ? [0, 1, 2, 3] : f.rows[1][2];
    const pieces = merging ? f.rows[4] : f.rows[5];
    const by = step === 1 || step === 7;
    const joined = step >= 11;
    const refs = joined ? [5, 6, 4, 5] : trimmed ? [5, 6, 0, 2] : [5, 6, 0, 1, 2];

    text(13, 47, 'book', 'ink mono bold', 17, 'start');
    book.forEach((letter, i) => {
      const selected = target.includes(i);
      const style = selected ? (i === 1 && step === 3 ? 'warm' : 'active') :
        i === 1 && !cut ? 'warm' : 'plain';
      text(src(i), 15, i, 'muted mono', 16);
      token(d, src(i), 48, 48, letter, style, 36, 21);
    });
    const startX = trimmed ? 151 : 115;
    const logicalX = i => startX + i * 82;
    const linked = [[1, 3], [5.5, .5], [1, 3], [1, 3], [0, 2], [2, 4], null,
      [5.5, .5], null, [0, 2], [4.5, 2.5], [4.5, 2.5], null][step];
    if (linked) {
      const [a, b] = linked;
      const whole = by || step === 2 || step === 10 || step === 11;
      const half = whole ? (step === 2 ? 80 : 52) : 21;
      const emphasis = step === 0 || step === 3 ? 'warm' : 'active';
      bracket(d, src(a) - half, src(a) + half, 78, emphasis);
      ribbon(d, src(a), 80, logicalX(b), 113, emphasis + ' thick');
    } else {
      text(273, 92, step === 6 ? '只改引用，原书不变' : f.rows[3][1][0],
        step === 6 ? 'active bold' : 'warm bold', 17);
    }

    text(13, 138, merging ? '片段' : '拼接串', 'ink bold', 16, 'start');
    refs.forEach((ref, i) => {
      const deleting = !trimmed && i === 3;
      const style = deleting ? 'warm' : focus.includes(i) ? 'active' : 'plain';
      token(d, logicalX(i), 137, 58, book[ref], style, 38, 21);
      if (deleting && cut) line(logicalX(i) - 18, 152, logicalX(i) + 18, 121, 'warm thick');
      if (!trimmed) text(logicalX(i), 174, i, deleting ? 'warm bold mono' : 'muted mono', 16);
    });
    if (trimmed) {
      const groups = joined ? [[0, 1, '[5,6]'], [2, 3, '[4,5]']] :
        [[0, 1, '[5,6]'], [2, 2, '[0,0]'], [3, 3, '[2,2]']];
      groups.forEach(([a, b, label]) => {
        const hot = focus.includes(a);
        bracket(d, logicalX(a) - 28, logicalX(b) + 28, 169, hot ? 'active' : 'edge');
        text(logicalX((a + b) / 2), 186, label, hot ? 'active mono bold' : 'muted mono', 16);
      });
    } else {
      const left = logicalX(.5), right = logicalX(3);
      text(left, 195, 'BY · [5,6]', 'muted mono', 16);
      text(right, 195, 'AXB · [0,2]', 'muted mono', 16);
    }
    const status = ['index = 3', 'BY 占两位', '3 − 2 = 1', 'cut = 0 + 1 = 1',
      '左端保留 A', '右端保留 B', '剩余 3 段', '先放入 BY', '保留分界', '单独放入 A',
      'AB 在下标 4、5', '两段合成 AB', '剩余 2 段'][step];
    text(15, 232, status, 'ink bold', 16, 'start');
    const written = pieces[1].filter(x => x !== '·');
    if (written.length) {
      const result = written.map(pair => {
        const [a, b] = JSON.parse(pair);
        return book.slice(a, b + 1).join('');
      });
      text(503, 232, '输出  ' + result.join('  |  '), 'active mono bold', 18, 'end');
    } else text(503, 232, '目标字符 X', 'warm bold', 17, 'end');
  }

  function permutation(d, f) {
    const {text, line, rect, arrow} = d;
    const [, letters, visible] = f.rows[1];
    const gaps = f.rows[3][1];
    const missing = f.rows[4][1][0];
    const x = i => 84 + i * 62;
    const first = visible[0] ?? 0;
    const last = visible.at(-1);
    const leaving = f.line === 'lose' || f.line === 'restore';
    const focus = leaving ? first - 1 : last;
    text(8, 50, 'text', 'ink mono bold', 16, 'start');
    letters.forEach((ch, i) => {
      text(x(i), 15, i, 'muted mono', 16);
      const style = i === focus && leaving ? 'warm' : visible.includes(i) ? 'active' : 'plain';
      token(d, x(i), 50, 51, ch, style, 38, 23);
    });
    if (visible.length) {
      bracket(d, x(first) - 25, x(last) + 25, 82, 'active thick').dataset.motion = 'window';
      text((x(first) + x(last)) / 2, 100, '窗口 ' + visible.map(i => letters[i]).join(''), 'active mono bold', 16).dataset.motion = 'window-name';
    } else {
      rect(x(0) - 29, 26, 182, 49, 'ghost', 6).setAttribute('style', 'fill:none');
      text(x(1), 100, '待填入 3 个字符', 'muted', 16);
    }
    if (leaving) {
      arrow(x(focus), 73, x(focus) - 18, 99, 'warm thick');
      text(x(focus) - 28, 100, '出', 'warm bold', 16, 'end');
    }
    const status = f.line === 'return' ? '起点 = ' + first :
      f.line === 'add' ? '移入 ' + letters[last] : '模式 aab';
    text(502, 100, status, 'ink mono bold', 17, 'end');
    line(15, 119, 505, 119, 'muted');
    ['a','b'].forEach((letter, i) => {
      const required = 2 - i;
      const inWindow = required - gaps[i];
      const y = 160 + i * 57;
      text(24, y, letter, 'ink mono bold', 22);
      // Required slots stay in place. Extra copies sit outside that outline.
      for (let j = 0; j < Math.max(required, inWindow); j++) {
        const style = j >= required ? 'warm' : j >= inWindow ? 'ghost' : 'active';
        token(d, 72 + j * 42, y, 36, j < inWindow ? letter : '', style, 34, 19);
      }
      const boundary = 51 + 42 * required;
      line(boundary, y - 21, boundary, y + 21, 'edge thick');
      const need = gaps[i] > 0 ? '缺 ' + gaps[i] : gaps[i] < 0 ? '多 ' + (-gaps[i]) : '刚好';
      text(194, y, need, gaps[i] === 0 ? 'active bold' : gaps[i] < 0 ? 'warm bold' : 'ink bold', 17, 'start');
      text(288, y, 'need = ' + gaps[i], 'muted mono', 16);
    });
    d.path('M348 160h9q10 0 10 10v36q0 11 -10 11h-9', 'edge');
    arrow(368, 188, 390, 188, 'edge');
    text(451, 157, 'missing', 'ink mono bold', 17);
    text(451, 194, missing, missing ? 'warm mono bold' : 'active mono bold', 32);
    text(451, 229, missing ? '只加缺口' : '全部匹配', missing ? 'muted' : 'active bold', 16);
  }

  function maximumSum(d, f) {
    const {text, rect, line, path} = d;
    const amounts = f.rows[1][1], prefix = f.rows[2][1];
    const i = f.rows[0][2][0];
    const final = f.line === 'return';
    const choosing = f.line === 'take';
    const x = j => 66 + j * 97;
    const chosen = final ? f.rows[1][2] : [];
    if (final) {
      chosen.slice(1).forEach((j, k) => {
        const from = x(chosen[k]), to = x(j);
        path(`M${from + 12} 28 Q${(from + to) / 2} -4 ${to - 12} 28`, 'active thick arrow');
      });
    }
    amounts.forEach((amount, j) => {
      const cx = x(j);
      const hot = j === i || chosen.includes(j);
      const skipping = hot && !final && f.rows[4][2][0] === 1;
      const style = hot ? (skipping ? 'warm' : 'active') : j < i ? 'soft' : 'plain';
      const roof = `M${cx - 36} 46 L${cx} 18 L${cx + 36} 46`;
      rect(cx - 29, 46, 58, 37, style, 2);
      path(roof, hot ? style + ' thick' : 'edge').style.fill =
        hot ? 'var(--db-fill)' : 'var(--db-sheet)';
      text(cx, 64, amount, tone(style) + ' mono bold', 22);
      if (final) text(cx, 108, hot ? '选取' : '跳过', hot ? 'active bold' : 'muted', 16);
      else if (prefix[j] !== '·') {
        text(cx, 108, '最优 ' + prefix[j], hot ? style + ' bold' : 'ink', 16);
      } else text(cx, 108, hot ? '当前' : '第 ' + (j + 1) + ' 间', hot ? 'active bold' : 'muted', 16);
    });
    line(16, 130, 504, 130, 'muted');
    if (final) {
      text(260, 160, '每两间选中的房屋之间至少隔一间', 'muted', 17);
      text(260, 210, chosen.map(j => amounts[j]).join(' + ') + ' = ' + prefix.at(-1),
        'active mono bold', 27);
      return;
    }
    const past = i == null || i < 2 ? 0 : prefix[i - 2];
    const recent = i == null || i < 1 ? 0 : prefix[i - 1];
    const take = i == null ? null : past + amounts[i];
    const selected = f.rows[4][2][0];
    const outcome = selected == null ? '?' : prefix[i];
    const candidate = i == null ? '当前金额' : amounts[i];
    const plus = 'prev ' + past + ' + ' + candidate + (take == null ? '' : ' = ' + take);
    const alternatives = [plus, 'best ' + recent];
    alternatives.forEach((expr, j) => {
      const y = 168 + j * 57;
      const hot = j === selected || (choosing && j === 0);
      const color = hot ? 'active' : 'muted';
      text(15, y, j === 0 ? '选' : '跳过', color + ' bold', 17, 'start');
      token(d, 188, y, 226, expr, hot ? 'active' : 'soft', 40, 17);
      path(`M306 ${y} H328 Q340 ${y} 340 ${y + (j ? -12 : 12)} V196`,
        hot ? 'active thick' : 'muted');
    });
    d.arrow(340, 196, 369, 196, outcome === '?' ? 'edge' : 'active thick');
    if (outcome === '?') {
      text(440, 168, '新 best', 'ink mono bold', 17);
      text(440, 220, '?', 'muted mono bold', 30);
    } else {
      text(440, 155, '更新后', 'muted', 16);
      text(440, 191, 'prev = ' + recent, 'ink mono', 17);
      text(440, 225, 'best = ' + outcome, 'active mono bold', 19);
    }
  }

  function topK(d, f, step, frames) {
    const {text, line, circle} = d;
    const [keys, values, state, output] = f.rows;
    const index = keys[2][0];
    const current = keys[1][index];
    const result = step >= 9;
    const slots = f.graph.nodes.map(n => n[1]);
    const min = slots[0];
    const a = state[1][0] === 'a = 空' ? '·' : '4';
    const comparing = f.line === 'compare';
    const count = slots.filter(n => n !== '·').length;
    const pairX = i => 44 + 72 * i;
    keys[1].forEach((key, i) => {
      const hot = i === index;
      const style = hot ? (key === 'a' ? 'cool' : comparing ? 'warm' : 'active') :
        result || i < index ? 'soft' : 'plain';
      token(d, pairX(i), 28, 63, key + ',' + values[1][i], style, 35, 18);
    });
    const roots = [125, 395];
    if (current) {
      ribbon(d, pairX(index), 47, roots[current === 'a' ? 0 : 1], 84,
        current === 'a' ? 'cool thick' : comparing ? 'warm dash' : 'active thick');
    }
    line(260, 90, 260, 201, 'muted dash');
    const tree = (cx, name, data, marked, fill, size) => {
      const children = [cx - 65, cx + 65];
      const occupied = value => value !== '·';
      text(cx - 98, 104, '键 ' + name, fill + ' bold mono', 18, 'start');
      text(cx + 97, 104, size + '/3', 'muted mono', 16, 'end');
      children.forEach((x, j) => {
        const style = occupied(data[j + 1]) ? marked.includes(j + 1) ? fill + ' thick' : 'edge' : 'muted dash';
        line(cx, 108, x, 174, style);
      });
      [cx, ...children].forEach((x, j) => {
        const y = j ? 174 : 108;
        const style = !occupied(data[j]) ? 'ghost' : marked.includes(j) ? fill : 'plain';
        circle(x, y, 21, style);
        text(x, y, occupied(data[j]) ? data[j] : '·', tone(style) + ' mono bold', 21);
      });
    };
    tree(roots[0], 'a', [a, '·', '·'], current === 'a' || step === 10 ? [0] : [], 'cool', a === '·' ? 0 : 1);
    const active = f.graph.nodes.flatMap(([id], i) => f.graph.active.includes(id) ? [i] : []);
    tree(roots[1], 'b', slots, active, 'active', count);
    if (result && output[1][0] !== '·') {
      text(17, 232, '输出', 'muted', 17, 'start');
      output[1].forEach((pair, i) => {
        token(d, 113 + i * 103, 232, 90, '(' + pair + ')',
          pair.startsWith('a') ? 'cool' : 'active', 36, 17);
      });
      return;
    }
    const previous = frames[Math.max(0, step - 1)].graph.nodes[0][1];
    let note = '每个键各有 3 个位置，最小值在根节点';
    if (f.line === 'push') note = current === 'a' ? 'a 的堆顶为 4，b 的堆顶仍为 7' :
      'b 已保留 ' + count + ' 个值，最小值为 ' + min;
    if (f.line === 'compare') note = values[1][index] > +min ?
      values[1][index] + ' > ' + min + '，可以替换堆顶' : values[1][index] + ' < ' + min + '，不入堆';
    if (f.line === 'replace') note = '淘汰 ' + previous + '，堆顶从 ' + previous + ' 升到 ' + min;
    if (f.line === 'keys') note = '先输出键 a，再按降序读出键 b 的值';
    text(260, 233, note, 'ink bold', 17);
  }

  Object.assign(window.DBScenes, {
    'encoder': encoder,
    'interval-range': interval,
    'string-interval-deletion': stringCover,
    'permutation-query': permutation,
    'maximum-sum': maximumSum,
    'top-k-values-per-key': topK
  });
})();
