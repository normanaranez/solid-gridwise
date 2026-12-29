import { expect, test } from '@playwright/test';
import { openSpike } from './spikes';

// Spike 6 (DECISIONS S18): a grid rendered on the server hydrates into the same DOM. The page is a development build,
// because only that one reports a mismatch.
test('hydrates without a warning, keeps the elements and the HTML, and stays reactive', async ({ page }) => {
  const problems = await openSpike(page, 'hydration');
  await expect(page.locator('html[data-hydrated]')).toBeAttached();
  await expect(page.getByText('age 20', { exact: true }).first()).toBeVisible();
  const { same, html, serverHtml } = await page.evaluate(() => ({
    same: window.server.cell !== null && window.server.cell === document.querySelector('[role=gridcell] b'),
    html: document.getElementById('root')!.innerHTML,
    serverHtml: window.server.html,
  }));
  expect(same).toBe(true);
  expect(serverHtml).toContain('aria-label="Error"');
  // Solid marks dynamic content with comments. It drops some as it hydrates and keeps those that have siblings.
  const withoutMarkers = (markup: string) => markup.replace(/<!--[\s\S]*?-->/g, '');
  expect(withoutMarkers(html)).toBe(withoutMarkers(serverHtml));
  await page.getByRole('button', { name: 'Birthday' }).click();
  await expect(page.getByText('age 21', { exact: true }).first()).toBeVisible();
  expect(problems).toEqual([]);
});

declare global {
  interface Window {
    server: { html: string; cell: Element | null };
  }
}
