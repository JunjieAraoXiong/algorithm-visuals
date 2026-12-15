import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { themeColors, themePage, themePaletteCss } from './theme-palette.mjs';
import { readingLists } from './blind-75.mjs';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.join(repositoryRoot, 'src');
const outputRoot = path.join(repositoryRoot, '_site');
const registryPath = path.join(sourceRoot, 'questions.json');
const readText = (file) => fs.readFileSync(file, 'utf8');
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

function fail(message) {
  throw new Error(`Site build failed: ${message}`);
}

function sameMembers(actual, expected, label) {
  const left = [...actual].sort();
  const right = [...expected].sort();
  if (JSON.stringify(left) !== JSON.stringify(right)) {
    fail(`${label}\n  actual: ${left.join(', ')}\nexpected: ${right.join(', ')}`);
  }
}

function pageLinks(html) {
  return [...html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)].map((match) => match[1]);
}

function catalogSlugs(html) {
  return [...html.matchAll(/<a\b[^>]*>/g)]
    .filter(([tag]) => /\bclass=["']([^"']+)["']/.exec(tag)?.[1].split(/\s+/).includes('card'))
    .map(([tag]) => /\bhref=["']\.\/([^/"']+)\/["']/.exec(tag)?.[1]);
}

function validateOutputLinks(htmlFiles) {
  for (const htmlFile of htmlFiles) {
    for (const link of pageLinks(readText(htmlFile))) {
      if (!link || link.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(link) || link.startsWith('//')) {
        continue;
      }

      const cleanLink = decodeURIComponent(link.split(/[?#]/, 1)[0]);
      if (!cleanLink) continue;
      const target = path.resolve(path.dirname(htmlFile), cleanLink);
      const relativeTarget = path.relative(outputRoot, target);
      if (relativeTarget.startsWith('..') || path.isAbsolute(relativeTarget)) {
        fail(`${path.relative(outputRoot, htmlFile)} points outside the published site: ${link}`);
      }

      const resolvedTarget = fs.existsSync(target) && fs.statSync(target).isDirectory()
        ? path.join(target, 'index.html')
        : target;
      if (!fs.existsSync(resolvedTarget)) {
        fail(`${path.relative(outputRoot, htmlFile)} has a missing local target: ${link}`);
      }
    }
  }
}

const registry = JSON.parse(readText(registryPath));
if (!Array.isArray(registry.chapters) || registry.chapters.length === 0) {
  fail('src/questions.json must contain at least one chapter');
}

const questions = registry.chapters.flatMap((chapter) => {
  const chapterDirectory = `${chapter.number}-${chapter.slug}`;
  return chapter.questions.map((question) => ({
    ...question,
    chapterDirectory,
    sourceDirectory: path.join(sourceRoot, 'chapters', chapterDirectory, question.directory)
  }));
});

const slugs = questions.map((question) => question.slug);
if (!Array.isArray(registry.systemDesign)) fail('src/questions.json must contain a systemDesign array');
const systemDesignRoot = path.join(sourceRoot, 'system-design');
const systemDesign = registry.systemDesign.map((question) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(question.slug) || question.slug === 'assets' ||
      !/^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(question.directory) ||
      typeof question.title !== 'string' || !question.title.trim() ||
      typeof question.titleZh !== 'string' || !question.titleZh.trim()) {
    fail('each system design question needs a safe slug, numbered directory, and bilingual titles');
  }
  const sourceDirectory = path.join(systemDesignRoot, question.directory);
  if (!fs.existsSync(path.join(sourceDirectory, 'index.html'))) {
    fail(`${question.slug} is registered but ${path.relative(repositoryRoot, sourceDirectory)}/index.html does not exist`);
  }
  return { ...question, sourceDirectory };
});
const systemDesignSlugs = systemDesign.map(question => question.slug);
const allSlugs = [...slugs, ...systemDesignSlugs];
if (new Set(allSlugs).size !== allSlugs.length) fail('algorithm and system design slugs must be globally unique');
const systemDesignDirectories = fs.existsSync(systemDesignRoot)
  ? fs.readdirSync(systemDesignRoot, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name)
  : [];
sameMembers(systemDesignDirectories, systemDesign.map(question => question.directory),
  'system design source directories must exactly match src/questions.json');

for (const question of questions) {
  // Topic tags describe the technique (1–3); company tags (kind "company")
  // say where the question is asked and do not count toward that limit.
  const topicTags = Array.isArray(question.tags) ? question.tags.filter(id => registry.tags?.[id]?.kind !== 'company') : [];
  if (!Array.isArray(question.tags) || topicTags.length < 1 || topicTags.length > 3 ||
      new Set(question.tags).size !== question.tags.length) {
    fail(`${question.slug} must have 1–3 unique topic tags`);
  }
  for (const id of question.tags) {
    const tag = registry.tags?.[id];
    if (!tag?.title || !tag?.titleZh || !Array.isArray(tag.aliases) || (tag.kind && tag.kind !== 'company')) {
      fail(`${question.slug} has an unknown or incomplete tag: ${id}`);
    }
  }
  const page = path.join(question.sourceDirectory, 'index.html');
  if (!fs.existsSync(page)) {
    fail(`${question.slug} is registered but ${path.relative(repositoryRoot, page)} does not exist`);
  }
}

// Hosts that build from a plain checkout (e.g. Vercel previews) may not ship
// git metadata; fall back to the source pages on disk there.
function listSourcePages() {
  try {
    return execFileSync(
      'git',
      ['ls-files', '--', 'src/chapters/*/*/index.html'],
      { cwd: repositoryRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).split(/\r?\n/).filter(Boolean);
  } catch {
    const chaptersRoot = path.join(sourceRoot, 'chapters');
    return fs.readdirSync(chaptersRoot, { withFileTypes: true })
      .filter((chapter) => chapter.isDirectory())
      .flatMap((chapter) => fs.readdirSync(path.join(chaptersRoot, chapter.name), { withFileTypes: true })
        .filter((question) => question.isDirectory())
        .map((question) => path.join(chaptersRoot, chapter.name, question.name, 'index.html')))
      .filter((page) => fs.existsSync(page))
      .map((page) => path.relative(repositoryRoot, page));
  }
}

const trackedSourcePages = listSourcePages();
const registeredSourcePages = questions.map((question) => path.relative(
  repositoryRoot,
  path.join(question.sourceDirectory, 'index.html')
));
sameMembers(
  trackedSourcePages,
  registeredSourcePages,
  'tracked question pages must exactly match src/questions.json'
);

const catalog = readText(path.join(sourceRoot, 'index.html'));
sameMembers(catalogSlugs(catalog), slugs, 'src/index.html cards must exactly match src/questions.json');
const systemDesignCards = [...catalog.matchAll(/<a\b[^>]*>/g)]
  .map(([tag]) => ({ tag, slug: /\bdata-system-design=["']([^"']+)["']/.exec(tag)?.[1] }))
  .filter(card => card.slug);
sameMembers(systemDesignCards.map(card => card.slug), systemDesignSlugs,
  'catalog system design cards must exactly match src/questions.json');
for (const { tag, slug } of systemDesignCards) {
  if (/\bhref=["']([^"']+)["']/.exec(tag)?.[1] !== `./${slug}/`) {
    fail(`system design catalog card ${slug} must link to its registered route`);
  }
}
const tagSlots = [...catalog.matchAll(/data-question-tags="([^"]+)"/g)].map(match => match[1]);
sameMembers(tagSlots, slugs, 'catalog tag slots must exactly match src/questions.json');
const questionsBySlug = new Map(questions.map(question => [question.slug, question]));
const readList = name => JSON.parse(readText(path.join(sourceRoot, name + '.json')));
const byteByteGo = readList('bytebytego');
const databricks = readList('databricks');
const readingList = readingLists(readList('blind-75'), byteByteGo, databricks, questionsBySlug, escapeHtml);
const isCompany = id => registry.tags[id].kind === 'company';
// Topic pills first, then company pills, as on LeetCode's problem list.
const orderedTags = ids => [...ids.filter(id => !isCompany(id)), ...ids.filter(isCompany)];
// A name that is the same in both languages (e.g. Meta) is shown once.
const tagLabel = tag => tag.titleZh === tag.title ? escapeHtml(tag.title)
  : `${escapeHtml(tag.title)}<span lang="zh-CN">${escapeHtml(tag.titleZh)}</span>`;
const listTitles = new Map();
for (const group of [...byteByteGo, ...databricks]) {
  for (const item of group.items) {
    listTitles.set(item.slug, [listTitles.get(item.slug), item.title].filter(Boolean).join(' '));
  }
}
const tagCounts = new Map();
for (const question of questions) {
  for (const id of question.tags) tagCounts.set(id, (tagCounts.get(id) || 0) + 1);
}
function tagFilterButton(id, extra) {
  const classes = ['tag-filter', isCompany(id) ? 'tag-company' : '', extra ? 'tag-extra' : ''].filter(Boolean).join(' ');
  return `<button type="button" class="${classes}" data-tag="${id}" aria-pressed="false">${tagLabel(registry.tags[id])}<span class="tag-count">${tagCounts.get(id)}</span></button>`;
}
const byCount = (a, b) => tagCounts.get(b) - tagCounts.get(a) || registry.tags[a].title.localeCompare(registry.tags[b].title);
const companyIds = [...tagCounts.keys()].filter(isCompany).sort(byCount);
const topicIds = [...tagCounts.keys()].filter(id => !isCompany(id)).sort(byCount);
const visibleTopics = 12;
const tagFilters = `<div class="tag-filters" data-tag-filters hidden>
        <div class="tag-row" role="group" aria-labelledby="company-filter-label"><span class="tag-row-label" id="company-filter-label">Companies<span lang="zh-CN">公司</span></span><div class="tag-list">${companyIds.map(id => tagFilterButton(id, false)).join('')}</div></div>
        <div class="tag-row" role="group" aria-labelledby="topic-filter-label"><span class="tag-row-label" id="topic-filter-label">Topics<span lang="zh-CN">主题</span></span><div class="tag-list">${topicIds.map((id, index) => tagFilterButton(id, index >= visibleTopics)).join('')}<button type="button" class="tag-more" aria-expanded="false" data-more="展开全部 ${topicIds.length} 个主题" data-less="收起">展开全部 ${topicIds.length} 个主题</button></div></div>
      </div>`;
if (!catalog.includes('<div class="tag-filters" data-tag-filters hidden></div>')) {
  fail('src/index.html must contain the tag filter slot');
}
const taggedCatalog = catalog
  .replace('<div class="tag-filters" data-tag-filters hidden></div>', () => tagFilters)
  .replace(/<span class="difficulty">(Easy|Medium|Hard)/g, (_, level) => `<span class="difficulty" data-level="${level.toLowerCase()}">${level}`)
  .replace(/<span class="chips" data-question-tags="([^"]+)"><\/span>/g, (_, slug) => {
    const ids = orderedTags(questionsBySlug.get(slug).tags);
    const aliases = [...ids.flatMap(id => registry.tags[id].aliases), listTitles.get(slug)].filter(Boolean).join(' ');
    const chips = ids.map(id => `<span class="chip${isCompany(id) ? ' chip-company' : ''}">${tagLabel(registry.tags[id])}</span>`).join('');
    return `<span class="chips" data-tags="${ids.join(' ')}" data-search-aliases="${escapeHtml(aliases)}">${chips}</span>`;
  });

