import { expect, test, type Locator, type Page } from '@playwright/test';
import { drag, exampleSection, header, leafOrder } from './helpers';

// Solid-only: what React gets from the older dnd-kit and the group panel rebuilds on the newer one (docs/DECISIONS.md S12).

/** Every text the page's drag live regions show, in order. */
async function recordAnnouncements(page: Page) {
  await page.evaluate(() => {
    const said: string[] = [];
    (window as unknown as { said: string[] }).said = said;
    for (const el of document.querySelectorAll('[id^="DndLiveRegion-"]')) {
      new MutationObserver(() => el.textContent && said.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true });
    }
  });
  return () => page.evaluate(() => (window as unknown as { said: string[] }).said);
}

async function panel(page: Page) {
  await page.goto('/advanced/row-grouping');
  const section = exampleSection(page, 'GroupPanelSizes');
  const bar = section.getByRole('region', { name: 'Group by this column' });
  await bar.scrollIntoViewIfNeeded();
  await expect(bar.locator('[data-dg-group-chip]')).toHaveCount(2);
  return { section, bar, grid: section.locator('[role="grid"], [role="treegrid"]') };
}
const order = (bar: Locator) => bar.locator('[data-dg-group-chip]').evaluateAll((els) => els.map((e) => e.getAttribute('data-dg-group-chip')));
const handle = (bar: Locator, name: string) => bar.getByRole('button', { name, exact: true });
const centre = async (el: Locator) => {
  const box = (await el.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test('a chip moved by keyboard is announced and keeps focus', async ({ page }) => {
  const { bar } = await panel(page);
  const said = await recordAnnouncements(page);
  await handle(bar, 'Country').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(1);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await said()).length).toBe(2);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await said()).length).toBe(3);
  const [lifted, moved, dropped] = await said();
  expect(lifted).toMatch(/Country/);
  expect(moved).toMatch(/Country.*1.*2/);
  expect(dropped).toMatch(/Country.*1.*2/);
  await expect.poll(() => order(bar)).toEqual(['country', 'department']);
  await expect(handle(bar, 'Country')).toBeFocused();
});

test('Escape puts a lifted chip back', async ({ page }) => {
  const { bar } = await panel(page);
  const said = await recordAnnouncements(page);
  await handle(bar, 'Country').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(1);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await said()).length).toBe(2);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await said()).at(-1)).toMatch(/cancel/i);
  await expect(handle(bar, 'Country')).toBeFocused();
  expect(await order(bar)).toEqual(['department', 'country']);
});

test('a chip outside the panel says it will be removed, and is safe again back inside', async ({ page }) => {
  const { bar } = await panel(page);
  const said = await recordAnnouncements(page);
  const preview = page.locator('[data-dg-group-chip-preview]');
  // Away from the window's edges, where a drag scrolls the page.
  await bar.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const from = await centre(handle(bar, 'Department'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y, { steps: 3 });
  await expect(preview).toHaveText('Department');
  await expect(preview).not.toHaveClass(/text-dg-danger/);
  await page.mouse.move(from.x, from.y + 120, { steps: 8 });
  await expect(preview).toHaveClass(/text-dg-danger/);
  await expect(preview.locator('svg')).toBeVisible();
  await expect(bar.locator('.ring-2')).toHaveCount(0);
  const outside = (await said()).at(-1);
  await page.mouse.move(from.x, from.y, { steps: 8 });
  await expect(preview).not.toHaveClass(/text-dg-danger/);
  await expect.poll(async () => (await said()).at(-1)).not.toBe(outside);
  await page.mouse.up();
  await expect(preview).toHaveCount(0);
  expect(await order(bar)).toEqual(['department', 'country']);
});

test('a removed chip is announced', async ({ page }) => {
  const { bar, grid } = await panel(page);
  const said = await recordAnnouncements(page);
  await drag(page, handle(bar, 'Department'), grid.locator('[role="row"]').nth(4), 0.5);
  await expect.poll(() => order(bar)).toEqual(['country']);
  expect((await said()).at(-1)).toBe('Removed row group Department.');
});

test('the panel lights up under a dragged header, and the header lands between the chips', async ({ page }) => {
  const { bar, grid } = await panel(page);
  const from = await centre(header(grid, 'title'));
  const chip = (await bar.locator('[data-dg-group-chip="country"]').boundingBox())!;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y, { steps: 3 });
  await expect(bar).not.toHaveClass(/bg-dg-range/);
  // The dragged title hangs from the pointer's place on the header; aim its middle just before the second chip.
  const title = page.locator('[data-dnd-overlay] > div', { hasText: 'Title' });
  const grip = await centre(title);
  await page.mouse.move(chip.x + (from.x + 10 - grip.x), chip.y + chip.height / 2 + (from.y - grip.y), { steps: 12 });
  await expect(bar).toHaveClass(/bg-dg-range/);
  await page.mouse.up();
  await expect.poll(() => order(bar)).toEqual(['department', 'title', 'country']);
});

test('by keyboard a header moves among the columns only, never onto the panel', async ({ page }) => {
  const { bar, grid } = await panel(page);
  const said = await recordAnnouncements(page);
  const before = await leafOrder(grid);
  await header(grid, 'firstName').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(1);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(200);
  await expect(bar).not.toHaveClass(/bg-dg-range/);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).at(-1)).toBe('Dropped column First name at First name.');
  expect(await said()).toHaveLength(2);
  await expect(header(grid, 'firstName')).toHaveCSS('opacity', '1');
  expect(await order(bar)).toEqual(['department', 'country']);
  expect(await leafOrder(grid)).toEqual(before);
});

test('in the sidebar, the button that moved a group keeps focus', async ({ page }) => {
  const { section, bar, grid } = await panel(page);
  await drag(page, header(grid, 'title'), bar, 0.6);
  await expect.poll(() => order(bar)).toEqual(['department', 'country', 'title']);
  await section.getByRole('tab', { name: 'Columns' }).click();
  const group = (name: string) => section.getByRole('region', { name: 'Row groups' }).getByRole('listitem').filter({ hasText: name });
  // Moving the elements takes focus from the button, which stays enabled in the middle. The grid gives it back (S16).
  const down = group('Department').getByRole('button', { name: 'Move group down' });
  await down.press('Enter');
  await expect.poll(() => order(bar)).toEqual(['country', 'department', 'title']);
  await expect(down).toBeFocused();
  const up = group('Title').getByRole('button', { name: 'Move group up' });
  await up.press('Enter');
  await expect.poll(() => order(bar)).toEqual(['country', 'title', 'department']);
  await expect(up).toBeFocused();
});
