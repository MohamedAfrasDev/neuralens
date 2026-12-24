import { expect, test, type Page } from '@playwright/test';

const visual = (page: Page) => page.locator('main');

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('the 3D model starts, and losing the graphics context falls back and recovers', async ({ page }) => {
  await page.goto('/#/explorer');
  await expect(visual(page)).toHaveAttribute('data-visual', '3d');
  await expect(page.getByRole('img', { name: /3D model of a human brain/ })).toBeVisible();
  await page.waitForTimeout(4000);
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')!;
    const lose = canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    lose.loseContext();
    setTimeout(() => lose.restoreContext(), 1500);
  });
  await expect(visual(page)).toHaveAttribute('data-visual', 'static');
  await expect(page.getByRole('img', { name: /Illustration of a human brain/ })).toBeVisible();
  await expect(visual(page)).toHaveAttribute('data-visual', '3d', { timeout: 30_000 });
});

test('words only when asked for', async ({ page }) => {
  await page.goto('/?visual=text#/lifestyle/move/running');
  await expect(visual(page)).toHaveAttribute('data-visual', 'text');
  await expect(page.getByText('words-only version')).toBeVisible();
  await expect(page.getByText(/these would be marked/)).toBeVisible();
});

test('without WebGL the illustrated brain stands in, without errors @nogl', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#/explorer');
  await expect(visual(page)).toHaveAttribute('data-visual', 'static');
  await expect(page.getByText('You’re viewing the illustrated version.')).toBeVisible();
  await expect(page.getByText(/WebGL context|THREE\./)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Zoom in' })).toHaveCount(0);

  const picture = page.getByRole('img', { name: /Illustration of a human brain/ });
  const shot = () => picture.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await expect.poll(async () => (await shot()).length).toBeGreaterThan(50_000);
  const whole = await shot();
  await page.getByRole('button', { name: 'Learning and memory' }).click();
  await expect(picture).toHaveAccessibleName(/Marked:/);
  await expect.poll(shot).not.toBe(whole);
  expect(errors).toEqual([]);
});

test('without WebGL a cross-section, a region click and a comparison still work @nogl', async ({ page }) => {
  await page.goto('/#/explorer');
  const picture = page.getByRole('img', { name: /Illustration of a human brain/ });
  await expect.poll(() => picture.evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(300);
  await picture.click();
  await expect(page.getByRole('heading', { name: 'Selected region' })).toBeVisible();
  await page.getByRole('button', { name: 'Cross-section' }).click();
  await page.getByRole('button', { name: 'coronal' }).click();
  await expect(picture).toHaveAccessibleName(/cut in half/);

  await page.goto('/#/scenarios/doomscrolling/compare');
  await expect(page.getByRole('img', { name: 'Illustration for routine A' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Illustration for routine B' })).toBeVisible();
});
