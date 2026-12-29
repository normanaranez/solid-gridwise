import { expect, test } from '@playwright/test';
import { nav } from '../apps/docs/src/nav';
import { exampleSection, header, openExample } from './helpers';

// Solid-only: React has no test of its own for these examples.
for (const section of nav) {
  test(`every page of “${section.title}” loads without an error`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`${page.url()}: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(`${page.url()}: ${m.text()}`));
    await page.route(/api\.(npmjs\.org|github\.com)/, (r) => r.fulfill({ json: {} }));
    for (const { slug } of section.pages) {
      await page.goto(`/${slug}`);
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('main').getByLabel('Loading example')).toHaveCount(0);
      await expect(page.getByRole('main').getByText(/^Unknown (example|type)/)).toHaveCount(0);
    }
    // The error handling page breaks some cells on purpose; the grid contains those.
    expect(errors).toEqual([]);
  });
}

test('the headless example searches and sorts its own table', async ({ page }) => {
  await page.goto('/headless');
  const example = exampleSection(page, 'Headless');
  const rows = example.locator('tbody tr');
  await expect(rows).toHaveCount(20);
  await example.getByRole('button', { name: /First name/ }).click();
  await expect(example.getByRole('columnheader', { name: /First name/ })).toHaveAttribute('aria-sort', 'ascending');
  const names = await rows.locator('td:first-child').allTextContents();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  await example.getByRole('searchbox').fill(names[0]!);
  await expect.poll(() => rows.count()).toBeLessThan(20);
});

test('the controlled config example shows each change', async ({ page }) => {
  const grid = await openExample(page, '/api/config', 'A controlled config');
  await header(grid, 'firstName').click();
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'ascending');
  const example = exampleSection(page, 'A controlled config');
  await expect(example.getByText('Last change: sort')).toBeVisible();
  await expect(example.locator('pre')).toContainText('"firstName"');
});

test('the URL example keeps the sort in the address', async ({ page }) => {
  const grid = await openExample(page, '/recipes', 'UrlState');
  await header(grid, 'firstName').click();
  await expect(page).toHaveURL(/sort=.*firstName/);
  await page.reload();
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'ascending');
});

test('the playground changes the grid and its code', async ({ page }) => {
  await openExample(page, '/playground', 'Playground');
  const example = exampleSection(page, 'Playground');
  await example.getByLabel('Grouped columns').uncheck();
  await expect(example.locator('[data-header-group]')).toHaveCount(0);
  await expect(example.locator('pre')).toContainText('columns={columns}');
  await example.getByLabel('Theme').selectOption('material');
  await expect(example.locator('.dg-root')).toHaveAttribute('data-dg-theme', 'material');
  await example.getByLabel('Infinite (server)').check();
  await expect(example.locator('pre')).toContainText('fetchPage={fetchPeople}');
  await expect(example.getByRole('gridcell').first()).toBeVisible();
});

test('the Solid Query example keeps its rows in the cache', async ({ page }) => {
  await openExample(page, '/features/infinite-scroll', 'InfiniteSolidQuery');
  const sideNav = page.getByRole('navigation', { name: 'Documentation' });
  await sideNav.getByRole('link', { name: 'Pagination' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Pagination' })).toBeVisible();
  await sideNav.getByRole('link', { name: 'Infinite Scroll' }).click();
  // Straight from the cache: no placeholders first.
  const example = exampleSection(page, 'InfiniteSolidQuery');
  await expect(example.locator('[data-row-id]').first()).toBeVisible();
  await expect(example.locator('.dg-skeleton')).toHaveCount(0);
});
