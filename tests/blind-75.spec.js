const { test, expect } = require('@playwright/test');
const lessons = require('../src/blind-75.json').flatMap(section => section.items);

// Keep the NeetCode sequence independent of the site's chapter order and aliases.
const groups = [
  [217, 242, 1, 49, 347, 271, 238, 128], [125, 15, 11], [121, 3, 424, 76], [153, 33],
  [206, 21, 141, 143, 19, 23], [20], [226, 104, 100, 572, 235, 102, 98, 230, 105, 124, 297],
  [208, 211, 212], [39, 79], [295], [200, 133, 417, 207, 261, 323], [269],
  [70, 198, 213, 5, 647, 91, 322, 152, 139, 300], [62, 1143], [53, 55],
  [57, 56, 435, 252, 253], [191, 338, 190, 268, 371], [48, 54, 73]
];

test.describe('static Blind 75 reading list', () => {
  test.use({ javaScriptEnabled: false });

  test('the catalog opens all 75 local lessons in order without JavaScript', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href="./blind-75/"]').click();
    await expect(page).toHaveURL(/\/blind-75\/$/);
    const links = page.locator('a[data-blind-id]');
    await expect(links).toHaveCount(75);
    const sections = page.locator('section').filter({ has: links });
    expect(await sections.evaluateAll(nodes => nodes.map(node =>
      Array.from(node.querySelectorAll('a[data-blind-id]'), a => Number(a.dataset.blindId))
    ))).toEqual(groups);
    expect(await links.evaluateAll(nodes => nodes.map(a => a.getAttribute('href'))))
      .toEqual(lessons.map(({ slug }) => `../${slug}/?list=blind75`));
  });
});

test('quick reading toggles every recap without marking lessons complete', async ({ page }) => {
  await page.goto('/blind-75/');
  const recaps = page.locator('p.recap:visible');
  await expect(recaps).toHaveCount(0);
  await page.locator('[data-quick]').click();
  await expect(recaps).toHaveText(lessons.map(lesson => lesson.recap));
  await page.getByRole('button', { name: '只看题目' }).click();
  await expect(recaps).toHaveCount(0);
  await expect(page.locator('[data-completed]')).toContainText(/\b0\s*\/\s*75/);
});

test('reading across topics saves a place independently from marking a lesson done', async ({ page }) => {
  await page.goto('/blind-75/');
  await page.locator('a[data-blind-id="128"]').click();
  const nav = page.locator('.blind-nav');
  await nav.locator('a[rel="next"]').click();
  await expect(page).toHaveURL(/\/valid-palindrome\/\?list=blind75/);
  await expect(nav.locator('a[rel="prev"]')).toHaveAttribute('href', '../longest-chain-of-consecutive-numbers/?list=blind75');
  await nav.locator('a[data-list]').click();
  await expect(page).toHaveURL(/\/blind-75\/#q-125$/);
  const completed = page.locator('[data-completed]');
  await expect(completed).toContainText(/\b0\s*\/\s*75/);
  await page.reload();
  await page.locator('[data-resume]').click();
  await expect(page).toHaveURL(/\/valid-palindrome\/\?list=blind75/);
  await page.locator('[data-progress="done"]').click();
  await nav.locator('a[data-list]').click();
  await expect(completed).toContainText(/\b1\s*\/\s*75/);
});

test('the first and last lessons stop at the list boundaries', async ({ page }) => {
  for (const [slug, absent, present] of [
    ['contains-duplicate', 'prev', 'next'], ['set-matrix-zeroes', 'next', 'prev']
  ]) {
    await page.goto(`/${slug}/?list=blind75`);
    await expect(page.locator(`.blind-nav a[rel="${present}"]`)).toBeVisible();
    await expect(page.locator(`.blind-nav a[rel="${absent}"]`)).toHaveCount(0);
  }
});

test('the last chapter and the final return link retain the reading context', async ({ page }) => {
  await page.goto('/blind-75/?view=read');
  const lastTopic = page.locator('aside a[href="#topic-18"]');
  await lastTopic.click();
  await expect(lastTopic).toHaveAttribute('aria-current', 'location');
  await page.locator('[data-blind-id="73"]').click();
  await page.locator('.blind-nav [data-finish]').click();
  await expect(page).toHaveURL(/blind-75\/\?view=read#q-73$/);
  await expect(page.locator('#q-73 .recap')).toBeVisible();
});
