/* A common coordinate system keeps the drawing stable while the step changes. */
(() => {
  'use strict';
  window.DBScenes = Object.create(null);

  window.createDBDrawing = function (name, summary) {
    const element = (tag, attrs, value) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key, attr] of Object.entries(attrs)) node.setAttribute(key, attr);
      if (value != null) node.textContent = value;
      return node;
    };
    const svg = element('svg', {
      viewBox: '0 0 520 260', role: 'img', class: 'db-drawing',
      'aria-labelledby': 'db-scene-title db-scene-desc'
    });
    function el(tag, attrs, value) {
      const node = element(tag, attrs, value);
      svg.append(node);
      return node;
    }
    el('title', {id: 'db-scene-title'}, name);
    el('desc', {id: 'db-scene-desc'}, summary);
    const defs = el('defs', {});
    function stroke(tag, attrs, style) {
      const tokens = style.split(/\s+/);
      if (tokens.includes('arrow')) {
        const tone = tokens.find(t => ['active','warm','cool','muted'].includes(t)) || 'edge';
        const id = 'db-tip-' + tone;
        if (!defs.querySelector('#' + id)) {
          const tip = element('marker', {id, viewBox: '0 0 10 10', markerWidth: 10,
            markerHeight: 10, refX: 9, refY: 5, orient: 'auto', markerUnits: 'userSpaceOnUse'});
          tip.append(element('path', {d: 'M0 0 L10 5 0 10 2 5Z', class: 'db-tip ' + tone}));
          defs.append(tip);
        }
        attrs['marker-end'] = 'url(#' + id + ')';
      }
      return el(tag, {...attrs, class: 'db-wire ' + style});
    }
    return {
      svg, el,
      text(x, y, value, style = 'ink', size = 17, anchor = 'middle') {
        return el('text', {x, y, 'dominant-baseline':'central', 'font-size':size,
          'text-anchor':anchor, class:'db-label ' + style}, value);
      },
      rect(x, y, width, height, style = 'plain', radius = 6) {
        return el('rect', {x, y, width, height, rx:radius, class: 'db-mark ' + style});
      },
      circle(cx, cy, r, style = 'plain') {
        return el('circle', {cx, cy, r, class: 'db-mark ' + style});
      },
      line(x1, y1, x2, y2, style = 'edge') {
        return stroke('line', {x1,y1,x2,y2}, style);
      },
      arrow(x1, y1, x2, y2, style = 'edge') {
        return stroke('line', {x1,y1,x2,y2}, style + ' arrow');
      },
      path(d, style = 'edge') { return stroke('path', {d}, style); }
    };
  };
})();
