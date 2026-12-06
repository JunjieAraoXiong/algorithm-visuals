/* From idea to code (从思路到代码): the interview reasoning that produces the final
 * solution, then the code written the way you would write it in an interview.
 *
 * Pages supply steps as JSON:
 *   <section class="section derivation" data-derivation aria-labelledby="...">
 *     <h2 id="...">从思路到代码</h2>
 *     <script type="application/json" data-derivation-steps>[ ...steps ]</script>
 *   </section>
 *
 * Step fields (all optional except phase and title):
 *   phase     "idea" | "choose" | "code" | "test" | "wrap"
 *   title     short heading for the step
 *   say       what you say out loud at this point (first person)
 *   ask       { q, a }: an interviewer question and your answer
 *   points    [string]: why, in short bullets
 *   choices   [{ option, verdict: "yes" | "no", reason }]: options you weighed
 *   code      the full code snapshot after this step (omit to keep the previous one)
 *   codeLabel caption for the code ("暴力解法", "Python", ...); sticks until changed
 *   fresh     true when the snapshot starts a different solution (no diff shown)
 *   notes     [{ match, note }]: a note under the first current line containing `match`
 *   focus     [string | number | { match, nth }]: outline current lines for a dry run: every
 *             line containing a string, a 1-based line number, or only the nth match
 * Lines added since the previous snapshot are highlighted; removed lines are shown struck
 * through for that step only. Text in `backticks` renders as inline code. */
