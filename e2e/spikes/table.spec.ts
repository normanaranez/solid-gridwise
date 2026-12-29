import { expect, test } from '@playwright/test';
import { openSpike } from './spikes';

// Spikes 1 and 2 in a real browser: 10,000 rows, real measuring and scrolling.
test('renders a window, and scrolling to the end shows the last row', async ({ page }) => {
  const problems = await openSpike(page, 'table');
  await expect(page.getByText('Row 0', { exact: true })).toBeVisible();
  const rows = page.locator('[data-row-id]');
  expect(await rows.count()).toBeGreaterThan(14);
  expect(await rows.count()).toBeLessThan(40);
  await page.getByRole('grid').evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(page.getByText('Row 9999', { exact: true })).toBeVisible();
  await expect(page.getByText('Row 0', { exact: true })).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('an app can scroll from its own onMount, before the grid has mounted', async ({ page }) => {
  await page.goto('http://localhost:5198/table.html?row=5000');
  await expect(page.getByText('Row 5000', { exact: true })).toBeInViewport();
  await expect(page.getByText('Row 0', { exact: true })).toHaveCount(0);
});

test('new row objects keep the focused, half-typed input', async ({ page }) => {
  await openSpike(page, 'table');
  const note = page.getByLabel('Note 3', { exact: true });
  await note.pressSequentially('half');
  // By script, so the click doesn't move the focus itself.
  await page.getByRole('button', { name: 'Replace data' }).evaluate((el: HTMLElement) => el.click());
  await expect(page.getByText('New 3', { exact: true })).toBeVisible();
  await expect(note).toBeFocused();
  await note.pressSequentially(' done');
  await expect(note).toHaveValue('half done');
});

test('a shorter list after scrolling to the end shows its own rows', async ({ page }) => {
  await openSpike(page, 'table');
  await page.getByRole('grid').evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(page.getByText('Row 9999', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Shorten' }).click();
  await expect(page.getByText('New 49', { exact: true })).toBeVisible();
});

for (const [id, title] of [
  ['name', 'Name'],
  ['note', 'Note'],
] as const) {
  test(`the rename box of ${title} stays open, with its text and focus, when the columns move`, async ({ page }) => {
    await openSpike(page, 'table');
    const head = page.locator(`[role="columnheader"][data-col-id="${id}"]`);
    await head.focus();
    await page.keyboard.press('F2');
    const box = page.getByRole('textbox', { name: `New name for ${title}` });
    await box.fill('Half a na');
    // By script, so the click doesn't move the focus itself.
    await page.getByRole('button', { name: 'Swap columns' }).evaluate((el: HTMLElement) => el.click());
    await expect(page.getByRole('columnheader').first()).toHaveAttribute('data-col-id', 'note');
    await expect(box).toBeFocused();
    await expect(box).toHaveValue('Half a na');
    await box.press('Escape');
    await expect(head).toContainText(title);
  });
}
