/* Personal study progress: a completion checklist and a review list.
   Stored in this browser only (localStorage), with export/import so the
   learner can move it between devices. Lesson pages get two toggles beside
   the theme button; the catalog reads the same record to filter and badge. */
(() => {
  'use strict';
  const KEY = 'algorithm-visuals:progress';
  const listeners = new Set();
  let memory = null; // used when an embed blocks storage

  const today = () => new Date().toISOString().slice(0, 10);
  const clean = value => {
    const pick = object => Object.fromEntries(Object.entries(object && typeof object === 'object' ? object : {})
      .filter(([slug, date]) => /^[a-z0-9-]+$/.test(slug) && typeof date === 'string'));
    return {version: 1, done: pick(value?.done), review: pick(value?.review)};
  };
  function read() {
    if (memory) return memory;
    try { return clean(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return clean({}); }
  }
  function write(record) {
    try { localStorage.setItem(KEY, JSON.stringify(record)); memory = null; } catch { memory = record; }
    listeners.forEach(listener => listener(record));
  }
  function toggle(list, slug, on) {
    const record = read();
    const next = on ?? !record[list][slug];
    if (next) record[list][slug] = record[list][slug] || today();
    else delete record[list][slug];
    write(record);
    return next;
  }
  // Merging keeps every mark from both sides, with the earlier date.
  function merge(incoming) {
    const record = read();
    const other = clean(incoming);
    for (const list of ['done', 'review']) {
      for (const [slug, date] of Object.entries(other[list])) {
        if (!record[list][slug] || date < record[list][slug]) record[list][slug] = date;
      }
    }
    write(record);
    return record;
  }
  window.addEventListener('storage', event => {
    if (event.key === KEY || event.key === null) listeners.forEach(listener => listener(read()));
  });

  const api = Object.freeze({
    read,
    isDone: slug => Boolean(read().done[slug]),
    inReview: slug => Boolean(read().review[slug]),
    toggleDone: (slug, on) => toggle('done', slug, on),
    toggleReview: (slug, on) => toggle('review', slug, on),
    merge,
    onChange: listener => { listeners.add(listener); return () => listeners.delete(listener); },
    exportText: () => JSON.stringify({...read(), exported: new Date().toISOString()}, null, 2)
  });
  window.AlgorithmProgress = api;

  // Lesson pages: <base>/<slug>/ with a step workspace or a design lesson.
  function lessonSlug() {
    if (document.body.classList.contains('catalog-page')) return null;
    // Alternate implementation pages count toward one question in a reading list.
    const listSlug = document.querySelector('nav[data-list-slug]')?.dataset.listSlug;
    if (listSlug) return listSlug;
    const parts = location.pathname.split('/').filter(Boolean);
    const last = parts.at(-1) === 'index.html' ? parts.at(-2) : parts.at(-1);
    return last && /^[a-z0-9-]+$/.test(last) ? last : null;
  }

  function mountLesson() {
    const slug = lessonSlug();
    const theme = document.querySelector('[data-theme-toggle]');
    if (!slug || !theme || document.querySelector('[data-progress-actions]')) return;
    const group = document.createElement('div');
    group.className = 'progress-actions';
    group.dataset.progressActions = '';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '我的进度');
    const make = (kind, label) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `progress-toggle progress-${kind}`;
      button.dataset.progress = kind;
      button.setAttribute('aria-label', label);
      button.innerHTML = '<span class="progress-icon" aria-hidden="true"></span><span class="progress-text"></span>';
      group.append(button);
      return button;
    };
    const done = make('done', '标记完成');
    const review = make('review', '加入复习列表');
    const paint = () => {
      const isDone = api.isDone(slug);
      const inReview = api.inReview(slug);
      done.setAttribute('aria-pressed', String(isDone));
      done.querySelector('.progress-icon').textContent = isDone ? '✓' : '';
      done.querySelector('.progress-text').textContent = isDone ? '已完成' : '标记完成';
      done.title = isDone ? `完成于 ${api.read().done[slug]} · 点击取消` : '把这道题加入完成清单';
      review.setAttribute('aria-pressed', String(inReview));
      review.querySelector('.progress-icon').textContent = inReview ? '★' : '☆';
      review.querySelector('.progress-text').textContent = inReview ? '复习列表中' : '加入复习';
      review.title = inReview ? `加入于 ${api.read().review[slug]} · 点击移出` : '加入复习列表，在目录里筛选查看';
    };
    done.addEventListener('click', () => api.toggleDone(slug));
    review.addEventListener('click', () => api.toggleReview(slug));
    api.onChange(paint);
    paint();
    theme.before(group);
  }

  document.addEventListener('DOMContentLoaded', () => {
    // theme.js adds its toggle on DOMContentLoaded; run after it.
    setTimeout(mountLesson);
  });
})();
