/* Shared presentation only. Traces, source mappings and practice stay page-owned. */
(() => {
  'use strict';
  const mounted = new WeakSet();
  const layouts = new Set();

  function stylePage() {
    const main = document.querySelector('main');
    const layout = main?.querySelector('.av-workbench');
    if (!layout) return placeLcaHeading(main);
    const title = main.querySelector('h1');
    let heading = title?.closest('header, .heading, .topline, .lab-head');
    if (heading && layout.contains(heading)) {
      let container = layout;
      while (container.parentElement !== main) container = container.parentElement;
      main.insertBefore(heading, container);
      heading.classList.add('av-heading-before-workspace');
    }
    if (heading) heading.classList.add('av-page-heading');
    title?.classList.add('av-page-title');
    for (const intro of main.querySelectorAll('.problem, .subtitle, .lede, .intro')) {
      if (!layout.contains(intro)) intro.classList.add('av-page-intro');
    }
    // Pages whose title has no wrapper move the bare <h1>.
    const head = heading || (title?.parentElement === main ? title : null);
    if (head) placeHeading(main, layout, head);
    // Keep the original teaching nodes and anchors; group their heading and
    // opening paragraph beside the remaining explanation, as on the LCA page.
    for (const section of main.querySelectorAll('.section, .lab-reasoning, .reasoning, .doc-section, .explanation, .notes, .reason')) {
      if (layout.contains(section) || section.closest('.av-teaching')) continue;
      const heading = section.querySelector(':scope > h2, :scope > h3');
      if (!heading) continue;
      const intro = document.createElement('div');
      intro.className = 'av-teaching-intro';
      const paragraph = heading.nextElementSibling;
      intro.append(heading);
      if (paragraph?.tagName === 'P') intro.append(paragraph);
      const body = document.createElement('div');
      body.className = 'av-teaching-body';
      body.append(...section.childNodes);
      section.classList.add('av-teaching');
      section.append(intro, body);
      if (!body.textContent.trim() && !body.querySelector('img, svg, table, input, button')) section.classList.add('av-teaching-brief');
    }
  }

  // The title and problem statement sit above the diagram in the left column,
  // so the complete code can use the full height of the right column. Only a
  // heading followed directly by its intro paragraphs and the workspace moves;
  // any other content in between keeps the page's original order.
  function placeHeading(main, layout, heading) {
    if (layout.querySelector(':scope > .av-workbench-head') || !layouts.has(layout)) return;
    let container = layout;
    while (container.parentElement && container.parentElement !== main) container = container.parentElement;
    if (container.parentElement !== main || heading.parentElement !== main) return;
    const moving = [heading];
    for (let node = heading.nextElementSibling; node && node !== container; node = node.nextElementSibling) {
      if (!node.matches('.av-page-intro, .example-io')) return;
      moving.push(node);
    }
    for (let node = layout; node !== container; node = node.parentElement) {
      for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
        if (sibling.getClientRects().length) return;
      }
    }
    const head = document.createElement('div');
    head.className = 'av-workbench-head';
    head.append(...moving);
    heading.classList.remove('av-heading-before-workspace');
    layout.prepend(head);
    layout.classList.add('av-has-head');
    size(layout);
  }

  // The LCA lesson keeps its own layout (its workspace is the animation
  // panel), but its title moves into the left column the same way.
  function placeLcaHeading(main) {
    const layout = main?.querySelector(':scope > [data-learning-layout]');
    if (!layout?.querySelector(':scope > .lca-controls') || layout.querySelector(':scope > .av-workbench-head')) return;
    const title = main.querySelector(':scope > h1');
    if (!title) return;
    const moving = [title];
    for (let node = title.nextElementSibling; node && node !== layout; node = node.nextElementSibling) {
      if (!node.matches('.problem')) return;
      moving.push(node);
    }
    const head = document.createElement('div');
    head.className = 'av-workbench-head';
    head.append(...moving);
    layout.prepend(head);
    layout.classList.add('av-has-head');
    layouts.add(layout);
    codeHead(layout.querySelector(':scope > [data-code-panel]'));
    size(layout);
  }

  const MIN_CODE_FONT = 11;
  // Reader's own code size (px), shared by every lesson; null = fit automatically.
  const ZOOM_KEY = 'algorithm-visuals:code-zoom';
  const ZOOM_MIN = 10;
  const ZOOM_MAX = 22;
  let codeZoom = null;
  try { codeZoom = Number(localStorage.getItem(ZOOM_KEY)) || null; } catch { /* storage blocked */ }

  function setZoom(px) {
    codeZoom = px === null ? null : Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(px * 2) / 2));
    try {
      if (codeZoom === null) localStorage.removeItem(ZOOM_KEY);
      else localStorage.setItem(ZOOM_KEY, String(codeZoom));
    } catch { /* storage blocked */ }
    layouts.forEach(fitCode);
  }

  // The code panel's heading row: title, zoom buttons and (if any) step link.
  function codeHead(panel) {
    const heading = panel?.querySelector(':scope > h2, :scope > h3, :scope > .av-code-head > :is(h2, h3)');
    if (!heading) return null;
    let head = heading.closest('.av-code-head');
    if (!head) {
      head = document.createElement('div');
      head.className = 'av-code-head';
      heading.before(head);
      head.append(heading);
    }
    if (!head.querySelector('.av-zoom')) {
      const zoom = document.createElement('div');
      zoom.className = 'av-zoom';
      zoom.setAttribute('role', 'group');
      zoom.setAttribute('aria-label', '代码字号');
      zoom.innerHTML = '<button type="button" data-zoom="out" aria-label="缩小代码" title="缩小代码">A−</button>'
        + '<button type="button" data-zoom="in" aria-label="放大代码" title="放大代码">A+</button>'
        + '<button type="button" data-zoom="auto" title="自动适配：尽量完整显示代码">自动</button>';
      zoom.addEventListener('click', event => {
        const button = event.target.closest('[data-zoom]');
        if (!button) return;
        const scroller = panel.querySelector('[data-code-scroll]');
        const current = parseFloat(getComputedStyle(scroller).fontSize);
        if (button.dataset.zoom === 'auto') setZoom(null);
        else setZoom(current + (button.dataset.zoom === 'in' ? 1 : -1));
      });
      heading.after(zoom);
    }
    return head;
  }

  function paintZoom(layout) {
    for (const zoom of layout.querySelectorAll('.av-zoom')) {
      zoom.querySelector('[data-zoom="auto"]').setAttribute('aria-pressed', String(codeZoom === null));
      zoom.querySelector('[data-zoom="out"]').disabled = codeZoom !== null && codeZoom <= ZOOM_MIN;
      zoom.querySelector('[data-zoom="in"]').disabled = codeZoom !== null && codeZoom >= ZOOM_MAX;
    }
  }
  // Shrink the code font, half a pixel at a time and never below 11px, when
  // that lets the whole program fit without scrolling. Programs that still
  // do not fit keep the normal size and scroll.
  // A wrapped statement continues two columns right of its own indentation
  // instead of at the left edge, so nesting stays readable. The leading spaces
  // stay in the text (copying keeps valid Python) but take no width; padding
  // draws the indentation, so a long line never breaks right after them.
  function hangLines(scroller) {
    for (const line of scroller.querySelectorAll('.code-line:not([data-hang])')) {
      const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      const first = walker.nextNode();
      const indent = first ? /^ */.exec(first.data)[0].length : 0;
      line.dataset.hang = indent;
      line.style.setProperty('--indent', indent);
      if (!line.textContent.trim()) line.classList.add('av-blank');
      if (!indent || !line.textContent.trim()) continue;
      const lead = document.createElement('span');
      lead.className = 'av-lead';
      lead.textContent = first.data.slice(0, indent);
      first.data = first.data.slice(indent);
      first.before(lead);
    }
  }

  function fitCode(layout) {
    const scroller = layout.querySelector(':scope > :is(.av-code, [data-code-panel]) [data-code-scroll]');
    if (!scroller) return;
    // Method tabs keep one scroller per method; every one needs hanging indents.
    layout.querySelectorAll(':scope > :is(.av-code, [data-code-panel]) [data-code-scroll]').forEach(hangLines);
    paintZoom(layout);
    if (codeZoom !== null) {
      layout.style.setProperty('--av-code-size', `${codeZoom}px`);
      return;
    }
    layout.style.removeProperty('--av-code-size');
    if (!scroller.clientHeight || scroller.scrollHeight <= scroller.clientHeight + 1) return;
    const base = parseFloat(getComputedStyle(scroller).fontSize);
    for (let px = base - .5; px >= MIN_CODE_FONT; px -= .5) {
      layout.style.setProperty('--av-code-size', `${px}px`);
      if (scroller.scrollHeight <= scroller.clientHeight + 1) return;
    }
    layout.style.removeProperty('--av-code-size');
  }

  function size(layout) {
    if (!layout.getClientRects().length) return;
    const top = layout.getBoundingClientRect().top + window.scrollY;
    // Keep the diagram's own height as before; the heading adds its rows on top.
    const head = layout.querySelector(':scope > .av-workbench-head');
    const extra = head ? head.getBoundingClientRect().height + parseFloat(getComputedStyle(layout).rowGap || 0) : 0;
    layout.style.setProperty('--av-height', `${Math.round(Math.max(400, Math.min(704 + extra, window.innerHeight - top - 20)))}px`);
    fitCode(layout);
  }

  function mount(root) {
    const layout = root.matches?.('[data-learning-layout]') ? root : root.querySelector('[data-learning-layout]');
    if (!layout || layout.querySelector('[data-call-path]') || mounted.has(layout)) return layout;
    const animation = layout.querySelector('[data-animation-panel]');
    const code = layout.querySelector('[data-code-panel]');
    const previous = layout.querySelector('[data-action="previous"]');
    const next = layout.querySelector('[data-action="next"]');
    const count = layout.querySelector('[data-count]');
    if (!animation || !code || !previous || !next || !count) return null;
    mounted.add(layout);
    layouts.add(layout);
    document.body.classList.add('av-study');
    layout.classList.add('av-workbench');
    animation.classList.add('av-animation');
    code.classList.add('av-code');
    const codeHeading = code.querySelector(':scope > h2, :scope > h3');
    if (codeHeading) codeHeading.textContent = `完整 ${code.dataset.language || 'Python'} 代码`;
    // These static teaching sections are siblings in the older linked-list
    // layouts. They stay visible below the bounded execution workspace.
    let after = layout;
    for (const section of layout.querySelectorAll(':scope > .reason, :scope > .notes, :scope > .related-nav')) {
      after.after(section);
      after = section;
    }

    const bar = previous.closest('.controls, .lab-controls, .toolbar') || previous.parentElement;
    const dock = document.createElement('div');
    dock.className = 'av-controls';
    dock.setAttribute('aria-label', '执行控制');
    const transport = document.createElement('div');
    transport.className = 'av-transport';
    transport.append(previous, count, next);
    previous.textContent = '← 上一步';
    next.textContent = '下一步 →';
    const options = document.createElement('div');
    options.className = 'av-options';
    options.append(...bar.childNodes);
    bar.classList.add('av-controls-block');
    bar.append(transport, options);
    dock.append(bar);
    layout.append(dock);

    // The step link sits beside the code heading, so the step row stays one line.
    const copyLink = options.querySelector('[data-action="copy-link"]');
    const head = codeHead(code);
    if (head && copyLink) head.append(copyLink);
    if (!layout.closest('#lru-lab')) {
      for (const setting of animation.querySelectorAll('.settings, .method-controls, .tree-cases, .tree-shortcuts')) {
        if (!options.contains(setting)) options.append(setting);
      }
    }
    // Code keeps its complete source, with the same row numbers as the LCA page.
    code.querySelectorAll('.code-line').forEach((line, index) => {
      if (!line.hasAttribute('data-line-number')) line.dataset.lineNumber = index + 1;
    });
    window.AlgorithmLegacyWorkbench?.mount(layout);
    // Lessons that swap their program (method switches) refit the font.
    const scroller = code.querySelector('[data-code-scroll]');
    if (scroller) {
      let pending = false;
      new MutationObserver(() => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => { pending = false; fitCode(layout); });
      }).observe(scroller, {childList: true, subtree: true, characterData: true});
    }
    size(layout);
    // Font metrics and late page adapters can alter the header after first paint.
    requestAnimationFrame(() => size(layout));
    return layout;
  }

  function render(root, context) {
    const layout = mount(root);
    if (!layout?.classList.contains('av-workbench')) return;
    layout.classList.toggle('av-practice', context.isManual);
    window.AlgorithmTreeInspector?.render(root, context);
    window.AlgorithmLegacyWorkbench?.render?.(root, context);
  }

  window.addEventListener('resize', () => layouts.forEach(size));
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-learning-layout]').forEach(mount);
    stylePage();
    layouts.forEach(size);
  });
  window.AlgorithmWorkbench = Object.freeze({mount, render});
})();
