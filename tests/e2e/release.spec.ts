import { expect, test, type Page } from '@playwright/test';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}
const open = async (page: Page, hash: string) => {
  await page.goto('about:blank');
  await page.goto(`/${hash}`);
};
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).first();
const journey = (page: Page) => page.getByRole('complementary', { name: 'Your guided journey' });

test('a question from the home page leads through every stage, with back, forward and refresh', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, '');
  await button(page, 'Start a guided journey').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Why do I get distracted?' }).click();
  await button(page, 'Start this journey').click();

  await expect(page).toHaveURL(/#\/explorer\/attention$/);
  await expect(journey(page)).toContainText('Understand · step 1 of 5');
  await journey(page).getByRole('button', { name: /^Next:/ }).click();
  await expect(page).toHaveURL(/#\/scenarios\/focus\/understand$/);
  await journey(page).getByRole('button', { name: /^Next:/ }).click();
  await expect(page).toHaveURL(/#\/experiments\/focus$/);
  await expect(journey(page)).toContainText('Experiment · step 3 of 5');
  // Opening an experiment is not doing it.
  await journey(page).getByRole('button', { name: /step 3 of 5/ }).click();
  await expect(page.getByRole('dialog')).not.toContainText('tried');
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

  await page.goBack();
  await expect(page).toHaveURL(/#\/scenarios\/focus\/understand$/);
  await expect(journey(page)).toContainText('step 2 of 5');
  await page.goForward();
  await expect(journey(page)).toContainText('step 3 of 5');
  await page.reload();
  await expect(journey(page)).toContainText('step 3 of 5');

  await journey(page).getByRole('button', { name: '‹ Previous' }).click();
  await expect(journey(page)).toContainText('step 2 of 5');
  await journey(page).getByRole('button', { name: /^Next:/ }).click();
  await journey(page).getByRole('button', { name: /^Next:/ }).click();
  await journey(page).getByRole('button', { name: /^Next:/ }).click();
  await expect(page).toHaveURL(/#\/journal$/);
  await expect(journey(page)).toContainText('Reflect · step 5 of 5');
  await journey(page).getByRole('button', { name: 'Finish journey' }).click();
  await expect(journey(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('every question opens its first step and can be left', async ({ page }) => {
  const errors = watchErrors(page);
  for (const question of ['Why is it so hard to stop scrolling?', 'Why do I forget things?', 'Why do I feel tired when I don’t sleep enough?', 'How does exercise help my brain?', 'What does food have to do with my brain?']) {
    await open(page, '');
    await button(page, 'Start a guided journey').click();
    await page.getByRole('dialog').getByRole('button', { name: question }).click();
    await button(page, 'Start this journey').click();
    await expect(journey(page)).toContainText('Understand · step 1');
    await journey(page).getByRole('button', { name: 'Leave' }).click();
    await expect(journey(page)).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('the explorer selects, ghosts, isolates, cuts and resets', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, '');
  await button(page, 'Explore the brain').click();
  await expect(page).toHaveURL(/#\/explorer/);
  await button(page, 'By anatomy').click();
  await page.getByRole('searchbox', { name: 'Search regions' }).fill('hippocampus');
  await button(page, /hippocampus/i).click();
  await expect(page.getByRole('heading', { name: 'Selected region' })).toBeVisible();
  await button(page, /Visualization/).click();
  await page.getByRole('slider', { name: /Surface opacity/ }).fill('0.3');
  await expect(page.getByText('30%')).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, /^Isolate/).click();
  await expect(button(page, /Show all/)).toBeVisible();
  await button(page, /Show all/).click();
  await button(page, /Cross-section/).click();
  await button(page, /^Coronal$/i).click();
  await expect(page.getByText(/coronal section/i)).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, /^Reset/).click();
  expect(errors).toEqual([]);
});

for (const [name, scenario] of [['doomscrolling', 'doomscrolling'], ['task switching', 'switching']] as const) {
  test(`the ${name} story ends, compares two paths and opens its experiment`, async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, `#/scenarios/${scenario}/understand`);
    const story = page.getByRole('complementary', { name: 'The story' });
    const compare = story.getByRole('button', { name: 'Compare with another choice' });
    for (let i = 0; i < 15 && !(await compare.isVisible()); i++) await story.locator('button.chip.w-full').last().click();
    await compare.click();
    await expect(page).toHaveURL(/compare$/);
    await expect(page.getByRole('region', { name: /^Path A/ })).toBeVisible();
    await expect(page.getByRole('region', { name: /^Path B/ })).toBeVisible();
    await button(page, 'Try the related experiment').click();
    await expect(page).toHaveURL(/experiment$/);
    expect(errors).toEqual([]);
  });
}

test('a lifestyle visit goes from a movement lesson to a meal, the fibre road and a comparison', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, '#/lifestyle/move/walking');
  const marked = page.getByRole('region', { name: 'Marked on the brain' }).getByRole('button').first();
  await marked.click();
  await expect(marked).toHaveAttribute('aria-pressed', 'true');
  await open(page, '#/lifestyle/eat/meal');
  await button(page, 'Show an example: rice and curry').click();
  await page.getByRole('button', { name: /^Follow fibre/ }).click();
  await expect(page.getByRole('list', { name: 'The road of fibre' })).toBeVisible();
  await open(page, '#/lifestyle/compare');
  await expect(page.getByText(/scrolling over 14 days/)).toBeVisible();
  expect(errors).toEqual([]);
});

const ROUTES = ['explorer', 'scenarios/doomscrolling/understand', 'scenarios/sleep/compare', 'experiments/reaction', 'lifestyle', 'lifestyle/eat/journey', 'research', 'journal'];

test('every main address opens directly and survives a refresh', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = watchErrors(page);
  for (const route of ROUTES) {
    await open(page, `#/${route}`);
    await expect(page).toHaveURL(new RegExp(`#/${route}$`));
    await page.reload();
    await expect(page).toHaveURL(new RegExp(`#/${route}$`));
    await expect(page.getByRole('heading').filter({ visible: true }).first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('a journal entry can be saved, edited after a refresh and deleted', async ({ page }) => {
  await open(page, '#/journal');
  await page.getByLabel('Observation (optional)').fill('Phone went in another room');
  await button(page, 'Save day').click();
  await page.reload();
  await expect(page.getByText(/Phone went in another room/)).toBeVisible();
  await page.getByRole('button', { name: /^Edit \d/ }).click();
  await page.getByLabel('Observation (optional)').fill('It helped a little');
  await button(page, 'Save day').click();
  await expect(page.getByText(/It helped a little/)).toBeVisible();
  await page.getByRole('button', { name: /^Delete \d/ }).click();
  await expect(page.getByText('Nothing recorded yet.')).toBeVisible();
});

test('without WebGL a journey and both comparison brains still work from the keyboard @nogl', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, '');
  await button(page, 'Start a guided journey').press('Enter');
  await page.getByRole('dialog').getByRole('button', { name: 'Why do I forget things?' }).press('Enter');
  await button(page, 'Start this journey').press('Enter');
  await expect(page.getByRole('img', { name: /Illustration of a human brain.*Marked:/ })).toBeVisible();
  await journey(page).getByRole('button', { name: 'Leave' }).press('Enter');

  await open(page, '#/lifestyle/compare');
  const sides = page.locator('canvas[data-view]');
  await expect(sides).toHaveCount(2);
  const views = () => sides.evaluateAll((all) => all.map((c) => (c as HTMLElement).dataset.view));
  await expect.poll(views).toEqual([expect.stringContaining('left'), expect.stringContaining('left')]);
  await button(page, /^Turn the brain/).press('Enter');
  await expect.poll(views).toEqual([expect.stringContaining('front'), expect.stringContaining('front')]);
  // A different moment of the day changes what is marked, not the way the person turned the brains.
  await button(page, 'Noon').press('Enter');
  await expect.poll(views).toEqual([expect.stringContaining('front'), expect.stringContaining('front')]);
  await button(page, 'Reset view').press('Enter');
  await expect.poll(views).toEqual([expect.stringContaining('left'), expect.stringContaining('left')]);
  expect(errors).toEqual([]);
});
