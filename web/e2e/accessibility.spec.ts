import AxeBuilder from '@axe-core/playwright';
import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Home, one Case Study and 404, both themes, dock open and closed; 404 has no dock (spec §5). */
const pages = [
  { name: 'home', path: '/', dockStates: ['closed', 'open'] },
  { name: 'Case Study', path: '/case-studies/approval-portal', dockStates: ['closed', 'open'] },
  { name: '404', path: '/no-such-page', dockStates: [null] },
] as const;

const dock = (page: Page) => page.getByRole('navigation', { name: 'Sections' });
const capsule = (page: Page) => dock(page).locator('button[aria-expanded]');

/**
 * Opens the dock with a click, retrying until the page has hydrated. A click before hydration can
 * be replayed late and open the dock, which hides the capsule, so only click while it is closed.
 */
async function openDock(page: Page) {
  await expect(async () => {
    if ((await capsule(page).getAttribute('aria-expanded')) !== 'true') {
      await capsule(page).click({ timeout: 1000 });
    }
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
  }).toPass();
}

test.describe('Accessibility', () => {
  for (const { name, path, dockStates } of pages) {
    for (const theme of ['dark', 'light'] as const) {
      for (const dockState of dockStates) {
        const withDock = dockState ? `, dock ${dockState}` : '';
        test(`given the ${name} page in the ${theme} theme${withDock}, then axe finds no violations`, async ({
          page,
        }) => {
          await page.goto(path);
          if (name === 'Case Study') {
            // It focuses its <h1> once hydrated; wait, so that can't pull focus out of (and close) the dock.
            await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
          }
          if (theme === 'light') {
            await page.getByRole('button', { name: 'Dark theme' }).click();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
          }
          if (dockState === null) await expect(dock(page)).toHaveCount(0);
          else await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
          if (dockState === 'open') await openDock(page);

          const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
            .analyze();

          expect(results.violations).toEqual([]);
        });
      }
    }
  }
});
