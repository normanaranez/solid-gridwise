import { expect, test, type Page } from '@playwright/test';
import { drag, header, leafOrder, openExample } from './helpers';

// Solid-only: what React gets from the older dnd-kit and this grid rebuilds on the newer one (docs/DECISIONS.md S12).

/** Every text the grid's drag live region shows, in order. */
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

test('announces a keyboard move, and the dropped column keeps focus', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const said = await recordAnnouncements(page);
  await header(grid, 'firstName').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(1);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await said()).length).toBe(2);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(3);
  const [lifted, over, dropped] = await said();
  expect(lifted).toContain('First name');
  expect(over).toContain('Last name');
  expect(dropped).toContain('Last name');
  // dnd-kit announces the drop a moment before it reports it, and only then does the column move.
  await expect.poll(async () => (await leafOrder(grid)).slice(0, 2)).toEqual(['lastName', 'firstName']);
  await expect(header(grid, 'firstName')).toBeFocused();
});

test('Escape cancels a keyboard move and says so', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const said = await recordAnnouncements(page);
  await header(grid, 'firstName').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(1);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await said()).at(-1)).toMatch(/cancel/i);
  await expect(header(grid, 'firstName')).toBeFocused();
  expect((await leafOrder(grid)).slice(0, 2)).toEqual(['firstName', 'lastName']);
});

test('Enter on a lifted column sorts it once and drops it', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const said = await recordAnnouncements(page);
  await header(grid, 'firstName').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(1);
  await page.keyboard.press('Enter');
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'ascending');
  await expect(header(grid, 'firstName')).toHaveCSS('opacity', '1');
});

test('Enter after an arrow key drops the column without sorting it', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const said = await recordAnnouncements(page);
  await header(grid, 'firstName').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(1);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await said()).length).toBe(2);
  // The arrow key moved the grid's focused cell too, as in React.
  await expect(grid.locator('[role="gridcell"]:focus')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await leafOrder(grid)).slice(0, 2)).toEqual(['lastName', 'firstName']);
  await expect(header(grid, 'firstName')).toBeFocused();
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'none');
});

test('a mouse drag marks the drop place, shows the title, and does not sort', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const from = (await header(grid, 'firstName').boundingBox())!;
  const to = (await header(grid, 'lastName').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 10, from.y + from.height / 2, { steps: 3 });
  await page.mouse.move(to.x + to.width * 0.9, to.y + to.height / 2, { steps: 12 });
  await expect(page.locator('[data-dnd-overlay]')).toHaveText('First name');
  await expect(grid.locator('[role="columnheader"][data-col-id="firstName"]').first()).toHaveCSS('opacity', '0.5');
  await expect(header(grid, 'lastName').locator('.bg-dg-accent')).toHaveCount(1);
  await page.mouse.up();
  await expect.poll(async () => (await leafOrder(grid)).slice(0, 2)).toEqual(['lastName', 'firstName']);
  await expect(page.locator('[data-dnd-overlay]')).toHaveCount(0);
  for (const id of ['firstName', 'lastName']) await expect(header(grid, id)).toHaveAttribute('aria-sort', 'none');
});

test('dragging a resize handle never moves the column', async ({ page }) => {
  const grid = await openExample(page, '/features/resizing', 'Resizing');
  const before = await leafOrder(grid);
  await drag(page, header(grid, 'firstName').getByRole('separator'), header(grid, 'lastName'), 0.9);
  expect(await leafOrder(grid)).toEqual(before);
  await expect(page.locator('[data-dnd-overlay]')).toHaveCount(0);
});

test('a cell keeps focus when undo moves its row and its column', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const focused = () => page.evaluate(() => {
    const cell = document.activeElement?.closest('[role="gridcell"]');
    return cell ? `${cell.closest('[data-row-id]')!.getAttribute('data-row-id')} ${cell.getAttribute('data-col-id')}` : null;
  });
  await drag(page, header(grid, 'lastName'), header(grid, 'firstName'), 0.1);
  await expect.poll(async () => (await leafOrder(grid))[0]).toBe('lastName');
  await header(grid, 'lastName').click();
  await expect(header(grid, 'lastName')).toHaveAttribute('aria-sort', 'ascending');
  // A row that is on the first screen in both orders, so its element moves and isn't replaced.
  const ids = () => grid.locator('[role="row"][data-row-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-row-id')!));
  const sorted = await ids();
  await page.keyboard.press('Control+z');
  await expect(header(grid, 'lastName')).toHaveAttribute('aria-sort', 'none');
  const id = (await ids()).find((row) => sorted.includes(row));
  expect(id, 'a row on screen in both orders').toBeDefined();
  await header(grid, 'lastName').click();
  await grid.locator(`[data-row-id="${id}"] [data-col-id="firstName"]`).click();
  expect(await focused()).toBe(`${id} firstName`);
  await page.keyboard.press('Control+z');
  await expect(header(grid, 'lastName')).toHaveAttribute('aria-sort', 'none');
  expect(await focused()).toBe(`${id} firstName`);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await leafOrder(grid))[0]).toBe('firstName');
  expect(await focused()).toBe(`${id} firstName`);
});
