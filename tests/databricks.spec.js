const {test, expect} = require('@playwright/test');
const lessons = require('../src/databricks.json').flatMap(group => group.items);

test('Databricks follows the study order, including the shared TimeMap lesson', async ({page}) => {
  await page.goto('/');
  await page.getByRole('link', {name: 'Databricks 27', exact: true}).click();
  const entries = page.locator('[data-blind-id]');
  expect(await entries.evaluateAll(links => links.map(link => link.dataset.slug))).toEqual([
    'lazy-array', 'modified-tic-tac-toe', 'hit-counter', 'mock-hashmap', 'rle-iterator',
    'snapshot-interface', 'customer-revenue-management-api', 'encoder', 'optimal-commute-path',
    'maximum-sum', 'cidr', 'path-between-nodes', 'permutation-query', 'interval-range',
    'string-interval-deletion', 'dependencies', 'file-directory', 'group-connection',
    'falling-block', 'server-failover', 'top-k-values-per-key', 'minimum-knight-moves',
    'largest-square-and-rectangle', 'max-area-of-island', 'time-based-key-value-store',
    'ip-range-to-cidr', 'llvm-integer-division'
  ]);
  await page.getByRole('button', {name: '速读模式'}).click();
  await expect(page.locator('.recap:visible')).toHaveText(lessons.map(lesson => lesson.recap));
  await entries.nth(24).locator('.recap').click();
  await expect(page.locator('.blind-nav .reading-position')).toHaveText('25 / 27');
  await page.locator('.blind-nav [rel=next]').click();
  await page.locator('.blind-nav [rel=next]').click();
  await expect(page.locator('[data-code-panel] h2')).toHaveText('完整 LLVM IR 代码');
  await page.locator('[data-finish]').click();
  await expect(page).toHaveURL(/databricks\/\?view=read#q-llvm-integer-division$/);
  await expect(page.locator('[data-resume]')).toContainText('27');
  await page.locator('[data-other="bytebytego"]').click();
  await expect(page.locator('[data-quick]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-other="databricks"]').click();
  await expect(page.locator('[data-resume]')).toContainText('27');
});

test('a topic search keeps the two matching lessons and independent step controls', async ({page}) => {
  await page.setViewportSize({width: 760, height: 700});
  await page.goto('/databricks/?view=read');
  await page.getByRole('searchbox').fill('滑动窗口');
  await expect(page.locator('.blind-row:visible')).toHaveCount(3);
  await page.locator('#q-hit-counter [data-star]').click();
  await page.locator('#q-mock-hashmap [data-star]').click();
  await page.locator('[data-review-only]').click();
  await expect(page.locator('.blind-row:visible')).toHaveCount(2);
  await page.locator('[data-resume]').click();
  await page.locator('[data-action=next]').click();
  await expect(page).toHaveURL(/hit-counter\/.*#step=1$/);
  await page.locator('.blind-nav [rel=next]').click();
  await expect(page.locator('.reading-position')).toHaveText('筛选 2 / 2');
  await expect(page.locator('h1')).toContainText('MockHashMap');
  await page.locator('[data-finish]').click();
  await expect(page.getByRole('searchbox')).toHaveValue('滑动窗口');
  await expect(page.locator('.blind-row:visible')).toHaveCount(2);
});

test('every coding question opens with an example, an interactive trace and complete code', async ({page}) => {
  for (const [index, lesson] of lessons.entries()) {
    await page.goto('/' + lesson.slug + '/?list=databricks');
    await expect(page.locator('.blind-source')).toHaveAttribute('href', lesson.source);
    await expect(page.locator('.problem').first()).toBeVisible();
    const example = page.locator('.example-io samp');
    await expect(example).toHaveText([/\S/, /\S/]);
    await expect(page.locator('[data-animation-panel] svg[role="img"]').first()).toBeVisible();
    const progress = page.getByRole('slider', {name: '演示进度'});
    await expect(progress).toHaveValue('0');
    const focus = Number(await page.locator('body').getAttribute('data-focus-step'));
    await page.getByRole('button', {name: /关键一步/}).click();
    await expect(progress).toHaveValue(String(focus - 1));
    await expect(page.locator('.db-step-heading strong')).toHaveText(/\S/);
    await page.getByRole('button', {name: /返回原步/}).click();
    await expect(progress).toHaveValue('0');
    await expect(page.locator('[data-code-panel] h2')).toHaveText(/完整 (Python|LLVM IR) 代码/);
    await expect(page.locator('[data-code-scroll] [aria-current=step]').first()).toBeVisible();
    const next = page.locator('.blind-nav [rel=next]');
    if (lessons[index+1]) await expect(next).toHaveAttribute('href', '../' + lessons[index+1].slug + '/?list=databricks');
    else await expect(next).toHaveCount(0);
  }
});

test('playback, key decision and manual seeking share the same trace', async ({page}) => {
  await page.clock.install();
  await page.goto('/lazy-array/?list=databricks#step=2');
  const progress = page.getByRole('slider', {name: '演示进度'});
  await page.getByRole('button', {name: /关键一步/}).click();
  await expect(page).toHaveURL(/#step=11$/);
  await expect(page.locator('.db-scene title')).toHaveText('复用父级缓存');
  await expect(page.locator('.code-line[aria-current=step]')).toContainText('node.cache');
  await page.getByRole('button', {name: /返回原步/}).click();
  await expect(progress).toHaveValue('2');
  await progress.press('End');
  await expect(progress).toHaveValue('13');
  await page.getByRole('button', {name: '自动播放'}).click();
  await expect(progress).toHaveValue('0');
  await page.clock.fastForward(3500);
  await expect(progress).toHaveValue('1');
  await progress.press('ArrowRight');
  await expect(page.getByRole('button', {name: '自动播放'})).toBeVisible();
  await page.clock.fastForward(3500);
  await expect(progress).toHaveValue('2');
  await page.getByRole('button', {name: '回到第一步'}).click();
  await expect(progress).toHaveValue('0');
});

test('TimeMap switches the example, answer and key decision together', async ({page}) => {
  await page.goto('/time-based-key-value-store/?list=databricks');
  const progress = page.getByRole('slider', {name: '演示进度'});
  for (const [id, key, focus, result] of [['book2', 'love', '6', '""、high、high、low、low'],
    ['multi', 'temp', '12', 'mild、hot、""、""']]) {
    await page.locator('[data-case]').selectOption(id);
    await expect(page.locator('[data-example-in]')).toContainText(key);
    await expect(page.locator('[data-example-out]')).toHaveText(result);
    await expect(progress).toHaveValue('0');
    await page.getByRole('button', {name: /关键一步/}).click();
    await expect(progress).toHaveValue(focus);
  }
});
