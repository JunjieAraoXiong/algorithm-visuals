window.createWordLadder = function createWordLadder(root, program, trace) {
  'use strict';
  const {examples, wildcard, execute, concepts} = window.WordLadderTrace;
  const find = selector => root.querySelector(selector);
  const example = find('[data-example]');
  const run = find('[data-run]');
  const predict = find('[data-predict]');
  const quiz = find('[data-quiz]');
  const lines = Array.from(program.children);
  const statements = new Map(lines.map(line => [line.dataset.sourceKey, line.textContent.trim()]));
  const panels = Array.from(root.querySelectorAll('[data-panel]'));
  const modes = Array.from(root.querySelectorAll('[data-mode]'));
  const params = new URLSearchParams(location.search);
  example.value = Object.hasOwn(examples, params.get('example')) ? params.get('example') : 'classic';
  let mode = params.get('mode') === 'concept' ? 'concept' : 'execution';
  let panel = panels.some(b => b.dataset.panel === params.get('panel')) ? params.get('panel') : null;
  predict.checked = params.get('predict') === '1';
  const responses = new Map();
  const blocks = [];
  for (const line of lines) {
    if (line.classList.contains('plan')) blocks.push([]);
    else if (blocks.length && line.dataset.sourceKey !== 'w-comment') blocks.at(-1).push(line.dataset.sourceKey);
  }

  function plan(frames) {
    const first = key => frames.find(frame => frame.key === key);
    const sample = (key, test) => frames.find(frame => frame.key === key && test(frame.state)) || first(key);
    const finish = frames.at(-1);
    const opening = {
      part: 0, stepLabel: '面试思路', sourceKeys: ['w-def'], state: finish.state,
      indexPreview: first('res')?.state,
      expression: 'BFS + Wildcard Patterns',
      note: 'Each word is a node. I’ll group words by wildcard pattern to find one-letter neighbors. Each move costs one step, so BFS finds the shortest sequence. I’ll count the starting word as one.'
    };
    const parts = [
      ['先确认终点存在', first('check'), 'check', '只检查 endWord。beginWord 可以在词表之外，第一次转换的结果必须在词表里。'],
      ['按通配符模式分桶', sample('store', s => s.graph['*ot']?.length === 3), 'store',
        '遍历 wordList，把每个位置依次替换成 *。两个不同的词若共享同一个模式，就恰好只差一个字母。'],
      ['起点入队，长度从 1 开始', first('res'), 'res',
        'queue 决定先处理哪个词，visited 记录已经发现的词。res 数序列中的单词，起点已经占一个。'],
      ['固定这一层的大小', sample('level', s => s.queue.length > 1), 'level',
        '进入 for 时只读一次队列长度。新发现的词留给下一层，取出终点时返回这一层的 res。'],
      ['用当前词的模式查桶', sample('pattern', s => s.pattern === 'h*t'), 'pattern',
        'hit 的模式依次是 *it、h*t、hi*。查 h*t 能找到 hot，即使建桶时从来没有加入过 hit。'],
      ['访问邻居，扫完再清空', sample('append', s => s.nei === 'lot'), 'clear',
        '每个新词先加入 visited 再入队。扫完整个桶才清空它，不能只取第一个邻居。整层结束后才增加 res。']
    ];
    return [opening, ...parts.map(([title, frame, key, note], index) => ({
      part: index + 1, stepLabel: `Part ${index + 1} · ${title}`, sourceKeys: blocks[index],
      state: frame?.state || frames[0].state, expression: statements.get('w-' + key),
      panel: frame && [1, 4, 5].includes(index) ? 'patterns' : 'graph',
      note: frame ? note : '本例会在第一步返回 0。' + note
    })), ...frames];
  }

  function prediction(frame) {
    if (frame.part !== undefined) return;
    const {key, state} = frame;
    if (key === 'res') return {
      prompt: '还没改过字母，起点已经在队列里。res 应该从几开始？', choices: ['0', '1', '2'], answer: '1'
    };
    if (key === 'pattern' && state.word === 'hit' && state.i === 1) return {
      prompt: '把 hit 中下标 1 的字母替换成 *，会查哪个桶？', choices: ['*it', 'h*t', 'hi*'], answer: 'h*t'
    };
    if (key === 'clear' && state.pattern === '*ot' && frame.before.length === 3) return {
      prompt: '清空 *ot 后，队列里还剩哪些词？', choices: ['空队列', 'dot', 'dot, lot'], answer: 'dot, lot'
    };
    if (key === 'append' && state.nei === 'dog') return {
      prompt: 'dog 即将排在 lot 后面。第 3 层还有几个词要出队？', choices: ['0', '1', '2'], answer: '1'
    };
    if (key === 'append' && state.nei === 'cog') return {
      prompt: '刚发现 cog，代码在哪个时刻返回长度？', choices: ['入队时', '出队时'], answer: '出队时'
    };
  }

  function syncUrl() {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({
      example: example.value, mode: mode === 'concept' && mode, panel, predict: predict.checked && '1'
    })) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state, '', url);
  }

  function install(initial = false) {
    syncUrl();
    responses.clear();
    const frames = execute(examples[example.value]);
    frames.forEach((frame, i) => {
      const question = prediction(frame);
      if (question) frame.quiz = {...question, before: frames[i - 1].state};
    });
    trace.setFrames(mode === 'concept' ? concepts(frames) : plan(frames), initial ? {} : {initialStep: 0});
  }

  function element(tag, text, className) {
    const item = document.createElement(tag);
    item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function showBuckets(state, preview) {
    const box = find('[data-patterns]');
    const word = state.word || state.beginWord;
    const caption = element('div', '', 'wl-caption');
    if (preview) {
      const label = element('label', '建桶后，查看 ');
      const picker = document.createElement('select');
      picker.setAttribute('aria-label', '查看单词的三个通配符模式');
      for (const name of [state.beginWord, ...state.wordList]) picker.add(new Option(name, name));
      picker.value = word;
      picker.addEventListener('change', () => {
        showBuckets({...state, word: picker.value}, true);
        box.querySelector('select').focus({preventScroll: true});
      });
      label.append(picker, ' 的三个模式');
      caption.append(label);
    } else caption.textContent = 'word = ' + word + '　·　每次只替换一位';
    box.replaceChildren(caption);
    for (let i = 0; i < word.length; i++) {
      const pattern = wildcard(word, i);
      const cleared = state.cleared[pattern];
      const row = element('div', '', 'wl-pattern-row');
      const contents = state.graph[pattern];
      const text = cleared ? '[]  ·  ' + cleared + ' 已清空' :
        contents ? '[' + contents.join(', ') + ']' : state.res == null ? '尚未写入' : '[]';
      row.append(element('span', 'i = ' + i), element('code', pattern), element('span', '→'), element('code', text));
      if (pattern === state.pattern) row.classList.add('active');
      if (cleared) row.classList.add('cleared');
      box.append(row);
    }
  }

  function showLayers(state) {
    const box = find('[data-levels]');
    const row = (a, b, c, cls) => {
      const line = element('div', '', 'wl-layer-row ' + cls);
      line.append(element('span', a), element('span', b), element('span', c));
      box.append(line);
    };
    box.replaceChildren();
    row('res', '本层开始的队列', '新发现的词', 'wl-caption');
    if (!state.layers.length) row('—', '尚未开始 BFS', '—', '');
    for (const layer of state.layers) {
      const end = state.result > 0 && layer.res === state.result;
      row(layer.res, layer.words.join(', '), end ? '返回 ' + state.result : layer.added.join(', ') || '—',
        layer.res === state.res ? 'active' : '');
    }
  }

  function draw(state, frame, chosen) {
    const input = frame.part === 0 || state.res === null;
    const final = state.result !== null;
    const graph = find('[data-word-graph]');
    graph.toggleAttribute('hidden', chosen !== 'graph');
    find('[data-patterns]').hidden = chosen !== 'patterns';
    find('[data-levels]').hidden = chosen !== 'levels';
    if (chosen === 'graph') window.renderWordGraph(graph, state);
    if (chosen === 'patterns') {
      const preview = frame.indexPreview;
      showBuckets(preview ? {...preview, word: preview.wordList[0]} : state, !!preview);
    }
    if (chosen === 'levels') showLayers(state);
    find('[data-input]').hidden = !input;
    find('[data-output]').hidden = !final;
    find('[data-search]').hidden = final || (input && !state.pattern);
    find('[data-endpoints]').textContent = 'beginWord = "' + state.beginWord + '"　endWord = "' + state.endWord + '"';
    find('[data-words]').textContent = '[' + state.wordList.join(', ') + ']';
    find('[data-path]').textContent = state.path.length ? state.path.join(' → ') :
      state.wordList.includes(state.endWord) ? '终点不可达' : '词表中没有 ' + state.endWord;
    find('[data-result]').textContent = state.result;
    find('[data-word]').textContent = state.word ?? '—';
    find('[data-res]').textContent = state.res ?? '—';
    find('[data-index]').textContent = state.i ?? '—';
    find('[data-neighbor]').textContent = state.nei ?? '—';
    find('[data-pattern]').textContent = state.pattern ? 'graph["' + state.pattern + '"]' : 'pattern';
    find('[data-bucket]').textContent = state.pattern ? '[' + state.graph[state.pattern].join(', ') + ']' : '—';
    const queue = find('[data-queue]');
    const layer = state.layers.at(-1);
    const pending = layer && layer.res === state.res ? layer.words.length - layer.count : state.queue.length;
    queue.replaceChildren(...state.queue.map((word, i) =>
      element('span', word + ' · ' + state.levels[word], i < pending ? 'this-layer' : 'next-layer')));
    if (!state.queue.length) queue.textContent = '[]';
    find('[data-visited]').textContent = '{' + state.visited.join(', ') + '}';
    for (const row of find('[data-search]').children) {
      row.hidden = input && !row.matches('.wl-locals, .wl-current');
    }
  }

  function displayQuiz(frame, current) {
    quiz.hidden = !current;
    if (!current) return;
    function reveal(choice) {
      const note = choice === undefined ? '答案是 ' + current.answer + '。' :
        choice === current.answer ? '答对了。' : '你选了 ' + choice + '，答案是 ' + current.answer + '。';
      responses.set(frame, note + frame.note);
      trace.render();
      find('[data-wild-scene]').focus({preventScroll: true});
    }
    find('[data-choices]').replaceChildren(...current.choices.map(choice => {
      const button = element('button', choice);
      button.type = 'button';
      button.dataset.choice = choice;
      button.addEventListener('click', () => reveal(choice));
      return button;
    }));
    find('[data-reveal]').onclick = () => reveal();
  }

  function render(frame, state) {
    const writing = frame.part !== undefined;
    const current = predict.checked && !responses.has(frame) ? frame.quiz : null;
    const chosen = panel || frame.panel || 'graph';
    for (const button of panels) button.setAttribute('aria-pressed', button.dataset.panel === chosen);
    for (const button of modes) button.setAttribute('aria-pressed', button.dataset.mode === mode);
    find('[data-phase]').textContent = current ? '先预测，再执行' : frame.stepLabel;
    draw(current?.before || state, frame, chosen);
    find('[data-expression]').textContent = frame.expression || statements.get('w-' + frame.key);
    window.AlgorithmExpression.render(find('[data-evaluation]'), current ? [] : frame.evaluation);
    find('[data-explanation]').textContent = current?.prompt || responses.get(frame) || frame.note;
    displayQuiz(frame, current);
    let part = 0;
    for (const line of lines) {
      const comment = line.classList.contains('plan');
      if (comment) part++;
      line.hidden = writing && !comment && part > frame.part;
    }
    find('#ladder-code-title').textContent = frame.part === 0 ? '六步计划' :
      writing && frame.part < blocks.length ? '分步写代码' : '完整 Python 代码';
    run.textContent = writing ? '直接运行' : '回到思路';
  }

  function reset(newMode) {
    mode = newMode;
    panel = null;
    install();
  }
  modes.forEach(b => b.addEventListener('click', () => reset(b.dataset.mode)));
  panels.forEach(b => b.addEventListener('click', () => {
    panel = b.dataset.panel;
    syncUrl();
    trace.render();
  }));
  run.addEventListener('click', () => {
    if (mode === 'concept') reset('execution');
    else trace.showStep(trace.frame.part === undefined ? 0 : blocks.length + 1);
  });
  example.addEventListener('change', () => install());
  predict.addEventListener('change', () => {
    responses.clear();
    syncUrl();
    trace.render();
  });
  function revealFirst(event) {
    if (root.dataset.variant !== 'wildcard' || quiz.hidden || event.target.closest('select, input, [data-code-scroll]')) return;
    event.preventDefault();
    event.stopPropagation();
    find('[data-reveal]').click();
  }
  find('[data-action="next"]').addEventListener('click', revealFirst, {capture: true});
  root.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' && !event.altKey && !event.ctrlKey && !event.metaKey) revealFirst(event);
  }, {capture: true});

  const targets = {
    build: frame => frame.key === 'store' && frame.state.graph['*ot']?.length === 3,
    split: frame => frame.key === 'append' && frame.state.nei === 'dog',
    clear: frame => frame.key === 'clear' && frame.state.pattern === '*ot' && frame.before.length
  };
  for (const button of root.querySelectorAll('[data-jump]')) {
    button.addEventListener('click', () => {
      example.value = 'classic';
      mode = 'execution';
      panel = button.dataset.jump === 'split' ? 'levels' : 'patterns';
      install();
      trace.showStep(trace.frames.findIndex(targets[button.dataset.jump]));
      find('[data-wild-scene]').focus({preventScroll: true});
      find('[data-learning-layout]').scrollIntoView({block: 'start'});
    });
  }
  return {install, render};
};
