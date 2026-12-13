const { expect, test } = require('@playwright/test');

const mark = (page, key) => page.locator(`[data-visual-element="${key}"]`);
const next = page => page.locator('[data-action="next"]').click();

test.use({ reducedMotion: 'reduce' });

test('the deque stops claiming a maximum until its expired front leaves', async ({ page }) => {
  await page.goto('/maximums-of-sliding-window/#step=52');
  const front = mark(page, 'dq-front-m');
  const results = page.locator('[data-m-res]');
  await expect(front).toContainText('过期');
  await expect(results).toHaveText('[4, 4, 4]');
  await next(page);
  await expect(front).toContainText('最大值 2');
  await expect(results).toHaveText('[4, 4, 4]');
  await next(page);
  await expect(results).toHaveText('[4, 4, 4, 2]');
});

test('locals survive a loop check until reassigned, including on rewind', async ({ page }) => {
  await page.goto('/add-two-numbers/#step=8');
  const fields = page.locator('[data-value="digit1"], [data-value="digit2"], [data-value="total"]');
  await expect(fields).toHaveText(['2', '5', '7']);
  await next(page);
  await expect(fields).toHaveText(['4', '6', '7']);
  await next(page);
  await expect(fields).toHaveText(['4', '6', '10']);
  await page.keyboard.press('ArrowLeft');
  await expect(fields).toHaveText(['4', '6', '7']);
});

test('the suffix includes every descending or equal pair and stops at the pivot', async ({ page }) => {
  await page.goto('/next-lexicographical-sequence/#step=8');
  await expect(page.locator('[data-suffix-value]')).toHaveText('"edda"');
  await expect(page.locator('[data-comparison]')).toHaveText('c < e');
  await expect(page.locator('[data-animation-panel]')).toContainText('longest non-increasing suffix');
});

test('both substring methods report duplicates only inside the displayed window', async ({ page }) => {
  await page.goto('/longest-unique-substring/#step=0');
  for (const mode of ['basic', 'optimized']) {
    await page.locator(`[data-mode="${mode}"]`).click();
    const states = await page.evaluate(() => {
      const states = [];
      const advance = document.querySelector('[data-action="next"]');
      const length = document.querySelector('[data-step-select]').options.length;
      for (let i = 0; i < length; i++) {
        const windowText = document.querySelector('[data-window-text]').textContent;
        const value = windowText.match(/"([^"]*)"/)?.[1] || '';
        const duplicate = document.querySelector('[data-status]').textContent.includes('duplicate');
        states.push({ value, duplicate });
        if (advance.disabled) break;
        advance.click();
      }
      return states;
    });
    expect(states).toContainEqual({ value: 'cb', duplicate: false });
    expect(states.some(state => state.duplicate)).toBe(true);
    for (const { value, duplicate } of states) {
      expect(duplicate, `${mode} window "${value}"`).toBe(new Set(value).size < value.length);
    }
  }
});

test('the digit helper fits the embed and follows the same Python as the full trace', async ({ page }) => {
  await page.setViewportSize({ width: 760, height: 700 });
  await page.goto('/happy-number/');
  const demo = page.locator('.digit-demo');
  const helper = await demo.locator('.code-line').allTextContents();
  const full = await page.locator('[data-code-panel] .code-line').allTextContents();
  expect(helper[0]).toMatch(/^def get_next_num\(/);
  expect(full.join('\n')).toContain(helper.join('\n'));
  await expect(demo.locator('.digit-chip')).toHaveText(['1', '2', '3']);
  for (const selector of ['.digit-workbench', '.mini-source']) {
    const overflow = await demo.locator(selector).evaluate(el => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
  await demo.locator('[data-digit-next]').click();
  await expect(demo.locator('[aria-current="step"]')).toHaveText('while x > 0:');
});

async function expectSeparated(first, second) {
  await expect(first).toBeVisible();
  await expect(second).toBeVisible();
  const [a, b] = await Promise.all([first.boundingBox(), second.boundingBox()]);
  const gapX = Math.max(a.x - b.x - b.width, b.x - a.x - a.width);
  const gapY = Math.max(a.y - b.y - b.height, b.y - a.y - a.height);
  expect(Math.max(gapX, gapY), `${first} overlaps ${second}`).toBeGreaterThanOrEqual(0);
}

for (const [width, height] of [[760, 700], [900, 700], [1280, 900]]) {
  test(`adjacent marks and both search lanes remain readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/first-and-last-occurrences-of-a-number/#step=16');
    const stage = page.locator('[data-stage]');
    await expect(stage.locator('[data-lane="ub"] .cell').first()).toBeVisible();
    await expect.poll(() => stage.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);

    await page.goto('/matrix-search/#step=20');
    await expect(page.locator('[data-m-val]')).toHaveText('matrix[2][1] = 21');
    const targets = await page.locator('.chip-ref').evaluateAll(paths => paths.map(path => {
      const { x, y } = path.getPointAtLength(path.getTotalLength());
      return [Math.round(x), Math.round(y)];
    }));
    expect(targets).toHaveLength(3);
    expect(targets.every(([x, y]) => x === targets[0][0] && y === targets[0][1])).toBe(true);

    await page.goto('/sort-a-k-sorted-array/#step=21');
    await expectSeparated(mark(page, 'ins-chip-text'), mark(page, 'heap-op'));
    await expectSeparated(mark(page, 'nums-val-5'), mark(page, 'heap-tok-text-10'));

    await page.goto('/binary-tree-symmetry/#step=22');
    await expectSeparated(mark(page, 'nv-n0'), mark(page, 'pair-badge'));

    await page.goto('/design-consistent-hashing/?membership=add&key=k6&vnodes=3#step=12');
    const serverB = page.locator('[data-token="B1"] .server-token');
    await expect(serverB).toHaveClass(/selected-token/);
    await expectSeparated(serverB, page.locator('[data-token="D1"] .server-token'));
  });
}
