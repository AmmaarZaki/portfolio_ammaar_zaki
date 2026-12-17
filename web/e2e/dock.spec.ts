import AxeBuilder from '@axe-core/playwright';
import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const dock = (page: Page) => page.getByRole('navigation', { name: 'Sections' });
const capsule = (page: Page) => dock(page).locator('button[aria-expanded]');
const link = (page: Page, name: string) => dock(page).getByRole('link', { name, exact: true });

/** Waits until the dock is hydrated, by opening and closing it with a click and Escape. */
async function waitForDock(page: Page) {
  await expect(async () => {
    await capsule(page).click({ timeout: 1000 });
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
  }).toPass();
  await page.keyboard.press('Escape');
  await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
  // Move the mouse off the dock, so a later hover() is a fresh pointerenter.
  await page.mouse.move(10, 10);
}

test.describe('Dock on desktop', () => {
  test('given the home page, then the closed capsule shows the current section', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(capsule(page)).toContainText('About');
    await expect(link(page, 'Experience')).toBeHidden();
  });

  test('when the mouse hovers the capsule, then the dock opens, and it closes about 0.7 s after the mouse leaves', async ({
    page,
  }) => {
    await page.goto('/');
    await waitForDock(page);

    await capsule(page).hover();
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(link(page, 'Experience')).toBeVisible();

    await page.mouse.move(10, 10);
    await page.waitForTimeout(300);
    await expect(link(page, 'Experience')).toBeVisible();
    await expect(link(page, 'Experience')).toBeHidden({ timeout: 2000 });
  });

  test('when a link is chosen, then its section heading is focused and the capsule names it', async ({
    page,
  }) => {
    await page.goto('/');
    await waitForDock(page);

    await capsule(page).hover();
    await link(page, 'Projects').click();

    await expect(page.getByRole('heading', { level: 2, name: 'Projects' })).toBeFocused();
    await page.mouse.move(10, 10);
    await expect(capsule(page)).toContainText('Projects', { timeout: 3000 });
  });

  test('when the visitor scrolls to a section, then the capsule names it', async ({ page }) => {
    await page.goto('/');
    await waitForDock(page);

    await page.evaluate(() =>
      document.getElementById('skills')!.scrollIntoView({ block: 'center' }),
    );

    await expect(capsule(page)).toContainText('Skills');
  });

  test('given the keyboard, when Tab reaches the dock, then it opens; Escape closes it and returns focus to the capsule; tabbing out closes it', async ({
    page,
  }) => {
    await page.goto('/');
    await waitForDock(page);
    await page.getByRole('button', { name: 'Dark theme' }).focus();

    await page.keyboard.press('Tab');
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(link(page, 'About')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(capsule(page)).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(link(page, 'About')).toBeFocused();
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('given a Case Study page, when a dock link is chosen, then the home page opens at that section with its heading focused', async ({
    page,
  }) => {
    await page.goto('/case-studies/approval-portal');
    await waitForDock(page);
    await expect(capsule(page)).toContainText('Case Study');

    await capsule(page).hover();
    await expect(dock(page).locator('[aria-current]')).toHaveCount(0);
    await link(page, 'Education').click();

    await expect(page).toHaveURL('/#education');
    await expect(page.getByRole('heading', { level: 2, name: 'Education' })).toBeFocused();
  });

  for (const state of ['closed', 'open'] as const) {
    test(`given the dock ${state}, then axe finds no violations`, async ({ page }) => {
      await page.goto('/');
      await waitForDock(page);
      if (state === 'open') {
        await capsule(page).click();
        await expect(link(page, 'About')).toBeFocused();
      }

      const results = await new AxeBuilder({ page })
        .include('app-dock')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }
});

for (const width of [375, 360]) {
  test.describe(`Dock on a ${width} px phone`, () => {
    test.use({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });

    test('when the capsule is tapped, then the six links open full width on one line and stay open until a tap outside', async ({
      page,
    }) => {
      await page.goto('/');
      await expect(async () => {
        await capsule(page).tap({ timeout: 1000 });
        await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
      }).toPass();

      await expect(link(page, 'About')).toBeFocused();
      const nav = (await dock(page).boundingBox())!;
      expect(nav.x).toBeGreaterThanOrEqual(0);
      expect(nav.x + nav.width).toBeLessThanOrEqual(width);
      expect(nav.width).toBeGreaterThan(width - 20);
      const heights = await dock(page)
        .getByRole('link')
        .evaluateAll((links) => links.map((a) => a.getBoundingClientRect()));
      for (const box of heights) {
        expect(box.top).toBe(heights[0].top);
        expect(box.right).toBeLessThanOrEqual(nav.x + nav.width);
      }
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(width);

      await page.waitForTimeout(1000);
      await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true');

      await page.getByRole('heading', { level: 1 }).tap();
      await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
    });

    test('when a link is tapped, then its section heading is focused and the dock closes', async ({
      page,
    }) => {
      await page.goto('/');
      await expect(async () => {
        await capsule(page).tap({ timeout: 1000 });
        await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
      }).toPass();

      await link(page, 'Contact').tap();

      await expect(page.getByRole('heading', { level: 2, name: 'Contact' })).toBeFocused();
      await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(capsule(page)).toContainText('Contact');
    });
  });
}
