(()=>{
  'use strict';
  const words = ['hot', 'dot', 'dog', 'lot', 'log', 'cog'];
  const examples = {
    classic: {beginWord: 'hit', endWord: 'cog', wordList: words},
    missing: {beginWord: 'hit', endWord: 'cog', wordList: words.slice(0, -1)},
    disconnected: {beginWord: 'hit', endWord: 'cog', wordList: ['hot', 'dot', 'lot', 'cog']},
    direct: {beginWord: 'hit', endWord: 'hot', wordList: ['hot']}
  };
  const wildcard = (word, i) => word.slice(0, i) + '*' + word.slice(i + 1);
  const list = items => '[' + items.join(', ') + ']';
  const slice = (word, i) => [
    `i = ${i}`, `"${word.slice(0, i)}" + "*" + "${word.slice(i + 1)}"`, wildcard(word, i)
  ];

  // Snapshots retain the live buckets. A cleared bucket and one that never
  // existed both read as [], but the reason for each empty lookup differs.
  function execute(example) {
    const {beginWord, endWord, wordList} = example;
    const frames = [];
    const state = {
      ...example, wildcard: true, graph: {}, cleared: {}, levels: {}, parent: {}, queue: [], visited: [],
      layers: [], word: null, i: null, pattern: null, nei: null, res: null, result: null, path: []
    };
    const record = (key, stepLabel, note, evaluation = [], details = {}) => {
      const keys = Array.isArray(key) ? key : [key];
      frames.push({key: keys.at(-1), sourceKeys: keys.map(k => 'w-' + k), stepLabel, note,
        evaluation, state: structuredClone(state), ...details});
    };
    const missing = !wordList.includes(endWord);
    record('check', '检查终点 ' + endWord,
      missing ? '每次转换后的词都要在 wordList 中。终点缺失，直接返回 0。' :
        `终点 ${endWord} 在词表里。起点 ${beginWord} 可以不在词表里，它只用来发起第一次搜索。`,
      [`"${endWord}" not in wordList`, missing ? 'True' : 'False']);
    if (missing) {
      state.result = 0;
      record('missing', '终点不在词表里，返回 0', '没有合法的最后一步，不必建桶或启动 BFS。');
      return frames;
    }

    record('graph', '准备通配符桶', '用模式作为键，每个键对应一个列表。相同位置以外的字母必须完全相同。');
    for (const word of wordList) {
      state.word = word;
      for (let i = 0; i < word.length; i++) {
        const pattern = wildcard(word, i);
        state.i = i;
        state.pattern = pattern;
        const bucket = state.graph[pattern] ??= [];
        bucket.push(word);
        record(['build-pattern', 'store'], `${word} 放入 ${pattern}`,
          bucket.length === 1 ? `把 ${word} 的第 ${i + 1} 个字母换成 *，它是这个桶里的第一个词。` :
            `${bucket.join('、')} 只在第 ${i + 1} 个位置不同。它们共享模式 ${pattern}，可以一步互换。`,
          slice(word, i), {panel: 'patterns'});
      }
    }
    Object.assign(state, {word: null, i: null, pattern: null, res: 1});
    state.queue.push(beginWord);
    state.visited.push(beginWord);
    state.levels[beginWord] = 1;
    record(['queue', 'visited', 'res'], `从 ${beginWord} 开始`,
      '起点本身算一个词。把它同时放进 queue 和 visited，避免之后又把它加回队列。', ['queue = ' + list(state.queue), 'res = 1']);

    while (state.queue.length) {
      const size = state.queue.length;
      const layer = {res: state.res, words: [...state.queue], added: [], count: 0};
      state.layers.push(layer);
      record('level', `第 ${state.res} 层 · ${layer.words.join('、')}`,
        `只处理现在排队的 ${size} 个词。循环次数已经固定，新入队的词要等到下一层。`,
        [`len(${list(layer.words)})`, `range(${size})`]);
      for (let k = 0; k < size; k++) {
        const word = state.queue.shift();
        layer.count++;
        Object.assign(state, {word, i: null, pattern: null, nei: null});
        const found = word === endWord;
        record(['pop', 'target'], `第 ${state.res} 层取出 ${word}`, found ?
          '第一次取出终点。所有更短的层都处理完了，因此当前长度一定最短。' :
          `本层取出第 ${k + 1} 个词，还剩 ${size - layer.count} 个。按顺序检查 ${word} 的三个模式。`,
          [`"${word}" == "${endWord}"`, found ? 'True' : 'False']);
        if (found) {
          state.result = state.res;
          for (let w = word; w; w = state.parent[w]) state.path.unshift(w);
          record('answer', '到达终点，返回 ' + state.result,
            `改了 ${state.res - 1} 次字母，加上起点共 ${state.res} 个词。箭头是一条最短序列，代码返回它的长度。`,
            ['return ' + state.res]);
          return frames;
        }

        for (let i = 0; i < word.length; i++) {
          const pattern = wildcard(word, i);
          Object.assign(state, {i, pattern, nei: null});
          const bucket = state.graph[pattern] ??= [];
          const previous = state.cleared[pattern];
          record('pattern', `${word} 查询 ${pattern}`, previous ?
            `${previous} 已经遍历过 ${pattern}。现在它是空列表，可以直接跳过。` :
            bucket.length ? `用 ${pattern} 一次找出 ${list(bucket)}。还要用 visited 排除自己和已经发现的词。` :
              `词表中没有词匹配 ${pattern}。defaultdict(list) 在第一次读取时给出空列表。`,
            slice(word, i), {reused: !!previous});
          for (const nei of bucket) {
            state.nei = nei;
            const seen = state.visited.includes(nei);
            record(['bucket', 'unseen'], `${pattern} 检查 ${nei}`,
              seen ? (word === nei ? `${nei} 就是当前词，它已在 visited 中，跳过。` :
                `${nei} 已在第 ${state.levels[nei]} 层被发现，不再入队。`) :
                `${nei} 和 ${word} 只差一个字母。第一次发现它，最短序列包含 ${state.res + 1} 个词。`,
              [`"${nei}" not in visited`, seen ? 'False' : 'True']);
            if (seen) continue;
            state.visited.push(nei);
            state.levels[nei] = state.res + 1;
            state.parent[nei] = word;
            record('visit', `标记 ${nei} 已访问`, '入队前先标记。同一层里的其他词也可能发现它，这样每个词只排队一次。',
              [`visited.add("${nei}")`]);
            state.queue.push(nei);
            layer.added.push(nei);
            const pending = layer.words.slice(layer.count);
            const note = nei === endWord ? `${endWord} 已经入队。这份代码在出队时判断终点，当前层还要继续。` :
              pending.length ? `队首的 ${pending.join('、')} 仍属于第 ${state.res} 层。新来的 ${nei} 属于第 ${state.res + 1} 层。` :
                `${nei} 放到队尾，等第 ${state.res + 1} 层再处理。当前 res 仍是 ${state.res}。`;
            record('append', `${word} 发现 ${nei}，加入队尾`, note, [`queue.append("${nei}")`, list(state.queue)]);
          }
          state.nei = null;
          const before = [...bucket];
          if (bucket.length) state.cleared[pattern] = word;
          bucket.length = 0;
          record('clear', `清空 ${pattern} · ${word}`, before.length ?
            `桶中的词都已访问，之后再扫也找不到更短的路。只清空这个桶，queue 和 visited 保持不变。` :
            '空桶再次清空仍是空列表，队列不变。', [`graph["${pattern}"]`, list(before), '[]'], {before});
        }
      }
      Object.assign(state, {word: null, i: null, pattern: null, nei: null});
      state.res++;
      record('next', `第 ${layer.res} 层结束`, state.queue.length ?
        `本层 ${size} 个词全部处理完。${state.queue.join('、')} 是下一层，现在才把 res 加 1。` :
        '本层没有发现新词。即使 res 加了 1，空队列也不会再进入循环。', [`${layer.res} + 1`, 'res = ' + state.res]);
    }
    state.result = 0;
    record('empty', '队列已空，返回 0', `${endWord} 虽然在词表里，却与起点不连通。所有能到达的词都查完了。`, ['queue = []', 'return 0']);
    return frames;
  }

  function concepts(frames) {
    const selected = new Map();
    const pick = (key, test = () => true) => frames.find(frame => frame.key === key && test(frame));
    function include(frame, panel = 'graph', title, note) {
      if (!frame) return;
      selected.set(frame, {...frame, panel, stepLabel: title || frame.stepLabel, note: note || frame.note});
    }
    include(frames[0], 'graph', '相差一个字母就连一条边',
      '每条边都只花一次转换。BFS 从离起点最近的词开始，按层找到最短序列。');
    include(pick('store', f => f.state.graph['*ot']?.length === 3) || pick('store'), 'patterns');
    include(pick('res'));
    include(pick('append', f => f.state.nei === 'hot'));
    include(pick('append', f => f.state.nei === 'lot'), 'patterns', '同一个桶找到 dot 和 lot',
      'hot 已经访问过。dot 和 lot 都能从 hot 一步到达，因此同属第 3 层。');
    include(pick('clear', f => f.state.pattern === '*ot' && f.before.length), 'patterns');
    include(pick('pattern', f => f.reused && f.state.pattern === '*ot'), 'patterns');
    include(pick('append', f => f.state.nei === 'dog'), 'levels');
    include(pick('append', f => f.state.nei === 'cog'), 'levels');
    include(frames.at(-1));
    return frames.filter(frame => selected.has(frame)).map(frame => selected.get(frame));
  }
  window.WordLadderTrace = {examples, wildcard, execute, concepts};
})();
