import { expect, test } from '@playwright/test';
import { header, openExample } from './helpers';

test('selecting text in the box with the mouse neither drags nor sorts the column', async ({ page }) => {
  const grid = await openExample(page, '/features/column-renaming', 'ColumnRenaming');
  const order = () => grid.locator('[role="columnheader"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-col-id')));
  const before = await order();
  await header(grid, 'firstName').focus();
  await page.keyboard.press('F2');
  const box = page.getByRole('textbox', { name: 'New name for First name' });
  const r = (await box.boundingBox())!;
  await page.mouse.move(r.x + 5, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width + 200, r.y + r.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(box).toBeFocused();
  expect(await order()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'none');
});
