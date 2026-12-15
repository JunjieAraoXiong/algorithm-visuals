const {test, expect} = require('@playwright/test');
const groups = require('../src/bytebytego.json');
const lessons = groups.flatMap(group => group.items);
const index = '/bytebytego/';
const link = (page, slug) => page.locator(`#q-${slug} a`);

test('the library links the complete reading order and separates supplementary chapters', async ({page}) => {
  await page.goto('/');
  await page.getByRole('link', {name:'ByteByteGo 101'}).click();
  await expect(page).toHaveURL(/\/bytebytego\/$/);
  const sections = page.locator('#reading-list section');
  const order = await sections.evaluateAll(nodes => nodes.map(section =>
    [...section.querySelectorAll('a')].map(row => row.dataset.slug)));
  expect(order.map(section => section.length)).toEqual([6,5,6,3,3,8,6,4,3,3,12,3,10,5,9,3,4,3,5]);
  expect(order[0]).toEqual(['valid-palindrome', 'pair-sum-sorted', 'shift-zeros-to-the-end',
    'container-with-most-water', '3sum', 'next-lexicographical-sequence']);
  expect(order[5]).toEqual(['find-the-insertion-index','first-and-last-occurrences-of-a-number',
    'cutting-wood','matrix-search','find-the-target-in-a-rotated-sorted-array','local-maxima-in-array',
    'weighted-random-selection','find-the-median-from-two-sorted-arrays']);
  expect(order[12]).toEqual(['number-of-islands','clone-graph','matrix-infection','prerequisites',
    'shortest-path','shortest-transformation-sequence','merging-communities','bipartite-graph-validation',
    'longest-increasing-path','connect-the-dots']);
  expect(new Set(order.flat()).size).toBe(101);
  await expect(page.locator('h2 small')).toHaveCount(4);
  await expect(page.locator('p.recap:visible')).toHaveCount(0);
  await page.getByRole('button', {name:'速读模式'}).click();
  await expect(page.locator('p.recap:visible')).toHaveText(lessons.map(item=>item.recap));
  await page.getByRole('button', {name:'只看题目'}).click();
  await expect(page.locator('p.recap:visible')).toHaveCount(0);
});

test('clicking recap text, stepping and changing questions preserve separate list positions', async ({page}) => {
  await page.goto('/blind-75/?view=read');
  await page.locator('[data-blind-id="125"]').click();
  await expect(page.locator('.blind-nav [rel=next]')).toHaveAttribute('href', /3sum/);
  await page.locator('.blind-nav [data-list]').click();
  await page.locator('[data-other="bytebytego"]').click();
  await expect(page).toHaveURL(/bytebytego\/\?view=read$/);
  await link(page,'valid-palindrome').locator('.recap').click();
  const nav = page.locator('.blind-nav');
  await expect(nav.locator('[rel=prev]')).toHaveCount(0);
  await expect(nav.locator('.blind-source')).toHaveAttribute('href',
    'https://bytebytego.com/exercises/coding-patterns/two-pointers/is-palindrome-valid');
  await nav.locator('[rel=next]').click();
  await expect(page).toHaveURL(/pair-sum-sorted\/\?list=bytebytego&view=read/);
  await page.locator('[data-action=next]').click();
  await expect(page).toHaveURL(/pair-sum-sorted\/.*#step=1/);
  await nav.locator('[data-list]').click();
  await expect(page).toHaveURL(/bytebytego\/\?view=read#q-pair-sum-sorted/);
  await expect(page.locator('[data-resume]')).toHaveAttribute('href', /pair-sum-sorted/);
  await expect(page.locator('[data-completed]')).toHaveText('已完成 0 / 101');
  await page.locator('[data-other="blind75"]').click();
  await expect(page.locator('[data-resume]')).toHaveAttribute('href', /valid-palindrome/);
});

test('stars work independently and previous and next follow the reviewed subset', async ({page}) => {
  await page.goto(index);
  for (const slug of ['pair-sum-sorted', 'set-matrix-zeroes']) {
    await page.locator('#q-' + slug + ' button').click();
    await expect(page).toHaveURL(/bytebytego\/$/);
  }
  await page.locator('[data-review-only]').click();
  await page.locator('[data-quick]').click();
  await expect(page.locator('.blind-row:visible')).toHaveCount(2);
  await page.locator('[data-resume]').click();
  await page.locator('.blind-nav [rel=next]').click();
  await expect(page).toHaveURL(/set-matrix-zeroes\/\?list=bytebytego/);
  await page.locator('.blind-nav [data-finish]').click();
  await expect(page.locator('.recap:visible')).toHaveCount(2);
  await expect(page.locator('[data-completed]')).toHaveText('已完成 0 / 101');
  await page.locator('[data-other="blind75"]').click();
  await page.locator('[data-review-only]').click();
  await expect(page.locator('.blind-row:visible')).toHaveCount(1);
  await page.locator('.blind-row:visible button').click();
  await page.getByRole('button', {name:'清除筛选'}).click();
  await expect(page.locator('.blind-row:visible')).toHaveCount(75);
});

test('embed chapter links, search by alias and navigation stay in context', async ({page}) => {
  await page.setViewportSize({width:760,height:700});
  await page.goto(index);
  for (const chapter of [11,13,19,6]) {
    const item = page.locator(`aside [href="#topic-${chapter}"]`);
    await item.click();
    await expect(item).toHaveAttribute('aria-current', 'location');
    await expect(page.locator(`#topic-${chapter} h2`)).toBeInViewport();
  }
  await page.getByRole('searchbox').fill('two sum');
  await expect(page.locator('.blind-row:visible .blind-name')).toContainText('Pair Sum - Unsorted');
  await page.getByRole('button', {name:'速读模式'}).click();
  await link(page,'two-sum').press('Enter');
  await page.locator('.blind-nav [data-list]').click();
  await expect(page.getByRole('searchbox')).toHaveValue('two sum');
  await expect(page.locator('.recap:visible')).toHaveCount(1);
  await page.getByRole('searchbox').fill('101');
  await page.locator('.blind-row:visible a').click();
  await expect(page.locator('.blind-current')).toHaveText('Triangle Numbers');
});

test('switching reversal methods keeps one exercise and returns to the nearest remaining star', async ({page}) => {
  await page.goto(index+'?view=read');
  for (const slug of ['pair-sum-sorted', 'reverse-linked-list', 'candies']) {
    await page.locator('#q-' + slug + ' button').click();
  }
  await page.locator('[data-review-only]').click();
  await link(page, 'reverse-linked-list').click();
  await page.getByRole('link', {name:/递归 Recursive/}).click();
  await expect(page.locator('.blind-nav [rel=next]')).toHaveAttribute('href', /candies/);
  await expect(page.locator('[data-progress=review]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-progress=review]').click();
  await page.locator('.blind-nav [data-list]').click();
  await expect(page).toHaveURL(/bytebytego\/\?view=read&review=1#q-candies$/);
  await expect(page.locator('.recap:visible')).toHaveCount(2);
});
