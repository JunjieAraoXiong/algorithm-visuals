/* "Back to the catalog" returns to the exact catalog view the reader left:
   the same chapter, search, tags and progress filter, scrolled to the same
   place. The catalog saves its URL and scroll position (per tab, in
   sessionStorage) when a question is opened; lesson pages send their
   catalog links there and ask the catalog to restore the scroll. */
(() => {
  'use strict';
  const KEY = 'algorithm-visuals:catalog-return';
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; } };
  const save = value => { try { sessionStorage.setItem(KEY, JSON.stringify(value)); } catch { /* storage may be blocked in embeds */ } };

  function catalog() {
    const remember = () => save({url: location.href, y: Math.round(scrollY), restore: false});
    document.addEventListener('click', event => {
      if (event.target.closest?.('a.card, a.design-card')) remember();
    }, true);
    addEventListener('pagehide', remember);
    const saved = load();
    if (!saved?.restore) return;
    save({...saved, restore: false});
    if (saved.url !== location.href) return;
    // catalog.js (deferred) has already filtered; wait for layout, then scroll.
    requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, saved.y)));
  }

  function lesson() {
    const saved = load();
    if (!saved?.url) return;
    let target;
    try { target = new URL(saved.url); } catch { return; }
    if (target.origin !== location.origin) return;
    for (const link of document.querySelectorAll('a[href="../"]')) {
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        save({...saved, restore: true});
        location.href = target.href;
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (document.body.classList.contains('catalog-page')) catalog();
    else lesson();
  });
})();
