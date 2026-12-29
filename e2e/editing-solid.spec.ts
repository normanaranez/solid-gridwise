// No React twin: Solid moves and removes elements where the browser then fires `blur` (docs/DECISIONS.md S16).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator } from '@playwright/test';
import { openExample } from './helpers';

const PATH = '/advanced/cell-editing';
const cell = (grid: Locator, rowId: string, colId: string) =>
  grid.locator(`[data-row-id=${JSON.stringify(rowId)}] [role="gridcell"][data-col-id="${colId}"]`);

test('an editor stays open, with its text and focus, when its row moves', async ({ page }) => {
  const grid = await openExample(page, PATH, 'CellEditing');
  await grid.getByRole('columnheader', { name: 'Salary' }).click();
  await grid.getByRole('columnheader', { name: 'Salary' }).click();
  // The third row by salary goes to the top at once, and back when the server refuses it.
  const id = (await grid.locator('[data-row-id][data-index="2"]').getAttribute('data-row-id'))!;
  const row = grid.locator(`[data-row-id="${id}"]`);
  await cell(grid, id, 'salary').dblclick();
  await grid.getByRole('textbox', { name: 'Edit Salary' }).fill('999999');
  await page.keyboard.press('Enter');
  await expect(row).toHaveAttribute('data-index', '0');
  await cell(grid, id, 'firstName').dblclick();
  await grid.getByRole('textbox', { name: 'Edit First name' }).fill('Draft');
  await expect(row).toHaveAttribute('data-index', '2');
  const editor = grid.getByRole('textbox', { name: 'Edit First name' });
  await expect(editor).toBeFocused();
  await expect(editor).toHaveValue('Draft');
});

test('the slider editor follows its keys and saves', async ({ page }) => {
  const grid = await openExample(page, PATH, 'CustomEditor');
  await cell(grid, 'p1', 'rating').dblclick();
  const slider = grid.getByRole('slider', { name: 'Edit Rating' });
  await expect(slider).toBeFocused();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('0.5');
  await page.keyboard.press('Enter');
  await expect(cell(grid, 'p1', 'rating')).toContainText('0.5');
  await expect(cell(grid, 'p2', 'rating')).toBeFocused();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`editors with errors have no axe violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    const grid = await openExample(page, PATH, 'CellEditing');
    await cell(grid, 'p1', 'email').dblclick();
    await grid.getByRole('textbox', { name: 'Edit Email' }).fill('nope');
    await page.keyboard.press('Enter');
    await expect(cell(grid, 'p1', 'email')).toHaveAttribute('data-edit-error', /.*/);
    await cell(grid, 'p2', 'age').dblclick();
    await grid.getByRole('textbox', { name: 'Edit Age' }).fill('7');
    await page.keyboard.press('Enter');
    await expect(grid.getByRole('textbox', { name: 'Edit Age' })).toHaveAccessibleDescription('Age must be 18–99');
    const { violations } = await new AxeBuilder({ page }).include('[role="grid"]').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
}
