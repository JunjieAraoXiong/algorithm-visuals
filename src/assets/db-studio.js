/* Playback is an extra input to the existing trace. The shared controller
   still owns the URL, saved position, keyboard, source and step boundaries. */
(() => {
  'use strict';
  const root = document.querySelector('[data-learning-layout]');
  const slug = document.body.dataset.dbLesson;
  const panel = root.querySelector('[data-animation-panel]');
  const note = panel.querySelector('.operation');
  const scene = panel.querySelector('.db-scene');
  const lines = [...root.querySelectorAll('.code-line')];
  const byKey = new Map(lines.map((line, i) => [line.dataset.sourceKey, {
    number: i + 1, expression: line.textContent.trim()
  }]));
  const bar = document.createElement('div');
  bar.className = 'db-player';
  bar.innerHTML = `<button type="button" data-play title="自动播放" aria-label="自动播放">
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3 L17 10 5 17Z"/></svg></button>
    <div class="db-track"><input type="range" aria-label="演示进度" min="0" step="1"></div>
    <button type="button" data-pivot>关键一步</button>
    <button type="button" data-restart title="回到第一步" aria-label="回到第一步">
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 9a7 7 0 1 1 1 5 M3 3v6h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>`;
  const play = bar.querySelector('[data-play]');
  const range = bar.querySelector('input');
  const restart = bar.querySelector('[data-restart]');
  const pivot = bar.querySelector('[data-pivot]');
  const stepHeading = document.createElement('div');
  stepHeading.className = 'db-step-heading';
  const name = document.createElement('strong');
  const lineNo = document.createElement('span');
  stepHeading.append(name, lineNo);
  note.prepend(stepHeading);
  note.before(bar);
  let timer;
  let trace;
  let previousStep = null;
  function setPlaying(playing) {
    clearInterval(timer);
    timer = null;
    if (playing) {
      if (trace.step === trace.frames.length - 1) trace.showStep(0);
      timer = setInterval(() => trace.showStep(trace.step + 1), 3400);
    }
    play.title = playing ? '暂停' : '自动播放';
    play.setAttribute('aria-label', play.title);
    play.querySelector('path').setAttribute('d', playing
      ? 'M4 3H8V17H4Z M12 3H16V17H12Z' : 'M5 3 L17 10 5 17Z');
  }
  play.addEventListener('click', () => setPlaying(!timer));
  pivot.addEventListener('click', () => {
    setPlaying(false);
    if (previousStep != null) {
      trace.showStep(previousStep);
    } else {
      previousStep = trace.step;
      trace.showStep(Number(document.body.dataset.focusStep) - 1);
    }
  });
  restart.addEventListener('click', () => { setPlaying(false); trace.showStep(0); });
  range.addEventListener('input', () => { setPlaying(false); trace.showStep(Number(range.value)); });
  for (const event of ['pointerdown', 'keydown', 'change']) {
    root.addEventListener(event, e => {
      if (timer && e.isTrusted && !play.contains(e.target)) setPlaying(false);
    }, true);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setPlaying(false);
  });
  function update(step, total, label, number) {
    if (timer && step === total - 1) setPlaying(false);
    const focus = Number(document.body.dataset.focusStep);
    const atPivot = step + 1 === focus;
    if (!atPivot) previousStep = null;
    pivot.disabled = atPivot && previousStep == null;
    pivot.textContent = previousStep != null ? '返回原步' : '关键一步';
    pivot.title = previousStep != null ? '回到第 ' + (previousStep + 1) + ' 步' : '跳到第 ' + focus + ' 步';
    pivot.setAttribute('aria-label', pivot.textContent + '，' + pivot.title);
    range.max = total - 1;
    range.value = step;
    range.parentElement.style.setProperty('--played', (100 * step / Math.max(1, total - 1)) + '%');
    range.setAttribute('aria-valuetext', `第 ${step + 1} 步，${label}`);
    restart.disabled = step === 0;
    name.textContent = label;
    lineNo.textContent = number ? '第 ' + number + ' 行' : '';
  }
  function describe(frame) {
    const rows = frame.rows.map(([key, entries]) => key + '，' + entries.join('、'));
    return [frame.note, ...rows].join(' ');
  }
  let lastStep;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function paint(svg, step) {
    const animate = !reduced.matches && Math.abs(lastStep - step) === 1;
    lastStep = step;
    const from = new Map();
    if (animate) {
      for (const node of scene.querySelectorAll('[data-motion]')) {
        from.set(node.dataset.motion, node.getBBox());
      }
    }
    scene.replaceChildren(svg);
    if (!animate) return;
    // Only follow the same object between adjacent steps. A seek installs
    // the exact destination immediately, without inventing a path to it.
    for (const node of svg.querySelectorAll('[data-motion]')) {
      const old = from.get(node.dataset.motion);
      if (!old) continue;
      const box = node.getBBox();
      const dx = old.x - box.x, dy = old.y - box.y;
      if (!dx && !dy) continue;
      node.animate([{transform: `translate(${dx}px, ${dy}px)`}, {transform: 'none'}],
        {duration: 250, easing: 'ease-out'});
    }
  }
  function drawScene({frame, step, frames}) {
    const {number, expression} = byKey.get(frame.line);
    const draw = window.createDBDrawing(frame.stepLabel, describe(frame));
    window.DBScenes[slug](draw, frame, step, frames);
    paint(draw.svg, step);
    note.querySelector('code').textContent = expression;
    note.querySelector('p').textContent = frame.note;
    update(step, frames.length, frame.stepLabel, number);
  }
  if (scene) {
    const frames = JSON.parse(document.querySelector('[data-trace-frames]').textContent);
    trace = window.AlgorithmVisualCore.createTrace({
      root, cloneState: state => state,
      getFrameSourceKeys: frame => [frame.line],
      formatStepOption: (frame, i) => (i + 1) + '. ' + frame.stepLabel,
      onRender: drawScene
    });
    trace.setFrames(frames);
  } else {
    // TimeMap retains its movable pointers, alternative inputs and own renderer.
    const select = root.querySelector('[data-step-select]');
    trace = {
      get frames() { return select.options; },
      get step() { return select.selectedIndex; },
      showStep(step) {
        select.selectedIndex = step;
        select.dispatchEvent(new Event('change', {bubbles:true}));
      }
    };
    const sync = () => {
      const label = panel.querySelector('[data-phase]').textContent;
      const line = root.querySelector('[aria-current="step"].code-line');
      update(trace.step, trace.frames.length, label, line && lines.indexOf(line) + 1);
    };
    new MutationObserver(sync).observe(root.querySelector('[data-count]'), {childList:true, subtree:true});
    sync();
  }

  // Decorate text nodes only, preserving indentation spans and source keys.
  const tokens = /(#.*$|"""[^"]*"""|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:class|def|return|if|else|elif|in|not|and|or|for|from|import|as|yield|break|continue|while|raise|is|pass|None|True|False|define|declare|call|store|load|br|icmp|ret|alloca|label|i32|ptr)\b|\b\d+\b|\b[A-Za-z_]\w*(?=\())/g;
  for (const line of lines) {
    for (const node of [...line.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const pieces = node.data.split(tokens);
      if (pieces.length === 1) continue;
      const content = pieces.map((part,i) => {
        if (i % 2 === 0) return part;
        const token = document.createElement('span');
        const kind = part.startsWith('#') || part.startsWith('"""') ? 'comment'
          : /^['"0-9]/.test(part) ? 'literal'
          : pieces[i+1].startsWith('(') ? 'fn' : 'keyword';
        token.className = 'db-' + kind;
        token.textContent = part;
        return token;
      });
      node.replaceWith(...content);
    }
  }
})();
