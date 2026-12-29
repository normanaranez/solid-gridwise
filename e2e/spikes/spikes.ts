import type { Page } from '@playwright/test';

/** Opens a spike page and collects everything the browser complains about. */
export async function openSpike(page: Page, name: 'table' | 'dnd' | 'hydration') {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') problems.push(m.text());
  });
  await page.goto(`http://localhost:5198/${name}.html`);
  return problems;
}
