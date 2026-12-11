import fs from 'node:fs';
import path from 'node:path';
import { interviewQuestions, practiceStages, questionGroups } from '../src/interview-questions.mjs';
import { studyTopics } from '../src/study-topics.mjs';

const statusLabels = { practiced: '已练习', review: '待复习', done: '已完成' };

const progressKey = question => question.visual ?? 'prep-' + question.id;
const questionAnchor = question => 'question-' + question.id;

export function buildStudy(outputRoot, visuals, html, fail) {
  const topicsById = new Map(studyTopics.map(topic => [topic.id, topic]));
  const visualsBySlug = new Map(visuals.map(visual => [visual.slug, visual]));
  const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const questionIds = new Set();
  for (const question of interviewQuestions) {
    if (!safeSlug.test(question.id) || questionIds.has(question.id)
        || !Object.hasOwn(questionGroups, question.group) || !Object.hasOwn(practiceStages, question.stage)
        || question.topics.some(topic => !topicsById.has(topic))
        || (question.visual && !visualsBySlug.has(question.visual))
        || (!question.visual && visualsBySlug.has(progressKey(question)))
        || question.followups.length < 2 || question.followups.length > 3) {
      fail('invalid interview practice entry: ' + question.id);
    }
    questionIds.add(question.id);
  }
  if (topicsById.size !== studyTopics.length) fail('study topic IDs must be unique');
  for (const topic of studyTopics) {
    if (!safeSlug.test(topic.id) || topic.terms.length < 5 || topic.terms.length > 6
        || topic.visuals.some(slug => !visualsBySlug.has(slug))) {
      fail('invalid study topic: ' + topic.id);
    }
  }

  const navigation = [
    ['dashboard', '学习总览'], ['study', '专题学习'], ['question-bank', '面试题库'], ['', '图解库']
  ];
  const files = [];
  function page(route, base, current, title, description, body) {
    const file = path.join(outputRoot, route, 'index.html');
    const assets = base + 'assets/';
    const nav = navigation.map(([slug, label]) =>
      `<a href="` + base + (slug ? slug + '/' : '') + `"`
      + (slug === current ? ' aria-current="page"' : '') + '>' + label + '</a>'
    ).join('');
    const markup = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>` + html(title) + ` | Algorithm Visuals</title>
  <meta name="description" content="` + html(description) + `">
  <link rel="stylesheet" href="` + assets + `theme.css">
  <link rel="stylesheet" href="` + assets + `prep.css">
  <script src="` + assets + `theme.js"></script>
  <script src="` + assets + `progress.js"></script>
  <script src="` + assets + `prep.js" defer></script>
</head>
<body class="prep-page" data-prep-base="` + base + `">
<main class="prep-shell" id="main">
  <header class="prep-header"><nav aria-label="学习导航">` + nav + `</nav></header>
  ` + body + `
</main>
</body>
</html>
`;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, markup);
    files.push(file);
  }

  const bilingual = item => `<span lang="en">${html(item.title)}</span><small>${html(item.zh)}</small>`;
  const questionLink = (base, question) =>
    `<a href="` + base + 'question-bank/#' + questionAnchor(question) + '">' + bilingual(question) + '</a>';
  const topicIndex = base => `<ul class="prep-topic-index">` + studyTopics.map(topic =>
    `<li><a href="` + base + 'study/' + topic.id + '/">' + bilingual(topic) + '</a></li>'
  ).join('') + '</ul>';

  const priority = interviewQuestions.filter(question => question.group === 'priority');
  const keys = interviewQuestions.map(progressKey).join(' ');
  page('dashboard', '../', 'dashboard', '学习总览', '继续上次的学习，查看面试题库进度和优先练习。', `
  <div class="prep-heading"><h1>学习总览</h1></div>
  <div class="prep-dashboard">
    <section class="prep-resume" aria-labelledby="continue-heading">
      <h2 id="continue-heading">继续学习</h2>
      <p data-resume-title>从面向对象设计开始</p>
      <a class="prep-primary" data-resume href="../study/ood/">打开专题</a>
    </section>
    <section class="prep-progress" data-prep-dashboard="` + keys + `" aria-labelledby="progress-heading">
      <h2 id="progress-heading">面试题库进度</h2>
      <ul>` + Object.entries(statusLabels).map(([status, label]) =>
    `<li><a href="../question-bank/?progress=` + status + '"><strong data-count-status="' + status + '">' +
      '…</strong><span>' + label + '</span></a></li>'
  ).join('') + `</ul>
      <p class="prep-muted">共 ` + interviewQuestions.length + ` 题，可同时勾选多个状态。</p>
      <a href="../?progress=done">查看已完成的图解</a>
    </section>
    <section class="prep-priority" aria-labelledby="priority-heading">
      <h2 id="priority-heading">Databricks 优先练习</h2>
      <ol>` + priority.map(question => '<li>' + questionLink('../', question) + '</li>').join('') + `</ol>
    </section>
    <section class="prep-dashboard-topics" aria-labelledby="topic-heading">
      <h2 id="topic-heading">按专题继续</h2>
      ` + topicIndex('../') + `
    </section>
  </div>`);

  page('study', '../', 'study', '专题学习', '按主题复习算法基础、面试取舍和手推示例。', `
  <div class="prep-heading"><h1>专题学习</h1></div>
  ` + topicIndex('../') + `
  `);

  for (const topic of studyTopics) {
    const questionLinks = interviewQuestions.filter(question => question.topics.includes(topic.id))
      .map(question => '<li>' + questionLink('../../', question) + '</li>').join('');
    const visualLinks = topic.visuals.map(slug =>
      `<li><a href="../../` + slug + '/">' + bilingual({
        title: visualsBySlug.get(slug).title, zh: visualsBySlug.get(slug).titleZh
      }) + '</a></li>'
    ).join('');
    const terms = topic.terms.map(([term, definition]) =>
      `<div><dt lang="en">` + html(term) + '</dt><dd>' + html(definition) + '</dd></div>'
    ).join('');
    page(path.join('study', topic.id), '../../', 'study', topic.zh, topic.cue, `
  <div class="prep-heading">
    <p><a href="../">全部专题</a></p>
    <h1>` + html(topic.zh) + `</h1>
    <p lang="en">` + html(topic.title) + `</p>
  </div>
  <div class="prep-study-grid">
    <section class="prep-concepts" aria-labelledby="concept-heading">
      <h2 id="concept-heading">基础概念</h2>
      <dl class="prep-terms">` + terms + `</dl>
    </section>
    <aside class="prep-note" data-prep-topic="` + topic.id + `" data-topic-title="` + html(topic.zh) + `">
      <h2><label for="topic-note">我的笔记</label></h2>
      <textarea id="topic-note" rows="5" maxlength="4000" aria-describedby="note-status" disabled></textarea>
      <p class="prep-muted" id="note-status" role="status">笔记保存在此浏览器。</p>
    </aside>
    <section class="prep-decision" aria-labelledby="decision-heading">
      <h2 id="decision-heading">面试判断</h2>
      <dl class="prep-terms">
        <div><dt>什么时候用</dt><dd>` + html(topic.cue) + `</dd></div>
        <div><dt>不变量</dt><dd>` + html(topic.invariant) + `</dd></div>
        <div><dt>常见陷阱</dt><dd>` + html(topic.trap) + `</dd></div>
        <div><dt>取舍</dt><dd>` + html(topic.tradeoff) + `</dd></div>
      </dl>
      <h3>手推一例</h3>
      <ol class="prep-trace">` + topic.trace.map(step => '<li>' + html(step) + '</li>').join('') + `</ol>
    </section>
    <section class="prep-practice" aria-labelledby="practice-heading">
      <h2 id="practice-heading">相关题目</h2>
      <ul class="prep-link-list">` + questionLinks + `</ul>
      <h3>相关图解</h3>
      <ul class="prep-link-list">` + visualLinks + `</ul>
    </section>
  </div>`);
  }

  function questionDetails(question) {
    const stage = practiceStages[question.stage];
    const title = question.title + ' / ' + question.zh;
    const search = [title, question.aliases, stage, questionGroups[question.group], question.prompt,
      ...question.topics.map(id => topicsById.get(id).title + ' ' + topicsById.get(id).zh)].filter(Boolean).join(' ');
    return `<details class="prep-question" id="` + questionAnchor(question) + `" data-question-id="` + question.id + `"
      data-title="` + html(title) + `" data-stage="` + question.stage + `"
      data-topics="` + question.topics.join(' ') + `" data-progress-key="` + progressKey(question) + `"
      data-search="` + html(search) + `">
    <summary><span class="prep-question-name">` + bilingual(question) + `</span>
      <small class="prep-question-stage" lang="en">` + stage + `</small>
      <span class="prep-row-progress" data-row-progress hidden></span>
    </summary>
    <div class="prep-question-content">
      <p>` + html(question.prompt) + `</p>
      <h3>追问</h3>
      <ol>` + question.followups.map(item => '<li>' + html(item) + '</li>').join('') + `</ol>
      <details class="prep-evidence"><summary>来源与图解</summary>
        <p>` + html(question.evidence) + `</p>
        <ul>` + question.sources.map(([label, url]) =>
      '<li><a href="' + html(url) + '" target="_blank" rel="noopener noreferrer">' + html(label) + '</a></li>'
    ).join('') + (question.visual ? '<li><a href="../' + question.visual + '/">打开图解（含讲解）</a></li>' : '') + `</ul>
      </details>
      <div class="prep-question-tools" data-question-tools hidden role="group" aria-label="我的练习进度">
        ` + Object.entries(statusLabels).map(([status, label]) =>
      '<button type="button" aria-pressed="false" data-study-progress="' + status + '">' + label + '</button>'
    ).join('') + `
      </div>
    </div>
  </details>`;
  }

  const filterOptions = entries => entries.map(([value, label]) =>
    `<option value="` + value + '">' + html(label) + '</option>'
  ).join('');
  page('question-bank', '../', 'question-bank', '面试题库', '按练习轮次、专题和进度筛选 Databricks 面经题和算法练习题。', `
  <div class="prep-heading">
    <h1>面试题库</h1>
    <p>练习轮次为建议，候选人报告的实际轮次见来源。</p>
  </div>
  <form class="prep-filters" data-question-filters hidden aria-label="题库筛选">
    <label>搜索题库<input name="q" type="search" placeholder="题名或关键词" autocomplete="off"></label>
    <label>练习轮次<select name="stage"><option value="">所有轮次</option>` + filterOptions(Object.entries(practiceStages)) + `</select></label>
    <label>专题<select name="topic"><option value="">所有专题</option>` + filterOptions(studyTopics.map(topic => [topic.id, topic.zh])) + `</select></label>
    <label>进度<select name="progress"><option value="">所有进度</option>` + filterOptions(Object.entries(statusLabels)) + `</select></label>
  </form>
  <p class="prep-count" data-question-count role="status" hidden></p>
  <button class="prep-reset" type="button" data-question-reset hidden>清除筛选</button>
  <div data-question-groups>` + Object.entries(questionGroups).map(([id, label]) =>
    `<section class="prep-question-group" aria-labelledby="group-` + id + `" data-question-group>
      <h2 id="group-` + id + '">'+ html(label) + '</h2>' +
      interviewQuestions.filter(question => question.group === id).map(questionDetails).join('') + '</section>'
  ).join('\n') + '</div>');
  return files;
}
