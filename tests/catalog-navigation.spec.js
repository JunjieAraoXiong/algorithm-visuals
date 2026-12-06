const { test, expect } = require('@playwright/test');

test('chapter and search state survives reload and browser navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.card:visible')).toHaveCount(129);
  await page.locator('.chapter-link[data-chapter="linked-lists"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(10);
  await page.getByRole('searchbox', { name: '搜索题目或模式' }).fill('递归');
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('searchbox')).toHaveValue('递归');
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('.card:visible')).toHaveCount(129);
});

test('an empty search can recover, and matching questions navigate to working guides', async ({ page }) => {
  await page.goto('/?q=not-a-real-algorithm');
  await expect(page.getByRole('heading', { name: '没有找到匹配的图解' })).toBeVisible();
  await page.getByRole('button', { name: '清除筛选' }).click();
  await expect(page.locator('.card:visible')).toHaveCount(129);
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
  await expect(page.locator('.card:visible')).toHaveCount(129);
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
  await expect(page.locator('.card:visible')).toHaveCount(14);
  await expect(page.locator('.card[href="./lru-cache/"]')).toBeVisible();
  await google.click();
  await expect(page).toHaveURL(/tags=design%2Cgoogle/);
  await expect(page.locator('.card:visible')).toHaveCount(13);
  await expect(page.locator('.card[href="./serialize-and-deserialize-a-binary-tree/"]')).toBeHidden();
  await page.reload();
  await expect(page.locator('.card:visible')).toHaveCount(13);
  await expect(google).toHaveAttribute('aria-pressed', 'true');
  await design.click();
  await google.click();
  await expect(page.locator('.card:visible')).toHaveCount(129);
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
  await expect(page.locator('[data-progress-summary]')).toHaveText('已完成 1 / 129');
  await expect(page.locator('.card[href="./subsets/"] .card-badge-done')).toBeVisible();
  await page.locator('[data-progress-filter="review"]').click();
  await expect(page).toHaveURL(/progress=review/);
  await expect(page.locator('.card:visible')).toHaveCount(2);
  await page.locator('[data-progress-filter="done"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(1);
  await page.locator('[data-progress-filter="todo"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(128);
  await page.locator('[data-progress-filter="todo"]').click();
  await expect(page.locator('.card:visible')).toHaveCount(129);

  await page.goto('/subsets/');
  await page.locator('[data-progress="done"]').click();
  await page.goto('/?progress=done');
  await expect(page.locator('.card:visible')).toHaveCount(0);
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
  await expect(page.locator('.card:visible')).toHaveCount(12);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(left);
});
