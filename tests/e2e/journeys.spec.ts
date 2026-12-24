import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}
const open = async (page: Page, route: string) => {
  await page.goto('about:blank');
  await page.goto(`/#/${route}`);
};
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).first();
const saveResult = (page: Page) => button(page, /Save to my journal/);

test('reaction time works from the keyboard, rejects an early press, saves and can be deleted', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'experiments/reaction');
  await button(page, 'Start').click();
  await button(page, /Quick demonstration/).press('Enter');
  const target = page.getByRole('button', { name: /tap or press space/ });
  await target.press('Enter');
  await expect(page.getByText('Too soon. Tap to retry')).toBeVisible();
  await target.press('Enter');
  for (let done = 1; done <= 5; done++) {
    await expect(target).toContainText('Now!', { timeout: 8000 });
    await page.waitForTimeout(250);
    await page.keyboard.press(done % 2 ? 'Space' : 'Enter');
    if (done < 5) await expect(page.getByText(`${done} of 5`)).toBeVisible();
  }
  await expect(page.getByText(/median over 5 valid responses/i)).toBeVisible();
  await expect(page.getByText(/1 early presses/)).toHaveCount(1);
  await saveResult(page).click();
  await open(page, 'lifestyle/progress');
  await button(page, 'Delete reaction').click();
  await expect(page.getByText('Nothing saved. After an experiment')).toBeVisible();
  expect(errors).toEqual([]);
});

/** Answers whatever is on screen with the first choice until the results appear. */
async function answerUntilDone(page: Page) {
  const done = saveResult(page);
  while (!(await done.isVisible())) {
    const next = page.getByRole('button', { name: /^(Start practice|Start block|Continue)$/ });
    if (await next.isVisible()) await next.click().catch(() => {});
    else if (await page.getByText('Interruption', { exact: true }).isVisible()) await page.locator('.\\!min-h-11.px-5').first().click().catch(() => {});
    else {
      const key = await page.locator('button.\\!min-h-12 span').first().textContent({ timeout: 500 }).catch(() => null);
      if (key) await page.keyboard.press(key.trim().toLowerCase());
    }
    // Longer than the blank between trials: a press during the blank rightly counts as too early and restarts it.
    await page.waitForTimeout(700);
  }
}

for (const id of ['attention', 'switching', 'focus']) {
  test(`the ${id} activity can be finished from the keyboard`, async ({ page }) => {
    test.setTimeout(600_000);
    const errors = watchErrors(page);
    await open(page, `experiments/${id}`);
    await button(page, 'Start').click();
    await page.getByRole('dialog').getByRole('button', { name: id === 'switching' ? /Quick demonstration/ : /^Start$/ }).click();
    await answerUntilDone(page);
    await saveResult(page).click();
    await expect(button(page, 'Saved to your journal')).toBeDisabled();
    expect(errors).toEqual([]);
  });
}

test('spatial recall follows the lit squares and ends on a miss', async ({ page }) => {
  await open(page, 'experiments/memory');
  await button(page, 'Start').click();
  await page.evaluate(() => {
    const w = window as unknown as { lit: number[] };
    w.lit = [];
    // Sampled, not observed: the first square is already lit when the grid appears.
    let last = '';
    setInterval(() => {
      const now = document.querySelector('[aria-label$=", lit"]')?.getAttribute('aria-label') ?? '';
      if (now && now !== last) w.lit.push(Number(now.split(' ')[1].replace(',', '')));
      last = now;
    }, 40);
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText(/Your turn · 0 of 3/)).toBeVisible({ timeout: 20_000 });
  const lit = await page.evaluate(() => (window as unknown as { lit: number[] }).lit);
  for (const square of lit) await page.getByRole('dialog').getByRole('button', { name: `Square ${square}`, exact: true }).press('Enter');
  await expect(page.getByText(/Your turn · 0 of 4/)).toBeVisible({ timeout: 20_000 });
  const again = await page.evaluate(() => (window as unknown as { lit: number[] }).lit.slice(3));
  await page.getByRole('dialog').getByRole('button', { name: `Square ${(again[0] % 9) + 1}`, exact: true }).click();
  await expect(page.getByText(/You repeated 3 locations/)).toBeVisible();
});

test('records are kept, exported, not saved when turned off, and deleted on request', async ({ page }) => {
  await open(page, 'lifestyle/progress');
  await expect(page.getByText('What would you like to record today?')).toBeVisible();
  await button(page, 'Time moving').click();
  await page.getByLabel('Time moving (min)').fill('35');
  await button(page, 'Save this day').click();
  await page.reload();
  await expect(page.getByText(/time moving 35 min/)).toBeVisible();

  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Export as a file').click()]);
  expect(readFileSync((await file.path())!, 'utf8')).toContain('35');

  await page.getByRole('switch', { name: /Save on this device/ }).click();
  await page.reload();
  await expect(page.getByText('Nothing recorded yet. That is fine.')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain('moveMinutes');

  await page.getByRole('switch', { name: /Save on this device/ }).click();
  await button(page, 'Time moving').click();
  await page.getByLabel('Time moving (min)').fill('20');
  await button(page, 'Save this day').click();
  await button(page, 'Delete everything').click();
  await button(page, 'Click again to delete all').click();
  await expect(page.getByText('Nothing recorded yet. That is fine.')).toBeVisible();
});

test('a chosen activity becomes a plan that can be marked, survives a reload and can be deleted', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'lifestyle/move/walking');
  await button(page, 'Try it').click();
  await page.getByRole('button', { name: /Choose for a plan/ }).first().click();
  await button(page, 'Make my plan now ›').click();
  await page.getByRole('group', { name: 'What for' }).getByRole('button').first().click();
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  await button(page, 'Make my plan').click();
  await expect(page.getByRole('heading', { name: 'Day 1 of 7' })).toBeVisible();
  await page.getByRole('button', { name: 'Skipped' }).first().click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Skipped' }).first()).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'End and delete this plan').click();
  await button(page, 'Click again to delete this plan and its marks').click();
  await expect(page.getByRole('heading', { name: 'What would you like to work on?' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a meal can be built and followed into a road that keeps its place when Science mode changes', async ({ page }) => {
  await open(page, 'lifestyle/eat/meal');
  await button(page, 'Show an example: rice and curry').click();
  const plate = page.getByRole('region', { name: 'Your plate' }).getByRole('listitem');
  const count = await plate.count();
  expect(count).toBeGreaterThan(1);
  await plate.first().getByRole('button').click();
  await button(page, /^Take .* off the plate$/).click();
  await expect(plate).toHaveCount(count - 1);
  await page.getByRole('button', { name: /^Follow fibre/ }).click();
  await expect(page.getByRole('list', { name: 'The road of fibre' }).getByRole('listitem')).toHaveCount(3);
  await button(page, 'Next ›').click();
  await page.getByRole('switch', { name: /Science/ }).click();
  await expect(page.getByRole('list', { name: 'The road of fibre' }).locator('[aria-current="step"]')).toContainText(/\S/);
  await expect(button(page, '‹ Previous')).toBeEnabled();
});

test('two routines state the computed difference and switch between original and edited', async ({ page }) => {
  await open(page, 'lifestyle/compare');
  await expect(page.getByText('14 fewer hours of scrolling over 14 days.')).toBeVisible();
  await button(page, 'Original routines').click();
  await expect(page.getByText('The same scrolling over 14 days.')).toBeVisible();
});