const readme = readText(path.join(repositoryRoot, 'README.md'));
function readmeSlugs(heading) {
  const section = readme.split(`## ${heading}\n`)[1]?.split(/\n## /)[0] || '';
  return [...section.matchAll(/junjiearaoxiong\.github\.io\/algorithm-visuals\/([^/)]+)\//gi)]
    .map((match) => match[1]);
}
sameMembers(readmeSlugs('Visuals'), slugs, 'README algorithm links must exactly match src/questions.json');
sameMembers(readmeSlugs('System Design'), systemDesignSlugs,
  'README system design links must exactly match src/questions.json');

fs.rmSync(outputRoot, { recursive: true, force: true });
fs.mkdirSync(outputRoot, { recursive: true });
fs.cpSync(path.join(sourceRoot, 'assets'), path.join(outputRoot, 'assets'), { recursive: true });
for (const asset of ['visual.css', 'guide.css']) {
  fs.writeFileSync(path.join(outputRoot, 'assets', asset), themeColors(readText(path.join(sourceRoot, 'assets', asset))));
}
fs.appendFileSync(path.join(outputRoot, 'assets', 'theme.css'), themePaletteCss());
// Completion checklist and review list (stored in the reader's browser), and
// back links that return to the catalog view the reader left.
const progressAssets = assetPath => `<link rel="stylesheet" href="${assetPath}/progress.css">\n<script src="${assetPath}/progress.js"></script>\n<script src="${assetPath}/return.js"></script>\n`;
fs.writeFileSync(path.join(outputRoot, 'index.html'), themePage(taggedCatalog, './assets').replace('</head>', `${progressAssets('./assets')}</head>`));
fs.copyFileSync(path.join(sourceRoot, '.nojekyll'), path.join(outputRoot, '.nojekyll'));
const listPages = readingList.pages.map(list => {
  fs.mkdirSync(path.join(outputRoot, list.path), { recursive: true });
  const page = path.join(outputRoot, list.path, 'index.html');
  fs.writeFileSync(page, themePage(list.index, '../assets'));
  return page;
});


// "From idea to code" walkthroughs: check the step data, then inject the shared asset.
function validateDerivation(slug, html) {
  const block = /<script type="application\/json" data-derivation-steps>([\s\S]*?)<\/script>/.exec(html);
  if (!block) fail(`${slug} has data-derivation but no data-derivation-steps JSON`);
  let steps;
  try { steps = JSON.parse(block[1]); } catch (error) { fail(`${slug} derivation steps are not valid JSON: ${error.message}`); }
  if (!Array.isArray(steps) || steps.length < 3) fail(`${slug} derivation needs at least 3 steps`);
  steps.forEach((step, index) => {
    if (!['idea', 'choose', 'code', 'test', 'wrap'].includes(step.phase) || !step.title) {
      fail(`${slug} derivation step ${index + 1} needs a phase (idea/choose/code/test/wrap) and a title`);
    }
  });
  if (!steps.some(step => typeof step.code === 'string')) fail(`${slug} derivation never shows code`);
  return '<link rel="stylesheet" href="../assets/derivation.css">\n<script src="../assets/derivation.js" defer></script>\n';
}

for (const question of questions) {
  fs.cpSync(question.sourceDirectory, path.join(outputRoot, question.slug), { recursive: true });
  const page = path.join(outputRoot, question.slug, 'index.html');
  const lesson = themePage(readingList.lesson(readText(page), question.slug), '../assets');
  // LCA keeps its own stylesheet; the script only moves its title beside the code.
  const workbench = question.slug === 'lowest-common-ancestor' ? `
  <script src="../assets/workbench.js"></script>
` : `
  <link rel="stylesheet" href="../assets/workbench.css">
  <script src="../assets/workbench-tree.js"></script>
  <script src="../assets/workbench-legacy.js"></script>
  <script src="../assets/workbench.js"></script>
`;
  const readerControls = '<link rel="stylesheet" href="../assets/reader-controls.css">\n<script src="../assets/reader-controls.js" defer></script>\n';
  const derivation = lesson.includes('data-derivation') ? validateDerivation(question.slug, lesson) : '';
  const studio = lesson.includes('data-db-lesson') ? '<link rel="stylesheet" href="../assets/db-studio.css">\n' : '';
  fs.writeFileSync(page, lesson.replace('</head>', `${workbench}${readerControls}${derivation}${progressAssets('../assets')}${studio}</head>`));
}

for (const question of systemDesign) {
  fs.cpSync(question.sourceDirectory, path.join(outputRoot, question.slug), { recursive: true });
  const page = path.join(outputRoot, question.slug, 'index.html');
  fs.writeFileSync(page, themePage(readText(page), '../assets').replace('</head>', `${progressAssets('../assets')}</head>`));
}

validateOutputLinks([
  path.join(outputRoot, 'index.html'),
  ...listPages,
  ...[...questions, ...systemDesign].map((question) => path.join(outputRoot, question.slug, 'index.html'))
]);

console.log(`Built ${questions.length} algorithm visualizations and ${systemDesign.length} system design visualizations in ${path.relative(repositoryRoot, outputRoot)}/`);
