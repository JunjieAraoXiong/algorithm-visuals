const { expect, test } = require('@playwright/test');

test('study navigation saves a separate private note and resumes the last topic', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: '学习总览', exact: true }).click();
  await expect(page.getByRole('heading', { name: '学习总览' })).toBeVisible();
  await expect(page.locator('.prep-priority li')).toHaveCount(3);
  await page.getByRole('link', { name: '专题学习', exact: true }).click();
  await expect(page.locator('.prep-topic-index a')).toHaveCount(8);
  await page.getByRole('link', { name: 'Object-Oriented Design 面向对象设计' }).click();
  await expect(page.locator('.prep-concepts dt')).toHaveCount(6);
  await expect(page.getByRole('heading', { name: '手推一例' })).toBeVisible();

  const note = page.getByRole('textbox', { name: '我的笔记' });
  await note.fill('解释两个分支的状态归属。');
  await expect(page.getByRole('status')).toHaveText('已保存至此浏览器。');
  await page.reload();
  await expect(note).toHaveValue('解释两个分支的状态归属。');
  await page.getByRole('link', { name: '全部专题' }).click();
  await page.getByRole('link', { name: 'Heaps 堆', exact: true }).click();
  await expect(note).toHaveValue('');
  await page.getByRole('link', { name: '学习总览', exact: true }).click();
  await expect(page.getByRole('link', { name: '继续读专题' })).toHaveAttribute('href', '../study/heap/');
  await page.getByRole('link', { name: 'SF to HQ 通勤网格' }).click();
  await expect(page.locator('#question-sf-to-hq')).toHaveAttribute('open', '');
  await expect(page.locator('#question-sf-to-hq .prep-question-content > ol > li')).toHaveCount(3);
  await page.getByRole('link', { name: '学习总览', exact: true }).click();
  await expect(page.getByRole('link', { name: '继续练题' })).toHaveAttribute('href', '../question-bank/#question-sf-to-hq');
});

test('bank filters, progress, and existing visual checkmarks survive reload', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('algorithm-visuals:progress')) {
      localStorage.setItem('algorithm-visuals:progress', JSON.stringify({
        version: 1,
        done: { 'kth-largest-element-in-an-array': '2026-01-01', 'reverse-linked-list': '2026-01-02' },
        review: {}
      }));
    }
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('link', { name: '面试题库', exact: true }).click();
  const search = page.getByRole('searchbox', { name: '搜索题库' });
  await search.fill('lazy array');
  await expect(page.getByRole('status')).toHaveText('显示 1 / 17 题');
  await page.reload();
  await expect(search).toHaveValue('lazy array');

  const lazy = page.locator('#question-lazy-array');
  await lazy.locator('summary').first().click();
  await lazy.getByRole('button', { name: '已练习' }).click();
  await lazy.getByRole('button', { name: '待复习' }).click();
  await lazy.getByText('来源与图解').click();
  await expect(lazy.getByRole('link', { name: /2026 Summer 实习/ })).toBeVisible();

  await page.getByRole('link', { name: '学习总览', exact: true }).click();
  await expect(page.getByRole('link', { name: /1 已练习/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /1 待复习/ })).toBeVisible();
  await page.getByRole('link', { name: /1 已完成/ }).click();
  const kth = page.locator('#question-kth-largest-element-in-an-array');
  await expect(kth).toBeVisible();
  await expect(lazy).toBeHidden();

  await page.getByRole('link', { name: '图解库', exact: true }).click();
  await expect(page.locator('.card[href="./reverse-linked-list/"] .card-badge-done')).toBeVisible();
});
