import { expect, test } from '@playwright/test';

// Spike 8, docs half (DECISIONS S20): an MDX page renders a live Solid grid, highlighted code and a table.
test('an MDX page renders a Solid component', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/headless');
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Getting Started' }).click();
  await expect(page).toHaveURL(/\/getting-started$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveId('getting-started');
  const example = page.locator('section', { has: page.getByRole('heading', { name: 'BasicGrid', exact: true }) });
  await expect(example.getByRole('grid').getByRole('gridcell').first()).toBeVisible();
  // The Code tab shows the example's own source, highlighted.
  await example.getByRole('tab', { name: 'code' }).click();
  await expect(example.locator('pre.shiki span[style*="color"]').first()).toBeVisible();
  await expect(example.locator('pre')).toContainText("from '@gridwise/solid'");
  await expect(page.locator('article > pre.shiki span[style*="color"]').first()).toBeVisible();
  await expect(page.getByRole('table').getByRole('cell').first()).toHaveText('@gridwise/solid');
  expect(errors).toEqual([]);
});