(() => {
  const PHASES = { idea: 'Idea', choose: 'Choose', code: 'Code', test: 'Test', wrap: 'Wrap-up' };
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  const escapeHtml = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const prose = text => escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  const clean = code => code.replace(/^\n+|\s+$/g, '').split('\n').map(line => line.replace(/\s+$/, ''));

  // Line diff (longest common subsequence): [{ type: 'same' | 'add' | 'del', text }].
  function diff(previous, next) {
    const rows = previous.length, cols = next.length;
    const table = Array.from({ length: rows + 1 }, () => new Uint16Array(cols + 1));
    for (let i = rows - 1; i >= 0; i -= 1) {
      for (let j = cols - 1; j >= 0; j -= 1) {
        table[i][j] = previous[i] === next[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
      }
    }
    const ops = [];
    let i = 0, j = 0;
    while (i < rows || j < cols) {
      if (i < rows && j < cols && previous[i] === next[j]) { ops.push({ type: 'same', text: next[j] }); i += 1; j += 1; }
      // On a tie, show the removed line before its replacement, as a code review diff does.
      else if (i < rows && (j === cols || table[i + 1][j] >= table[i][j + 1])) { ops.push({ type: 'del', text: previous[i] }); i += 1; }
      else { ops.push({ type: 'add', text: next[j] }); j += 1; }
    }
    return ops;
  }

  function mount(section) {
    const source = section.querySelector('[data-derivation-steps]');
    if (!source) return;
    const steps = JSON.parse(source.textContent);
    if (!steps.length) return;

    // Resolve each step's code view once.
    let lines = [], label = '';
    const views = steps.map((step, index) => {
      if (step.codeLabel) label = step.codeLabel;
      if (typeof step.code !== 'string') return { ops: lines.map(text => ({ type: 'same', text })), label, edited: false };
      const next = clean(step.code);
      const ops = step.fresh ? next.map(text => ({ type: 'same', text }))
        : lines.length ? diff(lines, next) : next.map(text => ({ type: 'add', text }));
      lines = next;
      return { ops, label, edited: true };
    });

    const body = document.createElement('div');
    body.className = 'derivation-body';
    body.innerHTML = `
      <ol class="derivation-rail" aria-label="Walkthrough steps"></ol>
      <div class="derivation-main">
        <div class="derivation-talk" aria-live="polite">
          <p class="derivation-phase"></p>
          <h3 class="derivation-title"></h3>
          <p class="derivation-say"><span class="derivation-speaker">Me</span><span></span></p>
          <div class="derivation-ask">
            <p><span class="derivation-speaker">Interviewer</span><span></span></p>
            <p><span class="derivation-speaker">Me</span><span></span></p>
          </div>
          <ul class="derivation-points"></ul>
          <div class="derivation-choices"></div>
        </div>
        <figure class="derivation-code">
          <figcaption></figcaption>
          <pre tabindex="0" aria-label="Code so far"><code></code></pre>
        </figure>
      </div>
      <div class="derivation-transport">
        <button type="button" data-derive="previous" aria-label="思路上一步 · Previous walkthrough step">← 上一步</button>
        <output aria-live="polite"></output>
        <button type="button" data-derive="next" aria-label="思路下一步 · Next walkthrough step">下一步 →</button>
      </div>`;
    source.after(body);

    const rail = body.querySelector('.derivation-rail');
    let group = null, lastPhase = null;
    const railButtons = steps.map((step, index) => {
      if (step.phase !== lastPhase) {
        lastPhase = step.phase;
        const item = document.createElement('li');
        item.innerHTML = `<span class="derivation-rail-label">${PHASES[step.phase] || escapeHtml(step.phase)}</span><span class="derivation-rail-steps"></span>`;
        rail.append(item);
        group = item.querySelector('.derivation-rail-steps');
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = String(index + 1);
      button.title = step.title.replace(/`/g, '');
      button.setAttribute('aria-label', `Step ${index + 1}: ${button.title}`);
      button.addEventListener('click', () => show(index));
      group.append(button);
      return button;
    });

    const el = selector => body.querySelector(selector);
    const codeBox = el('.derivation-code pre');
    let current = -1;

    function renderCode(step, view, animate) {
      const notes = new Map();
      for (const { match, note } of step.notes || []) {
        const index = view.ops.findIndex((op, i) => op.type !== 'del' && op.text.includes(match) && !notes.has(i));
        if (index >= 0) notes.set(index, note);
      }
      // focus entries: a substring (every matching line), a 1-based line number, or
      // { match, nth } for only the nth line containing `match` (when lines repeat).
      const focusLines = new Set();
      const current = view.ops.map((op, index) => ({ op, index })).filter(({ op }) => op.type !== 'del');
      for (const entry of step.focus || []) {
        if (typeof entry === 'number') { if (current[entry - 1]) focusLines.add(current[entry - 1].index); }
        else if (typeof entry === 'string') current.filter(({ op }) => op.text.includes(entry)).forEach(({ index }) => focusLines.add(index));
        else if (entry?.match) {
          const hit = current.filter(({ op }) => op.text.includes(entry.match))[(entry.nth || 1) - 1];
          if (hit) focusLines.add(hit.index);
        }
      }
      let number = 0, added = 0, removed = 0, order = 0;
      const html = view.ops.map((op, index) => {
        if (op.type === 'del') {
          removed += 1;
          return `<span class="derivation-line is-removed" data-line-number="−">${escapeHtml(op.text) || ' '}</span>`;
        }
        number += 1;
        const classes = ['derivation-line'];
        let style = '';
        if (op.type === 'add') {
          added += 1;
          classes.push('is-new');
          if (animate) { classes.push('is-typing'); style = ` style="animation-delay:${Math.min(order, 12) * 45}ms"`; order += 1; }
        }
        if (focusLines.has(index)) classes.push('is-focus');
        const line = `<span class="${classes.join(' ')}" data-line-number="${number}"${style}>${escapeHtml(op.text) || ' '}</span>`;
        return notes.has(index) ? `${line}<span class="derivation-note">${prose(notes.get(index))}</span>` : line;
      }).join('');
      el('.derivation-code code').innerHTML = html;
      const parts = [view.label || 'Code'];
      if (added) parts.push(`+${added} line${added === 1 ? '' : 's'}`);
      if (removed) parts.push(`−${removed} line${removed === 1 ? '' : 's'}`);
      el('.derivation-code figcaption').textContent = parts.join(' · ');
      const target = codeBox.querySelector('.is-removed, .is-new, .is-focus');
      if (target) codeBox.scrollTop = Math.max(0, target.offsetTop - codeBox.clientHeight / 3);
      else if (view.edited) codeBox.scrollTop = 0;
    }

    function show(index) {
      index = Math.max(0, Math.min(steps.length - 1, index));
      if (index === current) return;
      const forwardOne = index === current + 1;
      current = index;
      const step = steps[index], view = views[index];

      el('.derivation-phase').textContent = `${PHASES[step.phase] || step.phase} · ${index + 1}`;
      el('.derivation-title').innerHTML = prose(step.title);
      const say = el('.derivation-say');
      say.hidden = !step.say;
      say.lastElementChild.innerHTML = step.say ? prose(step.say) : '';
      const ask = el('.derivation-ask');
      ask.hidden = !step.ask;
      ask.children[0].lastElementChild.innerHTML = step.ask ? prose(step.ask.q) : '';
      ask.children[1].lastElementChild.innerHTML = step.ask ? prose(step.ask.a) : '';
      const points = el('.derivation-points');
      points.hidden = !step.points?.length;
      points.innerHTML = (step.points || []).map(point => `<li>${prose(point)}</li>`).join('');
      const choices = el('.derivation-choices');
      choices.hidden = !step.choices?.length;
      choices.innerHTML = (step.choices || []).map(choice => `
        <div class="derivation-choice" data-verdict="${choice.verdict === 'yes' ? 'yes' : 'no'}">
          <span class="derivation-verdict">${choice.verdict === 'yes' ? '✓ Chosen' : '✗ Rejected'}</span>
          <strong>${prose(choice.option)}</strong>
          <span>${prose(choice.reason)}</span>
        </div>`).join('');

      const figure = el('.derivation-code');
      figure.hidden = !view.ops.length;
      body.classList.toggle('has-code', view.ops.length > 0);
      if (view.ops.length) renderCode(step, view, forwardOne && view.edited && !reduceMotion?.matches);

      railButtons.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
        button.classList.toggle('is-done', i < index);
      });
      const previous = el('[data-derive="previous"]');
      const next = el('[data-derive="next"]');
      // A focused button that becomes disabled drops focus to <body>, which
      // would end keyboard stepping; hand focus to the other button first.
      const active = document.activeElement;
      previous.disabled = index === 0;
      next.disabled = index === steps.length - 1;
      if (active === previous && previous.disabled) next.focus();
      else if (active === next && next.disabled) previous.focus();
      el('.derivation-transport output').textContent = `步骤 ${index + 1} / ${steps.length}`;
    }

    el('[data-derive="previous"]').addEventListener('click', () => show(current - 1));
    el('[data-derive="next"]').addEventListener('click', () => show(current + 1));
    section.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
      const moves = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: steps.length - 1 };
      if (!(event.key in moves)) return;
      event.preventDefault();
      show(moves[event.key]);
    });
    section.derivation = { show, get step() { return current; }, get count() { return steps.length; } };
    show(0);
  }

  const start = () => document.querySelectorAll('[data-derivation]').forEach(mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
