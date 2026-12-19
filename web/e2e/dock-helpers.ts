import { Page } from '@playwright/test';
import { expect } from './fixtures';

/** The section dock, and its capsule: the button that opens and closes it. */
export const dock = (page: Page) => page.getByRole('navigation', { name: 'Sections' });
export const capsule = (page: Page) => dock(page).locator('button[aria-expanded]');

/**
 * Opens the dock with a click or a tap, retrying until the page has hydrated. A click before
 * hydration can be replayed late and open the dock, which hides the capsule, so it only clicks
 * while the dock isn't open yet.
 */
export async function openDock(page: Page, gesture: 'click' | 'tap' = 'click') {
  await expect(async () => {
    if ((await capsule(page).getAttribute('aria-expanded')) !== 'true') {
      await capsule(page)[gesture]({ timeout: 1000 });
    }
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
  }).toPass();
}

/**
 * Waits for a Case Study page to focus its <h1>, which it does once hydrated. Call it before
 * using the dock, so that focus move can't pull focus out of (and close) the dock.
 */
export async function waitForHeadingFocus(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
}

/**
 * Waits until Angular has replayed the events it queued before hydration. This relies on an
 * Angular internal: event replay keeps its queues in window._ejsas, one entry per app, and
 * clears an app's entry once it has replayed them. If an Angular upgrade renames or reshapes
 * it, this wait times out rather than passing early.
 */
export async function waitForEventReplay(page: Page) {
  await page.waitForFunction(() => {
    const contracts = (window as { _ejsas?: Record<string, unknown> })._ejsas;
    return !!contracts && Object.values(contracts).every((contract) => !contract);
  });
}
