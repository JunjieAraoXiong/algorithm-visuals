const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce' });

const lesson = '/longest-increasing-path/';
const emptyMemo = Array(9).fill('·');

async function expectCurrent(page, key) {
  const line = page.locator(`[data-source-key="${key}"]`);
  await expect(line).toBeVisible();
  await expect(line).toHaveAttribute('aria-current', 'step');
}

test('The five Python parts lead to the full scan and its longest path', async ({ page }) => {
  await page.goto(lesson + '?list=bytebytego&example=classic#step=0');
  await expect(page.locator('[data-animation-panel]')).toContainText('面试思路');
  const next = page.locator('[data-action="next"]');
  for (const key of ['known', 'single', 'extend', 'save', 'answer']) {
    await expect(page.locator(`[data-source-key="${key}"]`)).toBeHidden();
    await next.click();
    await expectCurrent(page, key);
  }
  await next.click();
  const memo = page.locator('[data-memo-cell]');
  await expect(memo).toHaveText(emptyMemo);
  await next.press('End');
  await expectCurrent(page, 'answer');
  await expect(next).toBeDisabled();
  await expect(page.locator('[data-result]')).toHaveText('4');
  await expect(page.locator('[data-path]')).toHaveText('1 → 2 → 6 → 9');
  await expect(memo).toHaveText(['1', '1', '2', '2', '2', '1', '3', '4', '2']);
});

test('A cache hit reuses an existing length and survives a permalink reload', async ({ page }) => {
  await page.goto(lesson);
  await page.locator('[data-action="next"]').click();
  await page.locator('[data-run]').click();
  const memo = page.locator('[data-memo-cell]');
  await expect(memo).toHaveText(emptyMemo);
  const picker = page.locator('[data-step-select]');
  const hit = picker.locator('option').filter({ hasText: '命中' }).first();
  await picker.selectOption(await hit.getAttribute('value'));
  await expectCurrent(page, 'cached');
  const lengths = await memo.allTextContents();
  expect(lengths).toContain('1');
  const url = page.url();
  await expect(page).toHaveURL(/#step=\d+$/);
  await page.reload();
  await expect(page).toHaveURL(url);
  await expectCurrent(page, 'cached');
  await expect(memo).toHaveText(lengths);
  await page.locator('[data-action="previous"]').click();
  await expect(memo).toHaveText(lengths);
  await page.locator('[data-action="next"]').click();
  await expectCurrent(page, 'cached');
  await expect(memo).toHaveText(lengths);
});

test('Standalone dfs(2, 1) fills only reachable cells and returns a local best', async ({ page }) => {
  await page.goto(lesson);
  await page.locator('[data-focus]').click();
  const memo = page.locator('[data-memo-cell]');
  const result = page.locator('[data-result]');
  await expect(memo).toHaveText(emptyMemo);
  await expect(result).toHaveText('—');
  await page.locator('[data-action="next"]').press('End');
  await expectCurrent(page, 'return');
  await expect(page.locator('[data-best]')).toHaveText('4');
  await expect(result).toHaveText('—');
  await expect(memo).toHaveText(['1', '1', '·', '2', '2', '1', '3', '4', '·']);
});

test('The same start sees two complete branches in the row-major scan', async ({ page }) => {
  await page.goto(lesson + '?example=classic#step=0');
  await page.locator('[data-matrix] button').nth(7).click();
  const memo = page.locator('[data-memo-cell]');
  await expect(memo).toHaveText(emptyMemo);
  await page.reload();
  await expect(page.locator('[data-stack]')).toHaveText('(2, 1)');
  await page.locator('[data-focus]').click();
  await expect(page.locator('[data-stack]')).toHaveText('(2, 1)');
  await expect(memo).toHaveText(['1', '1', '2', '2', '2', '1', '3', '·', '·']);
  const next = page.locator('[data-action="next"]');
  const hits = [];
  while (await page.locator('[data-result]').textContent() === '3') {
    if (await page.locator('[data-source-key="cached"]').getAttribute('aria-current')) {
      hits.push(await page.locator('[data-stack]').textContent());
    }
    if (await page.locator('[data-source-key="save"]').getAttribute('aria-current')) {
      await expect(page.locator('[data-best]')).toHaveText('4');
    }
    await expect(next).toBeEnabled();
    await next.click();
  }
  expect(hits).toEqual(['(2, 1) → (1, 1)', '(2, 1) → (2, 0)']);
  await expectCurrent(page, 'update');
  await expect(page.locator('[data-result]')).toHaveText('4');
});

test('Shared suffixes, equal neighbors and a single cell have distinct memo tables', async ({ page }) => {
  await page.goto(lesson);
  await page.locator('[data-run]').click();
  for (const [example, result, memo] of [
    ['diamond', '3', ['3', '2', '2', '1']],
    ['equal', '1', ['1', '1', '1', '1']],
    ['single', '1', ['1']],
  ]) {
    await page.locator('[data-example]').selectOption(example);
    await page.locator('[data-action="next"]').press('End');
    await expectCurrent(page, 'answer');
    await expect(page.locator('[data-result]')).toHaveText(result);
    await expect(page.locator('[data-memo-cell]')).toHaveText(memo);
  }
});
