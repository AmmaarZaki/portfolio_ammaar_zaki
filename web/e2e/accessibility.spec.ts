import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

const pages = [
  { name: 'home', path: '/' },
  { name: 'Case Study', path: '/case-studies/approval-portal' },
  { name: '404', path: '/no-such-page' },
];

test.describe('Accessibility', () => {
  for (const { name, path } of pages) {
    for (const theme of ['dark', 'light'] as const) {
      test(`given the ${name} page in the ${theme} theme, then axe finds no violations`, async ({
        page,
      }) => {
        await page.goto(path);
        if (theme === 'light') {
          await page.getByRole('button', { name: 'Dark theme' }).click();
          await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        }

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();

        expect(results.violations).toEqual([]);
      });
    }
  }
});
