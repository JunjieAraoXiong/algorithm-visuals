const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce' });

const lesson = '/bipartite-graph-validation/';

async function expectResult(page, method, valid) {
  const key = (method === 'dfs' ? 'dfs-' : '') + (valid ? 'answer' : 'stop');
  const statement = page.locator(`[data-source-key="${key}"]`);
  await expect(page.locator('[data-action="next"]')).toBeDisabled();
  await expect(statement).toBeVisible();
  await expect(statement).toHaveAttribute('aria-current', 'step');
  await expect(statement).toContainText(valid ? 'return True' : 'return False');
}

test('The five BFS parts lead from the interview plan to a valid coloring of the path', async ({ page }) => {
  await page.goto(lesson + '?list=bytebytego#step=0');
  await expect(page.locator('[data-method="bfs"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-example]')).toHaveValue('path');
  const next = page.locator('[data-action="next"]');
  for (const key of ['init', 'seed', 'pop', 'paint', 'answer']) {
    const statement = page.locator(`[data-source-key="${key}"]`);
    await expect(statement).toBeHidden();
    await next.click();
    await expect(statement).toBeVisible();
    await expect(statement).toHaveAttribute('aria-current', 'step');
  }
  await next.click();
  const colors = page.locator('[data-colors] > span');
  await expect(colors).toHaveText(['0', '0', '0', '0', '0']);
  await next.press('End');
  await expectResult(page, 'bfs', true);
  await expect(colors).toHaveText(['1', '-1', '1', '1', '-1']);
});

test('BFS finds the conflict in the second component and restores it on reload', async ({ page }) => {
  await page.goto(lesson);
  const example = page.locator('[data-example]');
  const conflict = page.locator('[data-graph] .conflict');
  await example.selectOption('mixed');
  await page.locator('[data-run]').click();
  await page.locator('[data-action="next"]').press('End');
  await expectResult(page, 'bfs', false);
  await expect(page.locator('[data-colors] > span')).toHaveText(['1', '-1', '1', '-1', '-1']);
  await expect(page.locator('[data-graph]')).toBeVisible();
  await expect(conflict).toHaveCount(1);
  await expect(page.locator('.operation p')).toContainText(/3\D+4|4\D+3/);

  await page.reload();
  await expect(example).toHaveValue('mixed');
  await expectResult(page, 'bfs', false);
  await expect(conflict).toHaveCount(1);
});

test('DFS keeps the failed edge visible as False returns through the stack', async ({ page }) => {
  await page.goto(lesson + '?method=dfs&example=triangle#step=0');
  await page.locator('[data-run]').click();
  const scene = page.locator('.trace-scene');
  await scene.press('End');
  await expectResult(page, 'dfs', false);
  await expect(page.locator('[data-work]')).toHaveText('空');
  await expect(page.locator('[data-graph] .variable')).toHaveCount(0);
  for (const [stack, key] of [
    ['dfs(0)', 'dfs-propagate'],
    ['dfs(0) → dfs(1)', 'dfs-propagate'],
    ['dfs(0) → dfs(1) → dfs(2)', 'dfs-reject'],
  ]) {
    await scene.press('ArrowLeft');
    await expect(page.locator('[data-work]')).toHaveText(stack);
    await expect(page.locator('[data-graph] .conflict')).toHaveCount(1);
    await expect(page.locator(`[data-source-key="${key}"]`)).toHaveAttribute('aria-current', 'step');
  }
});

for (const method of ['bfs', 'dfs']) {
  test(`${method.toUpperCase()} rejects an odd cycle and accepts a square and isolated nodes`, async ({ page }) => {
    await page.goto(lesson);
    if (method === 'dfs') await page.locator('[data-method="dfs"]').click();
    await page.locator('[data-run]').click();
    const next = page.locator('[data-action="next"]');
    for (const [example, valid] of [['triangle', false], ['square', true], ['isolated', true]]) {
      await page.locator('[data-example]').selectOption(example);
      await next.press('End');
      await expectResult(page, method, valid);
      if (valid) await expect(page.locator('[data-graph] .conflict')).toHaveCount(0);
    }
  });
}
