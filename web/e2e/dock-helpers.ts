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
