// Lists share lesson routes, but keep their own titles, order and return anchors.
export function readingLists(blind, byte, databricks, questions, escape) {
  const lists = [
    {
      key: 'blind75', path: 'blind-75', title: 'Blind 75', size: 75, groups: blind,
      source: 'https://neetcode.io/practice/practice/blind75', publisher: 'NeetCode',
      url: item => 'https://neetcode.io/problems/' + item.neetcode + '/question?list=blind75'
    },
    {
      key: 'bytebytego', path: 'bytebytego', title: 'ByteByteGo 101', size: 101, groups: byte,
      source: 'https://bytebytego.com/exercises/coding-patterns', publisher: 'ByteByteGo',
      url: item => 'https://bytebytego.com/exercises/coding-patterns/' + item.exercise
    },
    {
      key: 'databricks', path: 'databricks', title: 'Databricks 26', size: 26, groups: databricks,
      url: item => item.source
    }
  ];
  const pad = n => String(n).padStart(2, '0');
  const asset = '<link rel="stylesheet" href="../assets/blind-75.css">\n<script defer src="../assets/blind-75.js"></script>';
  const menus = new Map();
  const pages = lists.map(list => {
    const {groups, key, path, title, size} = list;
    const isBlind = key === 'blind75';
    const isByte = key === 'bytebytego';
    const reports = key === 'databricks';
    const sourceLabel = reports ? '来源' : '原题';
    const items = groups.flatMap(group => group.items);
    const anchor = item => item.id ?? item.slug;
    const route = item => `../${item.slug}/?list=${key}`;
    if (items.length !== size || new Set(items.map(anchor)).size !== size ||
        new Set(items.map(item => item.slug)).size !== size ||
        // One interview report can describe multiple distinct questions.
        (!reports && new Set(items.map(list.url)).size !== size) ||
        groups.some(group => !group.title || !group.zh || !group.items.length)) {
      throw new Error(`${title} needs ${size} distinct lessons with sources in named chapters`);
    }
    for (const [pos, item] of items.entries()) {
      const valid = isBlind
        ? Number.isInteger(item.id) && /^[a-z0-9-]+$/.test(item.neetcode)
        : isByte ? /^[a-z0-9-]+\/[a-z0-9-]+$/.test(item.exercise)
        : /^https:\/\/[^\s"<>]+$/.test(item.source) && item.topic?.trim();
      if (!questions.has(item.slug) || !item.recap?.trim() || !item.title?.trim() ||
          !valid || (!reports && !['Easy', 'Medium', 'Hard'].includes(item.level))) {
        throw new Error(`Invalid ${title} lesson ${item.slug}`);
      }
      const previous = items[pos - 1], next = items[pos + 1];
      const link = (target, direction, label) => target
        ? `<a rel="${direction}" href="${route(target)}" title="${escape(target.title)}">${label}</a>` : '';
      const menu = `<template data-lesson-list="${key}">
        <nav class="blind-nav" data-reading="${anchor(item)}" data-list-slug="${item.slug}" aria-label="${title} 阅读顺序">
          <a data-list href="../${path}/#q-${anchor(item)}">返回 ${title} 题单</a>
          <span class="reading-position">${pad(pos+1)} / ${size}</span>
          <span class="blind-current">${escape(item.title)}</span>
          <a class="blind-source" href="${escape(list.url(item))}" target="_blank" rel="noopener" title="在新标签页打开${sourceLabel}">${sourceLabel}<span aria-hidden="true">↗</span></a>
          ${link(previous, 'prev', '上一题')}
          ${link(next, 'next', '下一题') || `<a data-finish href="../${path}/">回到题单</a>`}
        </nav>
      </template>`;
      menus.set(item.slug, (menus.get(item.slug) || '') + menu);
    }

    function row(item) {
      const question = questions.get(item.slug);
      const number = pad(items.indexOf(item) + 1);
      const id = anchor(item);
      const name = escape(item.title);
      return `<div class="blind-row" id="q-${id}">
        <a data-blind-id="${id}" data-slug="${item.slug}" data-alias="${escape(question.title)}" href="${route(item)}" aria-labelledby="name-${id}">
          <span class="blind-number">${number}</span>
          <span class="blind-name" id="name-${id}">${name}<span lang="zh-CN">${escape(question.titleZh)}</span></span>
          ${isBlind ? `<span class="blind-id">LC ${item.id}</span>` : ''}
          <span class="blind-level">${escape(reports ? item.topic : item.level)}</span>
          <span class="blind-open" aria-hidden="true"></span>
          <p class="recap">${escape(item.recap)}</p>
        </a>
        <button type="button" hidden data-star aria-label="加入复习 · ${name}" aria-pressed="false"><span aria-hidden="true">☆</span></button>
      </div>`;
    }
    const supplement = i => isByte && i === 15;
    const rail = groups.map((group, i) => `${supplement(i) ? '<div class="supplement">补充章节</div>' : ''}<a href="#topic-${i+1}"><span>${pad(i+1)}</span>${escape(group.title)}<small>${group.items.length}</small></a>`).join('\n');
    const sections = groups.map((group, i) => `<section id="topic-${i+1}">
      <h2>${escape(group.title)}<span lang="zh-CN">${escape(group.zh)}</span>${isByte && i >= 15 ? '<small>补充</small>' : ''}</h2>
      ${group.items.map(row).join('\n      ')}
    </section>`).join('\n    ');
    const switches = lists.filter(candidate => candidate !== list).map(other =>
      `<a class="blind-entry" data-other="${other.key}" href="../${other.path}/">${other.title}</a>`).join('');
    const index = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="顺序阅读 ${title} 的中文思路，打开每道题的交互图解和完整代码。">
  <title>${title} 顺序阅读 · Algorithm Visuals</title>
  <link rel="stylesheet" href="../assets/tokens.css">
  <link rel="stylesheet" href="../assets/base.css">
  <script src="../assets/progress.js"></script>
  ${asset}
</head>
<body class="catalog-page blind-index" data-reading-list="${key}">
<main>
  <header><a href="../">← Algo Visual / 返回目录</a><nav class="reading-links" aria-label="切换题单">${switches}</nav></header>
  <div class="blind-heading">
    <h1>${title}</h1>
    ${reports ? '<span class="blind-original">不同岗位的面经与对应练习版本</span>'
      : `<a class="blind-original" href="${list.source}" target="_blank" rel="noopener">${list.publisher} 原题单 <span aria-hidden="true">↗</span></a>`}
    <span data-completed hidden></span>
    <a data-resume href="${route(items[0])}">从第 01 题开始</a>
  </div>
  <div class="blind-layout">
    <aside>
      <nav aria-label="题单章节">${rail}</nav>
    </aside>
    <div class="blind-content">
      <div class="blind-tools" hidden>
        <div class="reading-modes" role="group" aria-label="阅读模式">
          <button type="button" data-titles aria-pressed="true" aria-controls="reading-list">只看题目</button>
          <button type="button" data-quick aria-pressed="false" aria-controls="reading-list">速读模式</button>
        </div>
        <button type="button" data-review-only aria-pressed="false" aria-controls="reading-list">只看复习</button>
        <input type="search" aria-label="搜索题目或题号" placeholder="搜索题目或题号" aria-controls="reading-list">
      </div>
      <div id="reading-list">
        ${sections}
        <p data-empty hidden><span role="status"></span> <button type="button">清除筛选</button></p>
      </div>
    </div>
  </div>
</main>
</body>
</html>`;
    return {path, index};
  });
  // The two implementations are separate pages for the same exercise.
  menus.set('recursive-reverse-linked-list', menus.get('reverse-linked-list'));
  function lesson(html, slug) {
    if (!menus.has(slug)) return html;
    return html.replace('</head>', asset + '\n</head>').replace('</body>', menus.get(slug) + '\n</body>');
  }
  return { pages, lesson };
}
