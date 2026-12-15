(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const list = document.body.dataset.readingList || params.get('list');
  const key = 'algorithm-visuals:' + list + ':reading';
  const filteredKey = key + ':results';
  const template = Array.from(document.querySelectorAll('template[data-lesson-list]'))
    .find(node => node.dataset.lessonList === list);
  if (template) {
    const nav = template.content.querySelector('.blind-nav');
    const header = document.querySelector('main .back-link')?.closest('nav');
    if (header) header.after(nav);
    else document.querySelector('main').prepend(nav);
    const back = nav.querySelector('[data-list]');
    const view = new URLSearchParams();
    for (const name of ['view', 'q', 'review']) {
      if (params.has(name)) view.set(name, params.get(name));
    }
    back.search = view.toString();
    for (const method of document.querySelectorAll('a.method-choice')) {
      method.search = '?list=' + list + (view.size ? '&' + view : '');
    }

    // A filtered reading session steps only through the results the reader saw.
    // Direct links still work in a new tab or when storage is unavailable.
    if (view.has('q') || view.has('review')) {
      let saved;
      try { saved = JSON.parse(sessionStorage.getItem(filteredKey)); } catch { /* optional */ }
      const pos = saved?.rows?.findIndex(row => row.id === nav.dataset.reading) ?? -1;
      if (pos >= 0 && saved.view === view.toString()) {
        nav.querySelectorAll('[rel="prev"],[rel="next"],[data-finish]').forEach(el => el.remove());
        const add = (row, rel, text) => {
          if (!row || !/^[a-z0-9-]+$/.test(row.slug)) return;
          const link = document.createElement('a');
          link.href = '../' + row.slug + '/?list=' + list;
          link.title = row.title;
          link.rel = rel;
          link.textContent = text;
          nav.append(link);
        };
        add(saved.rows[pos - 1], 'prev', '上一题');
        add(saved.rows[pos + 1], 'next', '下一题');
        if (pos === saved.rows.length - 1) {
          const finish = document.createElement('a');
          finish.dataset.finish = '';
          finish.textContent = '回到题单';
          nav.append(finish);
        }
        nav.querySelector('.reading-position').textContent = '筛选 ' + (pos + 1) + ' / ' + saved.rows.length;
      } else {
        view.delete('q');
        view.delete('review');
      }
    }
    for (const link of nav.querySelectorAll('[rel="next"],[rel="prev"]')) {
      if (view.size) link.href += '&' + view;
    }
    const finish = nav.querySelector('[data-finish]');
    if (finish) finish.href = back.href;
    window.addEventListener('pageshow', () => {
      try { localStorage.setItem(key, nav.dataset.reading); } catch { /* optional storage */ }
    });
    return;
  }
  if (!document.body.dataset.readingList) return;

  const entries = Array.from(document.querySelectorAll('[data-blind-id]'));
  const sections = Array.from(document.querySelectorAll('#reading-list section'));
  const rail = Array.from(document.querySelectorAll('.blind-layout aside a'));
  const resume = document.querySelector('[data-resume]');
  const quick = document.querySelector('[data-quick]');
  const titles = document.querySelector('[data-titles]');
  const review = document.querySelector('[data-review-only]');
  const input = document.querySelector('input[type="search"]');
  const empty = document.querySelector('[data-empty]');
  const toolbar = document.querySelector('.blind-tools');
  const normalize = s => s.toLowerCase().replace(/[\s#()\-]/g, '');
  const view = new URLSearchParams();
  const progress = window.AlgorithmProgress;
  let lastSection = -1;
  const rows = entries.map(entry => {
    const row = entry.closest('.blind-row');
    const star = row.querySelector('[data-star]');
    const title = entry.querySelector('.blind-name').firstChild.textContent;
    const slug = entry.dataset.slug;
    const id = entry.dataset.blindId;
    const section = row.closest('section');
    const number = entry.querySelector('.blind-number').textContent;
    const terms = [section.querySelector('h2').textContent, slug, entry.dataset.alias,
      entry.querySelector('.blind-name').textContent, entry.querySelector('.blind-id')?.textContent || '',
      entry.querySelector('.blind-level').textContent].map(normalize);
    star.hidden = false;
    star.addEventListener('click', () => {
      progress.toggleReview(slug);
      if (row.hidden) (nearestRow(row)?.star || review).focus({preventScroll: true});
    });
    return {entry, row, star, title, slug, id, section, number, terms};
  });

  function nearestRow(hidden) {
    const index = rows.findIndex(item => item.row === hidden);
    return rows.slice(index + 1).find(item => !item.row.hidden) ||
      rows.slice(0, index).findLast(item => !item.row.hidden);
  }

  function render() {
    const {done, review: starred} = progress.read();
    let last;
    try { last = localStorage.getItem(key); } catch { /* a new reading session */ }
    const reading = view.has('view');
    const onlyStars = view.has('review');
    const word = normalize(view.get('q') || '');
    const visible = [];
    let completed = 0, saved = 0;
    document.body.classList.toggle('quick-read', reading);
    quick.setAttribute('aria-pressed', String(reading));
    titles.setAttribute('aria-pressed', String(!reading));
    review.setAttribute('aria-pressed', String(onlyStars));
    for (const link of document.querySelectorAll('[data-other]')) {
      link.search = reading ? '?view=read' : '';
    }
    const query = '?list=' + list + (view.size ? '&' + view : '');
    for (const item of rows) {
      const {entry, row, star, slug, id, terms, number, title} = item;
      const solved = Boolean(done[slug]);
      const marked = Boolean(starred[slug]);
      if (solved) completed++;
      if (marked) saved++;
      star.setAttribute('aria-pressed', String(marked));
      star.title = marked ? '移出复习' : '加入复习';
      star.setAttribute('aria-label', star.title + ' · ' + title);
      star.firstElementChild.textContent = marked ? '★' : '☆';
      entry.classList.toggle('solved', solved);
      const icon = entry.querySelector('.blind-open');
      icon.textContent = solved ? '✓' : '';
      if (solved) entry.setAttribute('aria-description', '已完成');
      else entry.removeAttribute('aria-description');
      if (id === last) entry.setAttribute('aria-current', 'location');
      else entry.removeAttribute('aria-current');
      entry.search = query;
      const matches = /^\d+$/.test(word) ? Number(number) === Number(word) || id === word
        : terms.some(term => term.includes(word));
      row.hidden = !matches || (onlyStars && !marked);
      if (!row.hidden) visible.push(item);
    }
    sections.forEach((section, index) => {
      const count = section.querySelectorAll('.blind-row:not([hidden])').length;
      section.hidden = rail[index].hidden = count === 0;
      rail[index].querySelector('small').textContent = count;
    });
    const divider = document.querySelector('.supplement');
    if (divider) divider.hidden = rail.slice(15).every(link => link.hidden);
    empty.hidden = visible.length > 0;
    empty.querySelector('span').textContent = onlyStars && !saved ? '还没有加入复习的题目。' : '没有匹配的题目。';
    review.textContent = '只看复习 ' + saved;
    const counter = document.querySelector('[data-completed]');
    counter.hidden = false;
    counter.textContent = `已完成 ${completed} / ${rows.length}`;
    const target = visible.find(row => row.id === last) || visible[0];
    resume.hidden = !target;
    if (target) {
      resume.href = target.entry.href;
      resume.textContent = target.id === last ? `继续阅读第 ${target.number} 题` : `从第 ${target.number} 题开始`;
      resume.title = target.title;
    }
    if (word || onlyStars) {
      const results = visible.map(({id, slug, title}) => ({id, slug, title}));
      try { sessionStorage.setItem(filteredKey, JSON.stringify({view: String(view), rows: results})); } catch { /* optional */ }
    }
    markSection();
  }

  function changeMode(reading) {
    if (reading === view.has('view')) return;
    const top = toolbar.getBoundingClientRect().bottom;
    const anchor = rows.find(({row}) => !row.hidden && row.getBoundingClientRect().bottom > top)?.row;
    const y = anchor?.getBoundingClientRect().top;
    if (reading) {
      const query = view.get('q'), starred = view.has('review');
      view.delete('q');
      view.delete('review');
      view.set('view', 'read');
      if (query) view.set('q', query);
      if (starred) view.set('review', '1');
    } else view.delete('view');
    update(location.hash);
    if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - y);
  }
  function update(hash = '') {
    const current = new URL(location.href);
    current.search = view.toString();
    current.hash = hash;
    history.replaceState(null, '', current);
    render();
  }
  function applyFilters(stars) {
    view.delete('q');
    view.delete('review');
    if (input.value.trim()) view.set('q', input.value.trim());
    if (stars) view.set('review', '1');
    update();
    const top = document.querySelector('.blind-layout').getBoundingClientRect().top;
    if (top < 0) window.scrollBy(0, top);
  }
  function restore() {
    const state = new URLSearchParams(location.search);
    for (const key of ['view', 'q', 'review']) view.delete(key);
    if (state.get('view') === 'read') view.set('view', 'read');
    input.value = state.get('q') || '';
    if (input.value) view.set('q', input.value);
    if (state.get('review') === '1') view.set('review', '1');
    render();
    // Unstarring a lesson in its detail view can remove the return anchor.
    const target = document.getElementById(location.hash.slice(1));
    if (target?.hidden && target.classList.contains('blind-row')) {
      const neighbor = nearestRow(target);
      const nextURL = new URL(location.href);
      nextURL.hash = neighbor?.row.id || '';
      history.replaceState(null, '', nextURL);
      neighbor?.row.scrollIntoView({block: 'start'});
    }
  }
  quick.addEventListener('click', () => changeMode(true));
  titles.addEventListener('click', () => changeMode(false));
  review.addEventListener('click', () => applyFilters(!view.has('review')));
  input.addEventListener('input', () => applyFilters(view.has('review')));
  empty.querySelector('button').addEventListener('click', () => {
    input.value = '';
    applyFilters(false);
    input.focus();
  });

  function markSection() {
    const cutoff = toolbar.getBoundingClientRect().height + 30;
    let index = sections.findIndex(section => !section.hidden);
    sections.forEach((section, i) => {
      if (!section.hidden && section.getBoundingClientRect().top <= cutoff) index = i;
    });
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      const target = document.getElementById(location.hash.slice(1))?.closest('section');
      index = target && !target.hidden && target.getBoundingClientRect().bottom > cutoff
        ? sections.indexOf(target) : sections.findLastIndex(section => !section.hidden);
    }
    if (index === lastSection) return;
    rail[lastSection]?.removeAttribute('aria-current');
    lastSection = index;
    const active = rail[index];
    if (!active) return;
    active.setAttribute('aria-current', 'location');
    const aside = active.closest('aside');
    const offset = active.getBoundingClientRect().top - aside.getBoundingClientRect().top;
    if (offset < 0) aside.scrollTop += offset;
    else if (offset + active.offsetHeight > aside.clientHeight) aside.scrollTop += offset + active.offsetHeight - aside.clientHeight;
  }
  progress.onChange(render);
  window.addEventListener('storage', event => { if (event.key === key) render(); });
  window.addEventListener('pageshow', restore);
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', markSection);
  window.addEventListener('resize', markSection);
  window.addEventListener('scroll', markSection, {passive:true});
  toolbar.hidden = false;
  restore();
})();
