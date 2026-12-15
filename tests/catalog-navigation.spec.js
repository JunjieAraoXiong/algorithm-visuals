const { test, expect } = require('@playwright/test');
const registry = require('../src/questions.json');

// Counts follow the registry so adding a question does not break these checks.
const questions = registry.chapters.flatMap(chapter => chapter.questions);
const TOTAL = questions.length;
const tagged = (...ids) => questions.filter(question => ids.every(id => question.tags.includes(id))).length;
const inChapter = id => registry.chapters.find(chapter => chapter.slug === id).questions.length;

test('chapter and search state survives reload and browser navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.card:visible')).toHaveCount(TOTAL);
  await page.locator('.chapter-link[data-chapter="linked-lists"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(inChapter('linked-lists'));
  await page.getByRole('searchbox', { name: '搜索题目或模式' }).fill('递归');
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('searchbox')).toHaveValue('递归');
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('.card:visible')).toHaveCount(TOTAL);
});

test('an empty search can recover, and matching questions navigate to working guides', async ({ page }) => {
  await page.goto('/?q=not-a-real-algorithm');
  await expect(page.getByRole('heading', { name: '没有找到匹配的图解' })).toBeVisible();
  await page.getByRole('button', { name: '清除筛选' }).click();
  await expect(page.locator('.card:visible')).toHaveCount(TOTAL);
  await page.getByRole('searchbox').fill('invert');
  await page.locator('.card:visible').click();
  const next = page.locator('[data-action="next"]:visible').first();
  await next.click();
  await expect(page.locator('[data-count]:visible').first()).toContainText('2 /');
});

test('the complete catalog remains usable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.card:visible')).toHaveCount(TOTAL);
  await page.locator('.card[href="./reverse-linked-list/"]').click();
  await expect(page).toHaveURL(/\/reverse-linked-list\//);
  await context.close();
});

test('standard technique names find questions across the book chapters', async ({ page }) => {
  await page.goto('/?q=sliding+window');
  await expect(page.locator('.card[href="./substring-anagrams/"]')).toBeVisible();
  await expect(page.locator('.card[href="./maximums-of-sliding-window/"]')).toBeVisible();
  await page.getByRole('searchbox').fill('monotonic queue');
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await expect(page.locator('.card:visible')).toHaveAttribute('href', './maximums-of-sliding-window/');
  await page.getByRole('searchbox').fill('单调队列');
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await expect(page.locator('.card:visible')).toHaveAttribute('href', './maximums-of-sliding-window/');
});

test('company and topic tag filters combine, persist in the URL, and clear', async ({ page }) => {
  await page.goto('/');
  const design = page.locator('.tag-filter[data-tag="design"]');
  const google = page.locator('.tag-filter[data-tag="google"]');
  await expect(page.locator('.card[href="./lru-cache/"] .chip-company')).toHaveText(/Google/);
  await design.click();
  await expect(design).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.card:visible')).toHaveCount(tagged('design'));
  await expect(page.locator('.card[href="./lru-cache/"]')).toBeVisible();
  await google.click();
  await expect(page).toHaveURL(/tags=design%2Cgoogle/);
  await expect(page.locator('.card:visible')).toHaveCount(tagged('design', 'google'));
  await expect(page.locator('.card[href="./serialize-and-deserialize-a-binary-tree/"]')).toBeHidden();
  await page.reload();
  await expect(page.locator('.card:visible')).toHaveCount(tagged('design', 'google'));
  await expect(google).toHaveAttribute('aria-pressed', 'true');
  await design.click();
  await google.click();
  await expect(page.locator('.card:visible')).toHaveCount(TOTAL);
  await page.getByRole('searchbox').fill('设计数据结构');
  await expect(page.locator('.card[href="./design-hashmap/"]')).toBeVisible();
});

test('lesson pages mark completion and review, and the catalog filters by them', async ({ page }) => {
  await page.goto('/subsets/');
  const done = page.locator('[data-progress="done"]');
  const review = page.locator('[data-progress="review"]');
  await expect(done).toHaveAttribute('aria-pressed', 'false');
  await done.click();
  await review.click();
  await expect(done).toHaveAttribute('aria-pressed', 'true');
  await expect(review).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/n-queens/');
  await page.locator('[data-progress="review"]').click();

  await page.goto('/');
  await expect(page.locator('[data-progress-summary]')).toHaveText(`已完成 1 / ${TOTAL}`);
  await expect(page.locator('.card[href="./subsets/"] .card-badge-done')).toBeVisible();
  await page.locator('[data-progress-filter="review"]').click();
  await expect(page).toHaveURL(/progress=review/);
  await expect(page.locator('.card:visible')).toHaveCount(2);
  await page.locator('[data-progress-filter="done"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await page.locator('[data-progress-filter="todo"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(TOTAL - 1);
  await page.locator('[data-progress-filter="todo"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(TOTAL);

  await page.goto('/subsets/');
  await page.locator('[data-progress="done"]').click();
  await page.goto('/?progress=done');
  await expect(page.locator('.card:visible')).toHaveCount(0);
});

test('progress can switch to a company question set, in step with the company filter', async ({ page }) => {
  for (const slug of ['shift-zeros-to-the-end', 'palindromic-linked-list']) {
    await page.goto(`/${slug}/`);
    await page.locator('[data-progress="done"]').click();
  }
  await page.goto('/');
  const summary = page.locator('[data-progress-summary]');
  const google = page.locator('[data-progress-scope="google"]');
  const chip = page.locator('.tag-company[data-tag="google"]');
  const total = Number(await chip.locator('.tag-count').textContent());
  expect(total).toBeGreaterThan(0);
  await expect(summary).toHaveText(`已完成 2 / ${TOTAL}`);
  await expect(google).toContainText(`1/${total}`);

  await google.click();
  await expect(page).toHaveURL(/tags=google/);
  await expect(google).toHaveAttribute('aria-pressed', 'true');
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(summary).toHaveText(`Google 题单 · 已完成 1 / ${total}`);
  await expect(page.locator('[data-progress-ring-total]')).toHaveText(`/${total}`);
  await expect(page.locator('.card:visible')).toHaveCount(total);
  await page.locator('[data-progress-filter="done"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await expect(page.locator('.card[href="./shift-zeros-to-the-end/"]')).toBeVisible();

  await page.locator('[data-progress-scope=""]').click();
  await expect(chip).toHaveAttribute('aria-pressed', 'false');
  await expect(summary).toHaveText(`已完成 2 / ${TOTAL}`);
  await expect(page.locator('.card:visible')).toHaveCount(2);

  // Picking the company chip in the filters switches the progress view too.
  await chip.click();
  await expect(google).toHaveAttribute('aria-pressed', 'true');
  await expect(summary).toHaveText(`Google 题单 · 已完成 1 / ${total}`);
});

test('the catalog stacks into one column on phones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const width = await page.locator('.catalog-content').evaluate(element => element.getBoundingClientRect().width);
  expect(width).toBeGreaterThan(300);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('back to the catalog returns to the chapter and scroll position the reader left', async ({ page }) => {
  await page.goto('/?chapter=backtracking');
  const card = page.locator('.card[href="./n-queens/"]');
  await card.scrollIntoViewIfNeeded();
  const left = await page.evaluate(() => scrollY);
  expect(left).toBeGreaterThan(300);
  await card.click();
  await expect(page).toHaveURL(/\/n-queens\//);
  await page.locator('a.back-link').click();
  await expect(page).toHaveURL(/\?chapter=backtracking$/);
  await expect(page.locator('.card:visible')).toHaveCount(inChapter('backtracking'));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(left);
});
