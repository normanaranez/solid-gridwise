import { expect, test } from '@playwright/test';

// Spike 8, docs half (DECISIONS S20): an MDX page renders a live Solid grid, highlighted code and a table.
test('an MDX page renders a Solid component', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Getting started' }).click();
  await expect(page).toHaveURL(/\/getting-started$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveId('getting-started');
  await expect(page.getByRole('grid', { name: 'People' }).getByRole('gridcell')).toHaveText([
    'Ada Lovelace', 'Engineer', 'Grace Hopper', 'Admiral', 'Alan Turing', 'Mathematician',
  ]);
  await expect(page.locator('pre.shiki span[style*="color"]').first()).toBeVisible();
  await expect(page.getByRole('table').getByRole('cell').first()).toHaveText('getRowId');
  expect(errors).toEqual([]);
});
