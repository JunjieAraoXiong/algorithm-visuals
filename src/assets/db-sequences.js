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

  // The register sits directly below its block, so each 2-bit group lines up
  // with the value that wrote it (or that it restores).
  function encoder(d, f, step) {
    const {text, path} = d;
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
    const register = packed && (decode || step >= 8);
    text(14, 15, decode ? '还原流' : '输入流', 'ink bold', 17, 'start');
    text(506, 15, decode ? '已还原 ' + read + ' / 19' :
      cursor >= 0 ? 'pending = ' + stream[cursor] : tail ? 'pending = None' : 'width = 2',
      cursor >= 0 ? 'warm mono bold' : 'muted mono', 17, 'end');

    stream.forEach((value, i) => {
      const current = i >= base && i < base + count;
      const style = decode ? (i >= read ? 'ghost' : current ? 'active' : 'soft') :
        i === cursor ? 'warm' : current && step > 0 ? 'active' : 'plain';
      token(d, x(i), 50, 24, decode && i >= read ? '' : value, style, 32, 17);
    });
    bracket(d, x(base) - 11, x(base + count - 1) + 11, 78,
      step === 0 || step === 6 ? 'muted dash' : 'active thick');

    if (register) {
      const cell = i => 236 + 34 * i;
      const groups = decode ? rows[2][1] : rows[1][1];
      const chosen = decode ? [digit] : rows[1][2];
      const hot = decode ? 'warm' : 'active';
      token(d, 88, 131, 140, decode ? 'mask = 0b11' : 'BP · 逐个写位', decode ? 'plain' : 'active', 36, 17);
      text(212, 131, decode ? 'data' : 'bits', 'ink mono bold', 17, 'end');
      // Draw quiet cells first so a highlighted border is never covered.
      const order = groups.map((_, i) => i).sort((a, b) => chosen.includes(a) - chosen.includes(b));
      order.forEach(i => {
        const done = groups[i] !== '·';
        const style = !done ? 'ghost' : chosen.includes(i) ? hot : 'soft';
        d.rect(cell(i) - 17, 113, 34, 36, style, 0);
        if (done) d.text(cell(i), 131, groups[i], tone(style) + ' mono bold', 18);
      });
      chosen.forEach(i => decode ?
        ribbon(d, cell(i), 112, x(base + i), 82, 'warm thick') :
        ribbon(d, x(base + i), 81, cell(i), 112, 'active thick'));
      if (decode) {
        const shift = rows[1][1][digit];
        text(212, 163, '位移', 'muted', 17, 'end');
        rows[1][1].forEach((s, i) => text(cell(i), 163, s, i === digit ? 'warm mono bold' : 'muted mono', 17));
        text(355, 192, '(6939 >> ' + shift + ') & 3 = ' + ((6939 >> shift) & 3), 'ink mono bold', 18);
      } else {
        text(355, 172, rows[3][1][0] + (key === 'bp' ? ' · len = 8' : ''), 'ink mono bold', 19);
      }
    } else if (decode) {
      const value = stream[base];
      const center = (x(base) + x(base + count - 1)) / 2;
      ribbon(d, 260, 112, center, 81, 'active thick');
      token(d, 260, 135, 190, '值 ' + value + ' × ' + count + ' 次', 'active', 38, 20);
      ribbon(d, tail ? 415 : 135, 212, 260, 157, 'active');
    } else {
      // Only the mixed block has a separate test frame; other blocks are known equal.
      const verdict = packed ? (step === 7 ? 'bp' : null) : step === 0 ? null : 'rle';
      const source = (x(base) + x(base + count - 1)) / 2;
      if (tail) path('M479 81 V85 H146 Q128 85 128 101 V119', 'active arrow');
      else ribbon(d, source, 81, packed ? 190 : 128, 119, verdict ? 'active' : 'muted dash');
      const ask = verdict === 'bp' ? '0 ≠ 1 · 不全相同' : verdict ? '相同值 ' + stream[base] + ' × ' + count : '块内全相同？';
      token(d, 128, 146, 200, ask, verdict ? 'active' : 'plain', 46, 19);
      const rle = verdict === 'rle', bp = verdict === 'bp';
      path('M229 146 H254 Q266 146 266 134 V121 Q266 111 278 111 H313',
        rle ? 'active thick arrow' : bp ? 'muted dash arrow' : 'edge arrow');
      path('M229 146 H254 Q266 146 266 158 V171 Q266 181 278 181 H313',
        bp ? 'active thick arrow' : rle ? 'muted dash arrow' : 'edge arrow');
      token(d, 409, 111, 178, 'RLE · 记次数', rle ? 'active' : bp ? 'ghost' : 'plain');
      token(d, 409, 181, 178, 'BP · 逐个写位', bp ? 'active' : rle ? 'ghost' : 'plain');
      text(293, 128, '是', rle ? 'active' : 'muted', 17);
      text(293, 164, '否', bp ? 'active' : 'muted', 17);
    }
    const [, blocks, changed] = decode ? rows[0] : rows[4];
    text(14, 231, '编码块', 'muted', 17, 'start');
    blocks.forEach((b, i) => {
      const cx = 135 + i * 140;
      if (b === '·') d.rect(cx - 65, 213, 130, 36, 'ghost', 5);
      else token(d, cx, 231, 130, b, changed.includes(i) ? 'active' : 'soft', 36, 17);
    });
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
    text(14, 22, '输入', 'muted', 17, 'start');
    text(14, 74, '整数', 'muted', 17, 'start');
    text(14, 112, '下标', 'muted', 17, 'start');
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
    const equations = ['idx = 4', 'idx 4 ≥ size 2', 'append [8,10)', 'idx = 4 − 2 = 2',
      'idx 2 < size 4', 'point = 1 + 2 = 3', '[start, point) = [1,3)', '[point+1, end) = [4,5)',
      'append [12,13)', '7 − 1 = 6 个整数'];
    text(16, 155, equations[step], 'ink mono bold', 18, 'start');
    if (step < 5) {
      const start = step >= 3 ? 2 : 0;
      bracket(d, mapped[start] - 14, mapped[target] + 14, 136, 'warm');
      text(mapped[target] + 22, 139, '偏移 ' + (target - start), 'warm bold', 17, 'start');
    } else {
      // The cut stays marked, but only the step that computes it is emphasized.
      const now = step === 5 ? 'warm' : 'muted';
      d.arrow(mapped[target], 130, mapped[target], 181, now + ' dash');
      text(mapped[target] + 15, 155, step === 5 ? '删除 3' : '已删 3', now + ' bold', 17, 'start');
    }
    text(14, 205, '输出', 'muted', 17, 'start');
    const starts = [origins[0], origins[1], origins[1] + pitch * 3, origins[2]];
    const lengths = [2, 2, 1, 1];
    if (step < 2) {
      line(77, 205, 495, 205, 'muted dash');
      text(282, 234, '按原顺序保留区间', 'muted', 17);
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
    // A failed find has no matching span in the book, so nothing there is marked.
    const missed = step === 8 || step === 12;
    const target = missed ? [] : merging ? f.rows[1][2] : f.rows[3][2];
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
      text(src(i), 15, i, 'muted mono', 17);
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
      text(273, 92, {6: '只改引用，原书不变', 8: 'BYA 不在 book 中', 12: 'BYAB 不在 book 中'}[step],
        step === 6 ? 'active bold' : 'warm bold', 17);
    }

    text(13, 138, merging ? '片段' : '拼接串', 'ink bold', 17, 'start');
    refs.forEach((ref, i) => {
      const deleting = !trimmed && i === 3;
      const style = deleting ? 'warm' : focus.includes(i) ? 'active' : 'plain';
      token(d, logicalX(i), 137, 58, book[ref], style, 38, 21);
      if (deleting && cut) line(logicalX(i) - 18, 152, logicalX(i) + 18, 121, 'warm thick');
      if (!trimmed) text(logicalX(i), 174, i, deleting ? 'warm bold mono' : 'muted mono', 17);
    });
    if (trimmed) {
      const groups = joined ? [[0, 1, '[5,6]'], [2, 3, '[4,5]']] :
        [[0, 1, '[5,6]'], [2, 2, '[0,0]'], [3, 3, '[2,2]']];
      groups.forEach(([a, b, label]) => {
        const hot = focus.includes(a);
        bracket(d, logicalX(a) - 28, logicalX(b) + 28, 169, hot ? 'active' : 'edge');
        text(logicalX((a + b) / 2), 187, label, hot ? 'active mono bold' : 'muted mono', 17);
      });
    } else {
      const left = logicalX(.5), right = logicalX(3);
      text(left, 196, 'BY · [5,6]', step === 1 ? 'active mono bold' : 'muted mono', 17);
      text(right, 196, 'AXB · [0,2]', step === 2 ? 'active mono bold' : 'muted mono', 17);
    }
    const status = ['index = 3', 'index 3 ≥ size 2', 'index = 3 − 2 = 1', 'cut = 0 + 1 = 1',
      '[start, cut−1] = [0,0]', '[cut+1, end] = [2,2]', 'return 3 段', 'append [5,6]',
      'find(BYA) = −1', 'append [0,0]', 'pos = find(AB) = 4', 'result[-1] = [4,5]',
      'return 2 段'][step];
    text(15, 232, status, 'ink mono bold', 17, 'start');
    const written = pieces[1].filter(x => x !== '·');
    if (written.length) {
      const result = written.map(pair => {
        const [a, b] = JSON.parse(pair);
        return book.slice(a, b + 1).join('');
      });
      text(503, 232, '输出  ' + result.join('  |  '), 'active mono bold', 18, 'end');
    } else text(503, 232, '目标字符 X', 'warm bold', 17, 'end');
  }

  function permutation(d, f, step, frames) {
    const {text, line, rect, arrow} = d;
    const [, letters, visible] = f.rows[1];
    const gaps = f.rows[3][1];
    const missing = f.rows[4][1][0];
    const x = i => 84 + i * 62;
    const first = visible[0] ?? 0;
    const last = visible.at(-1);
    const leaving = f.line === 'lose' || f.line === 'restore';
    const focus = leaving ? first - 1 : last;
    text(8, 50, 'text', 'ink mono bold', 17, 'start');
    letters.forEach((ch, i) => {
      text(x(i), 15, i, 'muted mono', 17);
      const style = i === focus && leaving ? 'warm' : visible.includes(i) ? 'active' : 'plain';
      token(d, x(i), 50, 51, ch, style, 38, 23);
    });
    if (visible.length) {
      bracket(d, x(first) - 25, x(last) + 25, 82, 'active thick').dataset.motion = 'window';
      text((x(first) + x(last)) / 2, 100, '窗口 ' + visible.map(i => letters[i]).join(''), 'active mono bold', 17).dataset.motion = 'window-name';
    } else {
      rect(x(0) - 29, 26, 182, 49, 'ghost', 6).setAttribute('style', 'fill:none');
      text(x(1), 100, '待填入 3 个字符', 'muted', 17);
    }
    if (leaving) {
      arrow(x(focus), 73, x(focus) - 18, 99, 'warm thick');
      text(x(focus) - 28, 100, '出', 'warm bold', 17, 'end');
    }
    const status = f.line === 'return' ? '起点 = ' + first :
      f.line === 'add' ? '移入 ' + letters[last] : leaving ? '移出 ' + letters[focus] : '模式 aab';
    text(502, 100, status, leaving ? 'warm mono bold' : 'ink mono bold', 17, 'end');
    // Only the count touched by this line is emphasized.
    const touched = f.line === 'missing' || f.line === 'return' ? -1 : f.rows[3][2][0];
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
      text(288, y, 'need = ' + gaps[i], i === touched ? 'ink mono bold' : 'muted mono', 17);
    });
    d.path('M348 160h9q10 0 10 10v36q0 11 -10 11h-9', 'edge');
    arrow(368, 188, 390, 188, 'edge');
    text(451, 157, 'missing', 'ink mono bold', 17);
    text(451, 194, missing, missing ? 'warm mono bold' : 'active mono bold', 32);
    const before = step ? frames[step - 1].rows[4][1][0] : missing;
    text(451, 229, !step ? '正 need 之和' : !missing ? '全部匹配' :
      before !== missing ? before + ' → ' + missing : '保持不变',
      missing ? 'muted' : 'active bold', 17);
  }

  // prev and best are drawn as labels under the prefix they summarize, so the
  // one-house gap between them is visible. Column -1 is the empty prefix.
  function maximumSum(d, f, step) {
    const {text, rect, line, path} = d;
    const amounts = f.rows[1][1], prefix = f.rows[2][1];
    const i = f.rows[0][2][0];
    const final = f.line === 'return';
    const x = j => 122 + j * 88;
    const chosen = final ? f.rows[1][2] : [];
    if (final) {
      chosen.slice(1).forEach((j, k) => {
        const from = x(chosen[k]), to = x(j);
        path(`M${from + 12} 22 Q${(from + to) / 2} -6 ${to - 12} 22`, 'active thick arrow');
      });
    }
    rect(x(-1) - 20, 38, 40, 37, 'ghost', 2);
    text(x(-1), 57, 0, 'muted mono bold', 20);
    text(x(-1), 96, '空', 'muted', 17);
    amounts.forEach((amount, j) => {
      const cx = x(j);
      const hot = j === i || chosen.includes(j);
      const skipping = hot && !final && f.rows[4][2][0] === 1;
      const style = hot ? (skipping ? 'warm' : 'active') : j < i ? 'soft' : 'plain';
      const roof = `M${cx - 36} 38 L${cx} 10 L${cx + 36} 38`;
      rect(cx - 29, 38, 58, 37, style, 2);
      path(roof, hot ? style + ' thick' : 'edge').style.fill =
        hot ? 'var(--db-fill)' : 'var(--db-sheet)';
      text(cx, 57, amount, tone(style) + ' mono bold', 22);
      if (final) text(cx, 96, hot ? '选取' : '跳过', hot ? 'active bold' : 'muted', 17);
      else if (prefix[j] !== '·') {
        text(cx, 96, '最优 ' + prefix[j], hot ? style + ' bold' : 'ink', 17);
      } else text(cx, 96, hot ? '当前' : '第 ' + (j + 1) + ' 间', hot ? 'active bold' : 'muted', 17);
    });
    if (final) {
      line(16, 152, 504, 152, 'muted');
      text(260, 184, '每两间选中的房屋之间至少隔一间', 'muted', 17);
      text(260, 228, chosen.map(j => amounts[j]).join(' + ') + ' = ' + prefix.at(-1),
        'active mono bold', 27);
      return;
    }
    const after = f.line === 'update';
    const at = i == null ? -1 : i;
    const places = {prev: Math.max(-1, after ? at - 1 : at - 2), best: Math.max(-1, after ? at : at - 1)};
    Object.entries(places).forEach(([name, j]) => {
      const y = name === 'prev' && places.prev === places.best ? 151 : 126;
      rect(x(j) - 24, y - 11, 48, 22, 'plain', 4).dataset.motion = name + '-box';
      text(x(j), y, name, 'ink mono', 17).dataset.motion = name + '-text';
    });
    line(16, 170, 504, 170, 'muted');
    const past = i == null || i < 2 ? 0 : prefix[i - 2];
    const recent = i == null || i < 1 ? 0 : prefix[i - 1];
    const take = i == null ? null : past + amounts[i];
    const selected = f.rows[4][2][0];
    const outcome = selected == null ? '?' : prefix[i];
    const candidate = i == null ? '当前金额' : amounts[i];
    const plus = 'prev ' + past + ' + ' + candidate + (take == null ? '' : ' = ' + take);
    [plus, 'best ' + recent].forEach((expr, j) => {
      const y = 193 + j * 44;
      const hot = j === selected || (f.line === 'take' && j === 0);
      text(15, y, j === 0 ? '选' : '跳过', (hot ? 'active' : 'muted') + ' bold', 17, 'start');
      token(d, 188, y, 226, expr, hot ? 'active' : 'soft', 34, 17);
      path(`M306 ${y} H328 Q340 ${y} 340 ${y + (j ? -12 : 12)} V215`,
        hot ? 'active thick' : 'muted');
    });
    d.arrow(340, 215, 369, 215, outcome === '?' ? 'edge' : 'active thick');
    if (outcome === '?') {
      text(440, 193, '新 best', 'ink mono bold', 17);
      text(440, 235, '?', 'muted mono bold', 30);
    } else {
      text(440, 184, '更新后', 'muted', 17);
      text(440, 211, 'prev = ' + recent, 'ink mono', 17);
      text(440, 240, 'best = ' + outcome, 'active mono bold', 19);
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
    const tree = (cx, name, data, marked, fill, size, tint = fill) => {
      const children = [cx - 65, cx + 65];
      const occupied = value => value !== '·';
      text(cx - 98, 104, '键 ' + name, tint + ' bold mono', 18, 'start');
      text(cx + 97, 104, size + '/3', 'muted mono', 17, 'end');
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
    // A comparison reads the root; it changes nothing until replace.
    tree(roots[1], 'b', slots, active, comparing ? 'warm' : 'active', count, 'active');
    if (result && output[1][0] !== '·') {
      const before = frames[step - 1].rows[3][1].filter(pair => pair !== '·').length;
      text(17, 232, '输出', 'muted', 17, 'start');
      output[1].forEach((pair, i) => {
        token(d, 113 + i * 103, 232, 90, '(' + pair + ')',
          i < before ? 'soft' : pair.startsWith('a') ? 'cool' : 'active', 36, 17);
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
