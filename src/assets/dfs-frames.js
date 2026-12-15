/* The trace owns the values. Each row is one call's snapshot, including suspended callers. */
(() => {
  'use strict';

  const labels = {active: '执行中', hit: '命中缓存', return: '返回', write: '写入缓存', done: '完成'};
  const pair = (a, b) => a == null || b == null ? '—' : '(' + a + ',' + b + ')';

  function cell(row, text, scope) {
    const item = document.createElement(scope ? 'th' : 'td');
    if (scope) item.scope = scope;
    item.textContent = text ?? '—';
    row.append(item);
    return item;
  }

  function render(container, {frames, result, standalone, returned, status = 'active'}) {
    const table = document.createElement('table');
    table.setAttribute('aria-label', '调用栈，栈顶在上。每层 dfs(r,c) 都有自己的 best。');
    const header = table.createTHead().insertRow();
    for (const name of ['调用栈', '值', 'best', 'dr,dc', 'nr,nc', '状态']) cell(header, name, 'col');
    const body = table.createTBody();

    for (let i = frames.length - 1; i >= 0; i--) {
      const {r, c, value, best, dr, dc, nr, nc} = frames[i];
      const row = body.insertRow();
      row.dataset.frame = r + ',' + c;
      cell(row, 'dfs' + pair(r, c), 'row');
      cell(row, value);
      cell(row, best).dataset.frameBest = '';
      cell(row, pair(dr, dc));
      cell(row, pair(nr, nc));
      cell(row, '等待');
    }

    if (!standalone) {
      const main = body.insertRow();
      cell(main, 'main()', 'row');
      cell(main, 'result = ' + (result ?? '—')).colSpan = 4;
      cell(main, '等待');
    }

    const top = body.rows[0];
    if (top) {
      top.dataset.current = status;
      const state = top.lastElementChild;
      state.textContent = labels[status];
      if (returned) {
        const length = document.createElement('b');
        length.textContent = returned.length;
        state.replaceChildren('收到 ', length);
        state.setAttribute('aria-label', '收到 dfs' + pair(returned.r, returned.c) + ' 返回的长度 ' + returned.length);

        // Animate only an actual pop, never a jump, resize or rewind to this frame.
        const old = container.querySelectorAll('[data-frame]');
        if (old.length === frames.length + 1 &&
            old[0].dataset.frame === returned.r + ',' + returned.c &&
            old[1]?.dataset.frame === top.dataset.frame) {
          table.dataset.popped = 'dfs' + pair(returned.r, returned.c) + ' 返回';
        }
      }
    } else {
      cell(body.insertRow(), returned ? '返回 ' + returned.length : '调用栈为空').colSpan = 6;
    }

    // Replacing the table also cancels the previous transition during rapid stepping.
    container.replaceChildren(table);
  }

  window.AlgorithmDfsFrames = {render};
})();
