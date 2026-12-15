// The same sequence drives the reading index and the links inside each lesson.
export function blind75(groups, questions, escape) {
  const items = groups.flatMap(group => group.items);
  if (items.length !== 75 || new Set(items.map(item => item.id)).size !== 75 ||
      new Set(items.map(item => item.slug)).size !== 75) {
    throw new Error('Blind 75 needs exactly 75 different problem IDs and lesson slugs');
  }
  for (const item of items) {
    if (!questions.has(item.slug) || !item.recap?.trim() || !item.title?.trim() ||
        !Number.isInteger(item.id) || !/^[a-z0-9-]+$/.test(item.neetcode) ||
        !['Easy', 'Medium', 'Hard'].includes(item.level)) {
      throw new Error(`Invalid Blind 75 lesson ${item.id} (${item.slug})`);
    }
  }
  const pad = n => String(n).padStart(2, '0');
  const route = item => `../${item.slug}/?list=blind75`;
  const title = item => escape(item.title);
  const linkTo = item => `https://neetcode.io/problems/${item.neetcode}/question?list=blind75`;
  const asset = '<link rel="stylesheet" href="../assets/blind-75.css">\n<script defer src="../assets/blind-75.js"></script>';

  function lesson(html, slug) {
    const pos = items.findIndex(item => item.slug === slug);
    if (pos < 0) return html;
    const item = items[pos];
    const previous = items[pos - 1], next = items[pos + 1];
    const nav = `<template id="blind-lesson">
      <nav class="blind-nav" data-reading="${item.id}" aria-label="Blind 75 阅读顺序">
        <a data-list href="../blind-75/#q-${item.id}">Blind 75　${pad(pos+1)} / 75</a>
        <span class="blind-current">${title(item)}</span>
        <a class="blind-source" href="${linkTo(item)}" target="_blank" rel="noopener">原题</a>
        ${previous ? `<a rel="prev" href="${route(previous)}" title="${title(previous)}">上一题</a>` : ''}
        ${next ? `<a rel="next" href="${route(next)}" title="${title(next)}">下一题</a>` : '<a data-finish href="../blind-75/">回到题单</a>'}
      </nav>
    </template>`;
    return html.replace('</head>', asset + '\n</head>').replace('</body>', nav + '\n</body>');
  }

  function row(item) {
    const question = questions.get(item.slug);
    const number = pad(items.indexOf(item) + 1);
    return `<div class="blind-row" id="q-${item.id}">
        <a data-blind-id="${item.id}" data-slug="${item.slug}" href="${route(item)}">
          <span class="blind-number">${number}</span>
          <span class="blind-name">${title(item)}<span lang="zh-CN">${escape(question.titleZh)}</span></span>
          <span class="blind-id">LC ${item.id}</span>
          <span class="blind-level">${item.level}</span>
          <span class="blind-open" aria-hidden="true"></span>
        </a>
        <p class="recap">${escape(item.recap)}</p>
      </div>`;
  }
  const rail = groups.map((group, i) => `<a href="#topic-${i+1}"><span>${pad(i+1)}</span>${escape(group.title)}<small>${group.items.length}</small></a>`).join('\n');
  const sections = groups.map((group, i) => `<section id="topic-${i+1}">
      <h2>${escape(group.title)}<span lang="zh-CN">${escape(group.zh)}</span></h2>
      ${group.items.map(row).join('\n      ')}
    </section>`).join('\n    ');
  const index = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="按 NeetCode 顺序阅读 Blind 75 的中文思路，打开每道题的交互图解和 Python 代码。">
  <title>Blind 75 顺序阅读 · Algorithm Visuals</title>
  <link rel="stylesheet" href="../assets/tokens.css">
  <link rel="stylesheet" href="../assets/base.css">
  <script src="../assets/progress.js"></script>
  ${asset}
</head>
<body class="catalog-page blind-index">
<main>
  <header><a href="../">← Algo Visual / 返回目录</a></header>
  <div class="blind-heading">
    <h1>Blind 75</h1>
    <a class="blind-original" href="https://neetcode.io/practice/practice/blind75">NeetCode 题单</a>
    <span data-completed hidden></span>
    <a data-resume href="${route(items[0])}">从第 01 题开始</a>
  </div>
  <div class="blind-layout">
    <aside>
      <nav aria-label="题单章节">${rail}</nav>
    </aside>
    <div class="blind-content">
      <div class="blind-tools" hidden>
        <button type="button" data-quick aria-pressed="false" aria-controls="reading-list">速读模式</button>
        <span data-mode>只看题目</span>
        <input type="search" aria-label="搜索题目或题号" placeholder="搜索题目或题号">
      </div>
      <div id="reading-list">
        ${sections}
        <p data-empty hidden>没有匹配的题目。<button type="button">清除搜索</button></p>
      </div>
    </div>
  </div>
</main>
</body>
</html>`;

  return { index, lesson };
}
