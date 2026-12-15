(() => {
  'use strict';
  const key = 'algorithm-visuals:blind75:reading';
  const url = new URL(location.href);
  const template = document.querySelector('#blind-lesson');
  if (template) {
    if (url.searchParams.get('list') !== 'blind75') return;
    const nav = template.content.querySelector('.blind-nav');
    const header = document.querySelector('main .back-link')?.closest('nav');
    if (header) header.after(nav);
    else document.querySelector('main').prepend(nav);
    if (url.searchParams.get('view') === 'read') {
      for (const link of nav.querySelectorAll('[rel="next"],[rel="prev"]')) link.href += '&view=read';
      nav.querySelector('[data-list]').search = '?view=read';
    }
    const finish = nav.querySelector('[data-finish]');
    if (finish) finish.href = nav.querySelector('[data-list]').href;
    const remember = () => {
      try { localStorage.setItem(key, nav.dataset.reading); } catch { /* optional storage */ }
    };
    window.addEventListener('pageshow', remember);
    return;
  }

  const entries = Array.from(document.querySelectorAll('[data-blind-id]'));
  const sections = Array.from(document.querySelectorAll('#reading-list section'));
  const rail = Array.from(document.querySelectorAll('.blind-layout aside a'));
  const resume = document.querySelector('[data-resume]');
  const quick = document.querySelector('[data-quick]');
  const input = document.querySelector('input[type="search"]');
  const empty = document.querySelector('[data-empty]');
  const normalize = s => s.toLowerCase().replace(/[\s#()\-]/g, '');
  function filter() {
    const word = normalize(input.value);
    sections.forEach((section, index) => {
      const group = normalize(section.querySelector('h2').textContent);
      for (const row of section.querySelectorAll('.blind-row')) {
        const link = row.querySelector('a');
        row.hidden = ![group, link.textContent, link.dataset.slug].some(s => normalize(s).includes(word));
      }
      section.hidden = !section.querySelector('.blind-row:not([hidden])');
      rail[index].hidden = section.hidden;
    });
    empty.hidden = sections.some(section => !section.hidden);
    markSection();
  }
  input.addEventListener('input', filter);
  empty.querySelector('button').addEventListener('click', () => {
    input.value = '';
    filter();
    input.focus();
  });

  function refresh() {
    const {done} = window.AlgorithmProgress.read();
    let last;
    try { last = localStorage.getItem(key); } catch { /* a new reading session */ }
    let completed = 0;
    for (const entry of entries) {
      const solved = Boolean(done[entry.dataset.slug]);
      entry.classList.toggle('solved', solved);
      if (solved) completed++;
      entry.querySelector('.blind-open').textContent = solved ? '✓' : '';
      entry.querySelector('.blind-open').setAttribute('aria-hidden', String(!solved));
      if (solved) entry.querySelector('.blind-open').setAttribute('aria-label', '已完成');
      else entry.querySelector('.blind-open').removeAttribute('aria-label');
      if (entry.dataset.blindId === last) entry.setAttribute('aria-current', 'location');
      else entry.removeAttribute('aria-current');
    }
    const counter = document.querySelector('[data-completed]');
    counter.hidden = false;
    counter.textContent = `已完成 ${completed} / ${entries.length}`;
    const target = entries.find(entry => entry.dataset.blindId === last);
    resume.href = (target || entries[0]).href;
    const number = (target || entries[0]).querySelector('.blind-number').textContent;
    resume.textContent = target ? `继续阅读第 ${number} 题` : '从第 01 题开始';
  }

  function setMode(reading) {
    document.body.classList.toggle('quick-read', reading);
    quick.setAttribute('aria-pressed', String(reading));
    document.querySelector('[data-mode]').textContent = reading ? '显示每题思路' : '只看题目';
    for (const entry of entries) entry.search = reading ? '?list=blind75&view=read' : '?list=blind75';
    refresh();
  }
  quick.addEventListener('click', () => {
    const reading = !document.body.classList.contains('quick-read');
    const anchor = entries.find(entry => entry.getBoundingClientRect().top >= 54 && !entry.parentElement.hidden);
    const top = anchor?.getBoundingClientRect().top;
    setMode(reading);
    const current = new URL(location.href);
    if (reading) current.searchParams.set('view', 'read');
    else current.searchParams.delete('view');
    history.replaceState(null, '', current);
    if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - top);
  });
  window.AlgorithmProgress.onChange(refresh);
  window.addEventListener('pageshow', () => { refresh(); filter(); });
  window.addEventListener('storage', event => { if (event.key === key) refresh(); });
  document.querySelector('.blind-tools').hidden = false;
  setMode(url.searchParams.get('view') === 'read');
  function markSection() {
    let index = sections.findIndex(section => !section.hidden);
    sections.forEach((section, i) => {
      if (!section.hidden && section.getBoundingClientRect().top <= 110) index = i;
    });
    // The last chapters may be too short to align with the sticky toolbar.
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      const target = document.getElementById(location.hash.slice(1))?.closest('section');
      if (target && !target.hidden && target.getBoundingClientRect().bottom > 60) {
        index = sections.indexOf(target);
      } else {
        index = sections.findLastIndex(section => !section.hidden);
      }
    }
    rail.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('hashchange', markSection);
  window.addEventListener('resize', markSection);
  window.addEventListener('scroll', markSection, {passive:true});
  markSection();
})();
