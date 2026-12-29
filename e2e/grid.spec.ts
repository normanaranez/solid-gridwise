import { expect, test } from '@playwright/test';
import { exampleSection, header, openExample } from './helpers';

test.beforeEach(async ({ page }) => {
  // Start each test with empty storage, but keep it across reloads within a test.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-started')) {
      localStorage.clear();
      sessionStorage.setItem('e2e-started', '1');
    }
  });
});

test('sorts on header click and adds a secondary sort with shift', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const lastName = header(grid, 'lastName');
  await lastName.click();
  await expect(lastName).toHaveAttribute('aria-sort', 'ascending');
  const first = await grid.locator('[role="gridcell"][data-col-id="lastName"]').first().textContent();
  expect(first).toBe('Allen');
  await lastName.click();
  await expect(lastName).toHaveAttribute('aria-sort', 'descending');
  await header(grid, 'firstName').click({ modifiers: ['Shift'] });
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'ascending');
  await expect(lastName).toHaveAttribute('aria-sort', 'descending');
});

test('sorts with Enter on a focused header', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  await header(grid, 'email').focus();
  await page.keyboard.press('Enter');
  await expect(header(grid, 'email')).toHaveAttribute('aria-sort', 'ascending');
});

test('infinite scroll loads more rows', async ({ page }) => {
  const grid = await openExample(page, '/features/infinite-scroll', 'InfiniteScroll');
  const section = exampleSection(page, 'InfiniteScroll');
  await expect(section.getByText(/100 of 100,000 rows/)).toBeVisible();
  await grid.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(section.getByText(/200 of 100,000 rows/)).toBeVisible({ timeout: 5000 });
});

test('a column outside any header group spans both header rows with its label centred', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const rows = grid.locator('[role="rowgroup"][data-dg-sticky="top"] > [role="row"]');
  const top = (await rows.nth(0).boundingBox())!;
  const bottom = (await rows.nth(1).boundingBox())!;
  const cell = (await header(grid, 'email').boundingBox())!;
  expect(cell.y).toBeCloseTo(top.y, 0);
  expect(cell.y + cell.height).toBeCloseTo(bottom.y + bottom.height, 0);
  const label = (await header(grid, 'email').getByText('Email', { exact: true }).boundingBox())!;
  expect(Math.abs(label.y + label.height / 2 - (top.y + (bottom.y + bottom.height - top.y) / 2))).toBeLessThan(2);
});
