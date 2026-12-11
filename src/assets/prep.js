(() => {
  'use strict';

  const lastKey = 'algorithm-visuals:prep:last';
  const progress = window.AlgorithmProgress;
  const storage = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    }
  };

  function remember(kind, id, title) {
    storage.set(lastKey, JSON.stringify({ kind, id, title }));
  }

  function dashboard(panel) {
    let last;
    try { last = JSON.parse(storage.get(lastKey)); } catch { /* invalid stored value */ }
    if (['topic', 'question'].includes(last?.kind) &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(last.id) && typeof last.title === 'string') {
      const resume = document.querySelector('[data-resume]');
      const base = document.body.dataset.prepBase;
      const isTopic = last.kind === 'topic';
      resume.href = base + (isTopic ? 'study/' + last.id + '/' : 'question-bank/#question-' + last.id);
      resume.textContent = isTopic ? '继续读专题' : '继续练题';
      document.querySelector('[data-resume-title]').textContent = last.title;
    }
    const keys = panel.dataset.prepDashboard.split(' ');
    const render = record => {
      for (const count of panel.querySelectorAll('[data-count-status]')) {
        const statuses = record[count.dataset.countStatus];
        count.textContent = keys.filter(key => Boolean(statuses[key])).length;
      }
    };
    progress.onChange(render);
    render(progress.read());
  }

  function topicNote(panel) {
    const id = panel.dataset.prepTopic;
    const key = 'algorithm-visuals:prep:note:' + id;
    const note = panel.querySelector('textarea');
    const status = panel.querySelector('[role="status"]');
    note.value = storage.get(key) ?? '';
    note.disabled = false;
    note.addEventListener('input', () => {
      status.textContent = storage.set(key, note.value)
        ? '已保存至此浏览器。'
        : '浏览器无法保存笔记。关闭此页前，请复制笔记。';
    });
    addEventListener('storage', event => {
      if (event.key === key || event.key === null) {
        note.value = storage.get(key) ?? '';
        status.textContent = '笔记保存在此浏览器。';
      }
    });
    remember('topic', id, panel.dataset.topicTitle);
  }

  function questionBank(form) {
    const fields = [...form.querySelectorAll('[name]')];
    const query = form.elements.namedItem('q');
    const groups = [...document.querySelectorAll('[data-question-group]')];
    const rows = [...document.querySelectorAll('[data-question-id]')].map(details => ({
      details,
      search: normalize(details.dataset.search),
      topics: details.dataset.topics.split(' '),
      key: details.dataset.progressKey,
      buttons: [...details.querySelectorAll('[data-study-progress]')],
      tools: details.querySelector('[data-question-tools]'),
      badges: details.querySelector('[data-row-progress]')
    }));
    const count = document.querySelector('[data-question-count]');
    const reset = document.querySelector('[data-question-reset]');
    const updates = {
      practiced: progress.togglePracticed,
      review: progress.toggleReview,
      done: progress.toggleDone
    };
    form.hidden = false;
    count.hidden = false;

    function normalize(text) {
      return text.normalize('NFKC').toLowerCase().replace(/[-–—]/g, ' ').trim();
    }

    function render(record = progress.read()) {
      const terms = normalize(query.value).split(/\s+/).filter(Boolean);
      const stage = form.elements.namedItem('stage').value;
      const topic = form.elements.namedItem('topic').value;
      const status = form.elements.namedItem('progress').value;
      let shown = 0;
      for (const row of rows) {
        const selected = [];
        for (const button of row.buttons) {
          const kind = button.dataset.studyProgress;
          const marked = Boolean(record[kind][row.key]);
          button.setAttribute('aria-pressed', String(marked));
          if (marked) selected.push(button.textContent);
        }
        row.badges.textContent = selected.join('、');
        row.badges.hidden = selected.length === 0;
        row.details.hidden = !terms.every(term => row.search.includes(term))
          || Boolean(stage && row.details.dataset.stage !== stage)
          || Boolean(topic && !row.topics.includes(topic))
          || Boolean(status && !record[status][row.key]);
        if (!row.details.hidden) shown += 1;
      }
      for (const group of groups) group.hidden = !group.querySelector('.prep-question:not([hidden])');
      count.textContent = shown ? '显示 ' + shown + ' / ' + rows.length + ' 题' : '没有符合条件的题目。';
      reset.hidden = !fields.some(field => field.value);
    }

    function restoreFilters() {
      const params = new URLSearchParams(location.search);
      for (const field of fields) {
        field.value = params.get(field.name) ?? '';
        if (field instanceof HTMLSelectElement && field.selectedIndex < 0) field.value = '';
      }
    }

    function applyFilters() {
      const url = new URL(location.href);
      for (const field of fields) {
        if (field.value.trim()) url.searchParams.set(field.name, field.value.trim());
        else url.searchParams.delete(field.name);
      }
      history.replaceState(null, '', url);
      render();
    }

    function openLinkedQuestion() {
      if (!location.hash.startsWith('#question-')) return;
      const details = document.getElementById(location.hash.slice(1));
      if (details?.matches('.prep-question:not([hidden])')) {
        details.open = true;
        requestAnimationFrame(() => details.scrollIntoView({ block: 'start' }));
      }
    }

    for (const row of rows) {
      row.tools.hidden = false;
      row.details.addEventListener('toggle', () => {
        if (row.details.open) remember('question', row.details.dataset.questionId, row.details.dataset.title);
      });
      for (const button of row.buttons) {
        button.addEventListener('click', () => {
          updates[button.dataset.studyProgress](row.key);
          if (row.details.hidden) (reset.hidden ? query : reset).focus();
        });
      }
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      applyFilters();
    });
    query.addEventListener('input', applyFilters);
    form.addEventListener('change', event => {
      if (event.target !== query) applyFilters();
    });
    reset.addEventListener('click', () => {
      form.reset();
      applyFilters();
      query.focus();
    });
    addEventListener('hashchange', openLinkedQuestion);
    addEventListener('popstate', () => {
      restoreFilters();
      render();
    });
    progress.onChange(render);
    restoreFilters();
    render();
    openLinkedQuestion();
  }

  const panel = document.querySelector('[data-prep-dashboard]');
  const topic = document.querySelector('[data-prep-topic]');
  const filters = document.querySelector('[data-question-filters]');
  if (panel) dashboard(panel);
  if (topic) topicNote(topic);
  if (filters) questionBank(filters);
})();
