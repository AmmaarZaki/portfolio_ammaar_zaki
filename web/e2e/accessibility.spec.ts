import AxeBuilder from '@axe-core/playwright';
import { capsule, dock, openDock, waitForHeadingFocus } from './dock-helpers';
import { expect, test } from './fixtures';

/**
 * Home, one Case Study, two Project Pages (without and with a Live Demo) and 404, both themes, dock open and closed; 404 has no dock (spec §5).
 * `focusesHeading`: the page focuses its <h1> once hydrated, so the test waits for that first,
 * or it could pull focus out of (and close) the dock.
 */
const pages = [
  { name: 'home', path: '/', dockStates: ['closed', 'open'], focusesHeading: false },
  {
    name: 'Case Study',
    path: '/case-studies/approval-portal',
    dockStates: ['closed', 'open'],
    focusesHeading: true,
  },
  {
    name: 'Project',
    path: '/projects/portfolio',
    dockStates: ['closed', 'open'],
    focusesHeading: true,
  },
  {
    name: 'Project with a Live Demo',
    path: '/projects/whoorderwhatdemo',
    dockStates: ['closed', 'open'],
    focusesHeading: true,
  },
  { name: '404', path: '/no-such-page', dockStates: [null], focusesHeading: false },
] as const;

test.describe('Accessibility', () => {
  for (const { name, path, dockStates, focusesHeading } of pages) {
    for (const theme of ['dark', 'light'] as const) {
      for (const dockState of dockStates) {
        const withDock = dockState ? `, dock ${dockState}` : '';
        test(`given the ${name} page in the ${theme} theme${withDock}, then axe finds no violations`, async ({
          page,
        }) => {
          await page.goto(path);
          if (focusesHeading) await waitForHeadingFocus(page);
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
