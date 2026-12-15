const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce' });

const lesson = '/shortest-transformation-sequence/';

test('Six coding parts turn the interview plan into wildcard BFS', async ({ page }) => {
  await page.goto(lesson + '?list=bytebytego#step=0');
  await expect(page.locator('[data-method="wildcard"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-animation-panel]')).toContainText('面试思路');
  await expect(page.locator('[data-example]')).toHaveValue('classic');
  const next = page.locator('[data-action="next"]');
  for (const key of ['w-check', 'w-store', 'w-res', 'w-level', 'w-pattern', 'w-clear']) {
    const line = page.locator(`[data-source-key="${key}"]`);
    await expect(line).toBeHidden();
    await next.click();
    await expect(line).toBeVisible();
    await expect(line).toHaveAttribute('aria-current', 'step');
  }
  await page.locator('[data-run]').click();
  await next.press('End');
  await expect(page.locator('[data-result]')).toContainText('5');
  await expect(page.locator('[data-path]')).toHaveText('hit → hot → dot → dog → cog');
});

test('Clearing *ot preserves the next BFS layer on rewind and reload', async ({ page }) => {
  await page.goto(lesson);
  await page.locator('[data-run]').click();
  const picker = page.locator('[data-step-select]');
  const clear = picker.locator('option').filter({ hasText: '清空 *ot' }).first();
  await picker.selectOption(await clear.getAttribute('value'));
  const bucket = page.locator('[data-bucket]');
  const queue = page.locator('[data-queue]');
  const visited = page.locator('[data-visited]');
  await expect(page.locator('[data-source-key="w-clear"]')).toHaveAttribute('aria-current', 'step');
  await expect(bucket).toContainText('[]');
  await expect(queue).toContainText(/dot.*lot/s);
  await expect(queue).not.toContainText(/hit|hot|dog|log|cog/);
  for (const word of ['hit', 'hot', 'dot', 'lot']) await expect(visited).toContainText(word);
  const url = page.url();
  await page.locator('[data-action="next"]').press('ArrowLeft');
  for (const word of ['hot', 'dot', 'lot']) await expect(bucket).toContainText(word);
  await expect(queue).toContainText(/dot.*lot/s);
  await page.locator('[data-action="next"]').click();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(bucket).toContainText('[]');
  await expect(queue).toContainText(/dot.*lot/s);
  await expect(page.locator('[data-source-key="w-clear"]')).toHaveAttribute('aria-current', 'step');
});

test('The concept trace keeps the word count and execution restores the coding plan', async ({ page }) => {
  await page.goto(lesson);
  const steps = page.locator('[data-step-select] option');
  const fullLength = await steps.count();
  await page.locator('[data-mode="concept"]').click();
  const shortLength = await steps.count();
  expect(shortLength).toBeLessThanOrEqual(10);
  expect(shortLength).toBeLessThan(fullLength);
  await page.locator('[data-action="next"]').press('End');
  await expect(page.locator('[data-result]')).toContainText('5');
  await page.locator('[data-mode="execution"]').click();
  await expect(steps).toHaveCount(fullLength);
  await expect(page.locator('[data-source-key="w-check"]')).toBeHidden();
});

test('Revealing a prediction lets the learner inspect the current step before advancing', async ({ page }) => {
  await page.goto(lesson);
  await page.locator('[data-run]').click();
  await page.locator('[data-predict]').check();
  const quiz = page.locator('[data-quiz]');
  const next = page.locator('[data-action="next"]');
  const picker = page.locator('[data-step-select]');
  const steps = await picker.locator('option').count();
  for (let i = 0; i < steps && !(await quiz.isVisible()); i++) {
    if (await next.isDisabled()) break;
    await next.click();
  }
  await expect(quiz).toBeVisible();
  const step = await picker.inputValue();
  await page.locator('[data-reveal]').click();
  await expect(picker).toHaveValue(step);
  await next.click();
  await expect(picker).not.toHaveValue(step);
});

test('A direct transformation counts both words, and both failure cases return zero', async ({ page }) => {
  await page.goto(lesson);
  for (const [example, result] of [['direct', '2'], ['missing', '0'], ['disconnected', '0']]) {
    await page.locator('[data-example]').selectOption(example);
    await page.locator('[data-action="next"]').press('End');
    await expect(page.locator('[data-result]')).toContainText(result);
  }
});

test('Both original BFS methods still solve the red to hit example', async ({ page }) => {
  await page.goto(lesson);
  for (const method of ['bfs', 'bidirectional']) {
    await page.locator(`[data-method="${method}"]`).click();
    await page.locator('[data-case]').selectOption('book');
    await page.locator('[data-action="next"]').press('End');
    await expect(page.locator('[data-expression]:visible')).toContainText(/=\s*5\b/);
  }
});
