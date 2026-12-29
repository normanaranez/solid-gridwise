import { expect, test, type Locator, type Page } from '@playwright/test';
import { drag, exampleSection, header, leafOrder, openExample } from './helpers';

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
  // The wider column pushes the last one off the screen, where it isn't drawn.
  const after = await leafOrder(grid);
  expect(after.length).toBeGreaterThan(4);
  expect(after).toEqual(before.slice(0, after.length));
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

/** The columns and groups at the top level of the sidebar's tree. */
const sidebarOrder = (section: Locator) =>
  section.locator('[data-dg-sidebar] [role="tabpanel"] ul').first().evaluate((ul) => [...ul.children].map((li) => li.getAttribute('aria-label')));

// Email is one line high; the groups Name and Work beside it are several. As in React, what counts is which centre is
// nearest to the dragged title, not what the pointer is over and not the height of the dragged group.
for (const [name, dy, expected] of [
  ['Email', 30, ['Name', 'Email', 'Work']],
  ['Email', 60, ['Name', 'Work', 'Email']],
  ['Name', 40, ['Name', 'Email', 'Work']],
  ['Name', 105, ['Email', 'Name', 'Work']],
  ['Work', -20, ['Name', 'Work', 'Email']],
] as const) {
  test(`dragging ${name} ${dy}px in the sidebar gives ${expected.join(', ')}`, async ({ page }) => {
    await openExample(page, '/features/sidebar', 'Sidebar');
    const section = exampleSection(page, 'Sidebar');
    const said = await recordAnnouncements(page);
    const grip = section.getByRole('button', { name: `Move ${name}`, exact: true });
    await grip.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const box = (await grip.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + Math.sign(dy) * 8, { steps: 2 });
    await page.mouse.move(x, y + dy, { steps: 6 });
    await page.waitForTimeout(100);
    await page.mouse.up();
    await expect.poll(async () => (await said()).at(-1)).toMatch(/dropped/i);
    await page.waitForTimeout(100);
    expect((await sidebarOrder(section)).slice(0, 3)).toEqual(expected);
  });
}

test('the sidebar moves a column with the keyboard', async ({ page }) => {
  await openExample(page, '/features/sidebar', 'Sidebar');
  const section = exampleSection(page, 'Sidebar');
  const said = await recordAnnouncements(page);
  const grip = section.getByRole('button', { name: 'Move Email', exact: true });
  await grip.focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await said()).length).toBe(1);
  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => (await said()).at(-1)).toContain('Work');
  await page.keyboard.press('Space');
  await expect.poll(async () => (await sidebarOrder(section)).slice(0, 3)).toEqual(['Name', 'Work', 'Email']);
});
