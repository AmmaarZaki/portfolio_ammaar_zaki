import { expect, test as base } from '@playwright/test';

/**
 * Every browser test fails if the page logs a Content Security Policy violation (spec §3.1).
 * Import `test` and `expect` from here, not from @playwright/test.
 */
export const test = base.extend<{ cspGuard: void }>({
  cspGuard: [
    async ({ page }, use) => {
      const violations: string[] = [];
      page.on('console', (message) => {
        if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
      });
      await use();
      expect(violations, 'CSP violations in the console').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
