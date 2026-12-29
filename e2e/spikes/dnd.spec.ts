import { expect, test, type Page } from '@playwright/test';
import { openSpike } from './spikes';

// Spike 3 (DECISIONS S12): column drag keeps React's rules while Solid owns the DOM.
const header = (page: Page, id: string) => page.locator(`[data-header="${id}"]`);
const order = (page: Page, group = 'root') =>
  page.locator(`[data-group="${group}"] [data-header]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-header')));
const log = async (page: Page) =>
  JSON.parse((await page.getByTestId('log').textContent())!) as {
    starts: number;
    drops: number;
    canceled: boolean;
    maxDy: number;
    targets: string[];
    sorted: string;
  };

async function drag(page: Page, from: string, dx: number, dy = 0, beforeDrop?: () => Promise<void>) {
  const box = (await header(page, from).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(x + (dx * i) / 10, y + (dy * i) / 10);
  await beforeDrop?.();
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await openSpike(page, 'dnd');
  await expect(header(page, 'Name')).toBeVisible();
});

test('a 4px move does not start a drag', async ({ page }) => {
  await drag(page, 'Name', 4);
  expect((await log(page)).starts).toBe(0);
});

test('a drag by mouse reorders once, on drop, and dnd-kit never moves the elements itself', async ({ page }) => {
  const name = await header(page, 'Name').elementHandle();
  // Its feedback puts a placeholder copy next to the header, so look at the distinct order.
  await drag(page, 'Name', 330, 0, async () => expect([...new Set(await order(page))]).toEqual(['Name', 'Age', 'City']));
  await expect.poll(() => order(page)).toEqual(['Age', 'City', 'Name']);
  expect(await header(page, 'Name').evaluate((el, before) => el === before, name)).toBe(true);
  // A second drag finds the DOM as Solid left it.
  await drag(page, 'Name', -330);
  await expect.poll(() => order(page)).toEqual(['Name', 'Age', 'City']);
});

test('Space lifts, an arrow moves and Space drops', async ({ page }) => {
  await header(page, 'Name').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await log(page)).starts).toBe(1);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await log(page)).targets).toContain('Age');
  await page.keyboard.press('Space');
  await expect.poll(() => order(page)).toEqual(['Age', 'Name', 'City']);
});

for (const late of [false, true]) {
  test(`Enter sorts and never lifts, on a header ${late ? 'added later' : 'there from the start'}`, async ({ page }) => {
    if (late) await page.getByRole('button', { name: 'Add header' }).click();
    const id = late ? 'Late' : 'Name';
    await header(page, id).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(async () => (await log(page)).sorted).toBe(id);
    expect((await log(page)).starts).toBe(0);
    // The same header does lift with Space, so the check above isn't passing on a dead header.
    await page.keyboard.press('Space');
    await expect.poll(async () => (await log(page)).starts).toBe(1);
  });
}

test('Escape cancels a keyboard drag', async ({ page }) => {
  await header(page, 'Name').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await log(page)).starts).toBe(1);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await log(page)).canceled).toBe(true);
  await expect.poll(() => order(page)).toEqual(['Name', 'Age', 'City']);
});

test('vertical movement is locked and only siblings are targets', async ({ page }) => {
  // Email moves right along its row and down past it: City, in the other group, is nearest at the end.
  await drag(page, 'Email', 330, 60);
  await expect.poll(async () => (await log(page)).drops).toBe(1);
  const { maxDy, targets } = await log(page);
  expect(maxDy).toBe(0);
  expect(targets.length).toBeGreaterThan(0);
  expect(targets.filter((t) => !['Email', 'Phone'].includes(t))).toEqual([]);
  expect(await order(page)).toEqual(['Name', 'Age', 'City']);
});
