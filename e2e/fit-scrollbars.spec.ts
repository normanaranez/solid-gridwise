import { expect, test, type Locator } from '@playwright/test';
import { header, openExample } from './helpers';

// Headless Chromium hides scrollbars by default, so they never take room; show them as Windows and Linux do.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const ids = ['firstName', 'lastName', 'department', 'age', 'salary', 'status'];
const widths = async (grid: Locator) => {
  const out: Record<string, number> = {};
  for (const id of ids) out[id] = (await header(grid, id).boundingBox())!.width;
  return out;
};
const total = (w: Record<string, number>) => Object.values(w).reduce((a, b) => a + b, 0);
const inner = (grid: Locator) => grid.evaluate((el) => el.clientWidth);

test.describe('at 150% display scale', () => {
  test.use({ deviceScaleFactor: 1.5, viewport: { width: 2560, height: 1300 } });

  test('fitColumns fits the true width, so a rounded-up clientWidth never makes the columns overflow', async ({ page }) => {
    // At 150% a Windows scrollbar is 17.33px wide, so the grid's inner width is fractional and `clientWidth` rounds
    // it, sometimes up: columns fitted to 1858 in 1857.35px showed a horizontal scrollbar.
    const grid = await openExample(page, '/features/resizing', 'FitColumns');
    await page.addStyleTag({ content: '.dg-root ::-webkit-scrollbar { width: 17.3333px; height: 17.3333px; }' });
    const root = grid.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " dg-root ")][1]');
    const trueInner = () =>
      grid.evaluate((el) => {
        const probe = el.appendChild(document.createElement('div'));
        const w = probe.getBoundingClientRect().width;
        probe.remove();
        return w;
      });
    for (const width of [1912.4, 1912.7, 1913]) {
      await root.evaluate((el, w) => (el.style.width = `${w}px`), width);
      await expect.poll(async () => (await trueInner()) - total(await widths(grid)), { message: `${width}px` }).toBeGreaterThanOrEqual(0);
      expect((await trueInner()) - total(await widths(grid)), `${width}px`).toBeLessThan(1);
    }
  });
});
