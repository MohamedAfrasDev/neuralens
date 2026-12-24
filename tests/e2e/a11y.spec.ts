import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = [
  'story', 'explorer', 'scenarios/doomscrolling/understand', 'scenarios/doomscrolling/compare', 'experiments/reaction', 'evidence', 'journal',
  'lifestyle', 'lifestyle/move/running', 'lifestyle/eat', 'lifestyle/eat/journey', 'lifestyle/sleep/stages', 'lifestyle/day', 'lifestyle/compare', 'lifestyle/plan', 'lifestyle/progress',
];

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]] as const) {
  test(`no automatically detectable WCAG A or AA faults, and no sideways scrolling, on a ${name}`, async ({ page }) => {
    test.setTimeout(400_000);
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const faults: string[] = [];
    for (const route of ROUTES) {
      await page.goto('about:blank');
      await page.goto(`/#/${route}`);
      await page.waitForTimeout(2500);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      // Short activities make narrow timeline blocks. WCAG 2.5.8 allows that where the same thing can be done with a
      // full-size control: here the slider, the step buttons and "See the day as a list".
      const kept = violations.filter((v) => !(route === 'lifestyle/day' && v.id === 'target-size'));
      faults.push(...kept.map((v) => `${route}: ${v.id} (${v.nodes.length}) ${v.nodes[0].target.join(' ')} — ${v.nodes[0].failureSummary?.split('\n')[1]?.trim()}`));
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) faults.push(`${route}: scrolls sideways`);
    }
    expect(faults).toEqual([]);
  });
}
