const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce' });

test('The five writing steps turn the plan into Python before DFS begins', async ({ page }) => {
  await page.goto('/clone-graph/?list=bytebytego#step=0');
  const next = page.locator('[data-action="next"]');
  await expect(page.locator('.operation p')).toContainText('DFS');
  await expect(page.locator('[data-program="dfs"] .plan:visible')).toHaveCount(5);
  for (const key of ['map', 'reuse', 'register', 'append', 'result']) {
    const statement = page.locator(`[data-source-key="${key}"]`);
    await expect(statement).toBeHidden();
    await next.click();
    await expect(statement).toBeVisible();
    await expect(statement).toHaveAttribute('aria-current', 'step');
  }
  await next.click();
  await expect(page.locator('[data-copy-label]')).toHaveText('当前副本');
  await expect(page.locator('[data-path]')).toHaveText('空');
});

test('Clone Graph returns the existing clone before the caller appends it', async ({ page }) => {
  await page.goto('/clone-graph/');
  await expect(page.locator('[data-method="dfs"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-example]')).toHaveValue('square');
  await page.locator('[data-run]').click();

  const next = page.locator('[data-action="next"]');
  const path = page.locator('.trace-scene [data-path]');
  const neighbors = page.locator('.trace-scene [data-neighbors]');
  const reuse = page.locator('[data-source-key="reuse"][aria-current="step"]');
  const steps = await page.locator('[data-step-select] option').count();
  for (let i = 0; i < steps && !(await reuse.isVisible()); i++) {
    if (await next.isDisabled()) break;
    await next.click();
  }
  await expect(reuse).toBeVisible();
  await expect(path).toContainText('1 → 2 → 1');
  await expect(neighbors).toContainText('1′.neighbors = []');

  await next.click();
  await expect(page.locator('[data-source-key="append"]')).toHaveAttribute('aria-current', 'step');
  await expect(neighbors).toContainText('2′.neighbors = [1′]');
  await next.press('ArrowLeft');
  await expect(reuse).toBeVisible();
  await expect(path).toContainText('1 → 2 → 1');
  await expect(neighbors).toContainText('1′.neighbors = []');

  await next.press('End');
  await expect(page.locator('[data-source-key="result"]')).toHaveAttribute('aria-current', 'step');
  await expect(next).toBeDisabled();
  const description = await page.locator('[data-original] desc').textContent();
  expect((await page.locator('[data-copy] desc').textContent()).replaceAll('′', '')).toEqual(description);
});

test('Clone Graph restores the selected BFS example and step on reload', async ({ page }) => {
  await page.goto('/clone-graph/');
  const bfs = page.locator('[data-method="bfs"]');
  const example = page.locator('[data-example]');
  await bfs.click();
  await example.selectOption('pair');
  await page.locator('[data-action="next"]').press('End');
  const url = page.url();
  await expect(page.locator('[data-action="next"]')).toBeDisabled();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(bfs).toHaveAttribute('aria-pressed', 'true');
  await expect(example).toHaveValue('pair');
  await expect(page.locator('[data-action="next"]')).toBeDisabled();
  await expect(page.locator('[data-source-key][aria-current="step"]')).toContainText('return');
});
