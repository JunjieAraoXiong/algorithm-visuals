(() => {
  'use strict';
  const tabs = [...document.querySelectorAll('.catalog-tab')];
  const sections = [...document.querySelectorAll('#algorithms-panel .pattern')];
  const sidebar = document.querySelector('.chapter-sidebar');
  const nav = document.querySelector('#chapter-links');
  const input = document.querySelector('#visual-search');
  const title = document.querySelector('#catalog-title');
  const count = document.querySelector('#catalog-count');
  const empty = document.querySelector('.catalog-empty');
  const chapters = sections.map(section => {
    const heading = section.querySelector('.pattern-heading h2');
    const slug = heading.id.replace(/-title$/, '');
    section.id = `chapter-${slug}`;
    const cards = [...section.querySelectorAll('.card')];
    return { section, slug, name: heading.querySelector('[lang]')?.textContent || heading.textContent,
      navigationName: [...heading.childNodes].filter(node => node.nodeType === Node.TEXT_NODE)
        .map(node => node.textContent).join('').trim(),
      number: section.querySelector('.pattern-number').textContent.trim(), cards,
      terms: heading.textContent.toLocaleLowerCase() };
  });
  let chapter = '';
  let query = '';
  let selectedTags = [];
  const filterBar = document.querySelector('[data-tag-filters]');
  const tagButtons = [...filterBar.querySelectorAll('.tag-filter')];
  const knownTags = new Set(tagButtons.map(button => button.dataset.tag));
  // Company tags (Google, …) come from the filter bar, so a company added to the
  // registry shows up in the progress switch with no change here.
  const companyButtons = tagButtons.filter(button => button.classList.contains('tag-company'));
  const companyIds = companyButtons.map(button => button.dataset.tag);
  const nameOf = button => [...button.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join('').trim();
  const cardTagsOf = card => (card.querySelector('[data-tags]')?.dataset.tags || '').split(' ');
  let topic = 'algorithms';
  // Personal progress (progress.js): '', 'todo', 'done' or 'review'.
  const progress = window.AlgorithmProgress;
  const progressModes = ['todo', 'done', 'review'];
  let progressMode = '';
  const slugOf = card => (card.getAttribute('href') || '').replace(/^\.\//, '').replace(/\/$/, '');
  const progressBar = progress && buildProgressBar();

  function buildProgressBar() {
    const bar = document.createElement('section');
    bar.className = 'progress-panel';
    bar.setAttribute('aria-labelledby', 'progress-panel-title');
    const levels = [['easy', 'Easy', '简单'], ['medium', 'Medium', '中等'], ['hard', 'Hard', '困难']];
    const zhOf = button => button.querySelector('[lang]')?.textContent || '';
    const scopes = companyButtons.map(button => `<button type="button" class="progress-scope" data-progress-scope="${button.dataset.tag}" aria-pressed="false">${nameOf(button)}${zhOf(button) ? `<span lang="zh-CN">${zhOf(button)}</span>` : ''}<span class="segment-count" data-scope-count="${button.dataset.tag}"></span></button>`).join('');
    bar.innerHTML = `
      ${companyIds.length ? `<div class="progress-scopes" role="group" aria-label="题单 · Question set"><span class="progress-scopes-label">题单<span lang="en">Question set</span></span><button type="button" class="progress-scope" data-progress-scope="" aria-pressed="true">全部题目<span lang="en">All</span><span class="segment-count" data-scope-count=""></span></button>${scopes}</div>` : ''}
      <div class="progress-ring" aria-hidden="true">
        <svg viewBox="0 0 40 40"><circle class="ring-track" cx="20" cy="20" r="17" pathLength="100"/><circle class="ring-value" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="0 100"/></svg>
        <span class="ring-label"><strong data-progress-ring-count>0</strong><span data-progress-ring-total>/0</span><small data-progress-ring-percent>0%</small></span>
      </div>
      <div class="progress-overview">
        <h3 id="progress-panel-title" class="progress-title">My progress<span lang="zh-CN">我的进度</span></h3>
        <p class="progress-summary" data-progress-summary></p>
        <div class="progress-levels">${levels.map(([key, en, zh]) => `
          <div class="progress-level" data-level="${key}"><span class="level-name">${en}<span lang="zh-CN">${zh}</span></span><span class="level-count" data-level-count="${key}"></span><span class="level-bar"><span data-level-bar="${key}"></span></span></div>`).join('')}
        </div>
      </div>
      <div class="progress-side">
        <div class="progress-segments" role="group" aria-label="按进度筛选">
          <button type="button" class="progress-segment" data-progress-filter="" aria-pressed="true">全部<span class="segment-count" data-progress-count="all"></span></button>
          <button type="button" class="progress-segment" data-progress-filter="todo" aria-pressed="false">未完成<span class="segment-count" data-progress-count="todo"></span></button>
          <button type="button" class="progress-segment" data-progress-filter="done" aria-pressed="false"><span aria-hidden="true">✓</span>已完成<span class="segment-count" data-progress-count="done"></span></button>
          <button type="button" class="progress-segment segment-review" data-progress-filter="review" aria-pressed="false"><span aria-hidden="true">★</span>复习<span class="segment-count" data-progress-count="review"></span></button>
        </div>
        <p class="progress-hint">在题目页点 <b>标记完成</b> 或 <b>加入复习</b>；进度保存在本浏览器。</p>
        <div class="progress-tools"><button type="button" data-progress-export title="下载进度文件，在其他设备上导入">导出进度</button><span aria-hidden="true">·</span><button type="button" data-progress-import title="导入之前导出的进度文件（合并，不会删除）">导入</button><input type="file" accept="application/json,.json" hidden data-progress-file></div>
      </div>`;
    document.querySelector('.catalog-toolbar').after(bar);
    for (const button of bar.querySelectorAll('[data-progress-filter]')) {
      button.addEventListener('click', () => {
        const mode = button.dataset.progressFilter;
        progressMode = progressMode === mode ? '' : mode;
        syncURL(true);
        render();
      });
    }
    for (const button of bar.querySelectorAll('[data-progress-scope]')) {
      button.addEventListener('click', () => {
        // One company at a time; picking "All" clears the company filter.
        const id = button.dataset.progressScope;
        selectedTags = selectedTags.filter(tag => !companyIds.includes(tag));
        if (id) selectedTags.push(id);
        syncURL(true);
        render();
      });
    }
    bar.querySelector('[data-progress-export]').addEventListener('click', () => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([progress.exportText()], { type: 'application/json' }));
      link.download = `algorithm-visuals-progress-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
    const file = bar.querySelector('[data-progress-file]');
    bar.querySelector('[data-progress-import]').addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      try { progress.merge(JSON.parse(await file.files[0].text())); }
      catch { alert('无法读取这个进度文件。'); }
      file.value = '';
    });
    progress.onChange(() => render());
    return bar;
  }

  function paintProgress(record) {
    const allCards = chapters.flatMap(c => c.cards);
    for (const card of [...allCards, ...document.querySelectorAll('.design-card')]) {
      const slug = slugOf(card);
      const done = Boolean(record.done[slug]);
      const review = Boolean(record.review[slug]);
      card.classList.toggle('is-done', done);
      card.querySelector('.card-badges')?.remove();
      if (!done && !review) continue;
      const badges = document.createElement('span');
      badges.className = 'card-badges';
      if (done) badges.insertAdjacentHTML('beforeend', `<span class="card-badge card-badge-done" title="完成于 ${record.done[slug]}">✓ 已完成</span>`);
      if (review) badges.insertAdjacentHTML('beforeend', `<span class="card-badge card-badge-review" title="加入于 ${record.review[slug]}">★ 复习</span>`);
      const target = card.querySelector('.chips') || card.querySelector('.design-card-type') || card;
      target.prepend(badges);
    }
    // The stats follow the selected company list (all questions when none is picked).
    const scopeTags = selectedTags.filter(tag => companyIds.includes(tag));
    const inScope = card => scopeTags.every(tag => cardTagsOf(card).includes(tag));
    const scopeCards = allCards.filter(inScope);
    const slugs = new Set(scopeCards.map(slugOf));
    const doneCount = Object.keys(record.done).filter(slug => slugs.has(slug)).length;
    const reviewCount = Object.keys(record.review).filter(slug => slugs.has(slug)).length;
    const percent = slugs.size ? Math.round(doneCount / slugs.size * 100) : 0;
    const set = (selector, text) => { progressBar.querySelector(selector).textContent = text; };
    set('[data-progress-count="all"]', slugs.size);
    set('[data-progress-count="todo"]', slugs.size - doneCount);
    set('[data-progress-count="done"]', doneCount);
    set('[data-progress-count="review"]', reviewCount);
    const scopeName = scopeTags.map(tag => nameOf(companyButtons.find(button => button.dataset.tag === tag))).join(' + ');
    set('[data-progress-summary]', scopeName ? `${scopeName} 题单 · 已完成 ${doneCount} / ${slugs.size}` : `已完成 ${doneCount} / ${slugs.size}`);
    const solvedIn = cards => cards.filter(card => record.done[slugOf(card)]).length;
    for (const button of progressBar.querySelectorAll('[data-progress-scope]')) {
      const id = button.dataset.progressScope;
      const cards = id ? allCards.filter(card => cardTagsOf(card).includes(id)) : allCards;
      button.setAttribute('aria-pressed', String(id ? scopeTags.length === 1 && scopeTags[0] === id : !scopeTags.length));
      button.querySelector('[data-scope-count]').textContent = `${solvedIn(cards)}/${cards.length}`;
    }
    set('[data-progress-ring-count]', doneCount);
    set('[data-progress-ring-total]', `/${slugs.size}`);
    set('[data-progress-ring-percent]', `${percent}%`);
    progressBar.querySelector('.ring-value').setAttribute('stroke-dasharray', `${slugs.size ? doneCount / slugs.size * 100 : 0} 100`);
    for (const level of ['easy', 'medium', 'hard']) {
      const cards = scopeCards.filter(card => card.querySelector(`.difficulty[data-level="${level}"]`));
      const solved = cards.filter(card => record.done[slugOf(card)]).length;
      set(`[data-level-count="${level}"]`, `${solved} / ${cards.length}`);
      progressBar.querySelector(`[data-level-bar="${level}"]`).style.width = `${cards.length ? solved / cards.length * 100 : 0}%`;
    }
    for (const button of progressBar.querySelectorAll('[data-progress-filter]')) {
      button.setAttribute('aria-pressed', String(button.dataset.progressFilter === progressMode));
    }
  }

  function progressMatch(card, record) {
    if (!progressMode) return true;
    const slug = slugOf(card);
    if (progressMode === 'done') return Boolean(record.done[slug]);
    if (progressMode === 'todo') return !record.done[slug];
    return Boolean(record.review[slug]);
  }

  document.querySelector('.catalog-tabs').setAttribute('role', 'tablist');
  for (const [index, tab] of tabs.entries()) {
    const panel = document.querySelector(`#${tab.dataset.topic}-panel`);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    tab.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectTopic(tab.dataset.topic);
    });
    tab.addEventListener('keydown', event => {
      const next = { ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0, End: tabs.length - 1 }[event.key];
      if (next !== undefined) {
        event.preventDefault();
        selectTopic(tabs[next].dataset.topic);
        tabs[next].focus();
      } else if (event.key === ' ') {
        event.preventDefault();
        selectTopic(tab.dataset.topic);
      }
    });
  }

  function selectTopic(next) {
    topic = next;
    syncURL(true);
    render();
  }

  function addLink(slug, name, number, total) {
    const link = document.createElement('a');
    link.className = 'chapter-link';
    link.href = slug ? `?chapter=${encodeURIComponent(slug)}` : './';
    link.dataset.chapter = slug;
    for (const [value, className] of [[number, 'chapter-index'], [name, 'chapter-name'], [total, 'chapter-total']]) {
      const label = document.createElement('span');
      label.className = className;
      label.textContent = String(value);
      link.append(label);
    }
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      chapter = slug;
      query = '';
      input.value = '';
      syncURL(true);
      render();
      document.querySelector('.catalog-content').scrollIntoView({ block: 'start' });
    });
    nav.append(link);
  }

  const total = chapters.reduce((sum, c) => sum + c.cards.length, 0);
  addLink('', 'All visuals', '', total);
  chapters.forEach(c => addLink(c.slug, c.navigationName, c.number, c.cards.length));

  function syncURL(push = false) {
    const url = new URL(location.href);
    if (topic !== 'algorithms') url.searchParams.set('topic', topic); else url.searchParams.delete('topic');
    if (chapter) url.searchParams.set('chapter', chapter); else url.searchParams.delete('chapter');
    if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
    if (selectedTags.length) url.searchParams.set('tags', selectedTags.join(',')); else url.searchParams.delete('tags');
    if (progressMode) url.searchParams.set('progress', progressMode); else url.searchParams.delete('progress');
    url.hash = '';
    if (url.href !== location.href) history[push ? 'pushState' : 'replaceState'](null, '', url);
  }

  function render() {
    for (const tab of tabs) {
      const active = tab.dataset.topic === topic;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      const url = new URL(location.href);
      if (tab.dataset.topic === 'algorithms') url.searchParams.delete('topic');
      else url.searchParams.set('topic', tab.dataset.topic);
      url.hash = '';
      tab.href = `${url.pathname}${url.search}`;
    }
    document.querySelector('.skip').href = topic === 'algorithms' ? '#catalog-results' : '#system-design-panel';
    document.title = `${topic === 'algorithms' ? 'Algorithms / 算法' : 'System Design / 系统设计'} | Visual Library`;
    let matches = 0;
    let shownChapters = 0;
    const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const record = progress ? progress.read() : { done: {}, review: {} };
    for (const item of chapters) {
      let visible = 0;
      for (const card of item.cards) {
        const aliases = card.querySelector('[data-search-aliases]')?.dataset.searchAliases || '';
        const text = `${item.terms} ${card.textContent} ${aliases}`.toLocaleLowerCase();
        const cardTags = cardTagsOf(card);
        const show = (!chapter || chapter === item.slug) && words.every(word => text.includes(word))
          && selectedTags.every(tag => cardTags.includes(tag)) && progressMatch(card, record);
        card.hidden = !show;
        if (show) visible++;
      }
      item.section.hidden = visible === 0;
      item.section.querySelectorAll('.topic-group').forEach(group => {
        group.hidden = ![...group.querySelectorAll('.card')].some(card => !card.hidden);
      });
      matches += visible;
      if (visible) shownChapters++;
    }
    const selected = chapters.find(c => c.slug === chapter);
    title.textContent = selected ? selected.name : '全部图解';
    if (progressBar) paintProgress(record);
    count.textContent = query || selectedTags.length || progressMode ? `找到 ${matches} 个图解` : `${matches} 个图解 / ${shownChapters} 个章节`;
    for (const button of tagButtons) button.setAttribute('aria-pressed', String(selectedTags.includes(button.dataset.tag)));
    nav.querySelectorAll('a').forEach(link => {
      if (link.dataset.chapter === chapter) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    empty.hidden = matches !== 0;
  }

  function readURL() {
    const params = new URLSearchParams(location.search);
    const requestedTopic = params.get('topic') || location.hash.replace(/^#(.+)-panel$/, '$1');
    topic = tabs.some(tab => tab.dataset.topic === requestedTopic) ? requestedTopic : 'algorithms';
    const requested = params.get('chapter');
    chapter = chapters.some(c => c.slug === requested) ? requested : '';
    query = params.get('q') || '';
    selectedTags = (params.get('tags') || '').split(',').filter(tag => knownTags.has(tag));
    progressMode = progress && progressModes.includes(params.get('progress')) ? params.get('progress') : '';
    input.value = query;
    render();
  }
  document.querySelector('.catalog-search').addEventListener('submit', event => event.preventDefault());
  input.addEventListener('input', () => { query = input.value.trim(); syncURL(); render(); });
  document.querySelector('#clear-filters').addEventListener('click', () => {
    chapter = ''; query = ''; selectedTags = []; progressMode = ''; input.value = ''; syncURL(true); render(); input.focus();
  });
  for (const button of tagButtons) {
    button.addEventListener('click', () => {
      const tag = button.dataset.tag;
      selectedTags = selectedTags.includes(tag) ? selectedTags.filter(other => other !== tag) : [...selectedTags, tag];
      syncURL(true);
      render();
    });
  }
  const more = filterBar.querySelector('.tag-more');
  more.addEventListener('click', () => {
    const expanded = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(expanded));
    filterBar.classList.toggle('expanded', expanded);
    more.textContent = expanded ? more.dataset.less : more.dataset.more;
  });
  window.addEventListener('popstate', readURL);
  sidebar.hidden = false;
  document.querySelector('.catalog-toolbar').hidden = false;
  filterBar.hidden = false;
  readURL();
})();
