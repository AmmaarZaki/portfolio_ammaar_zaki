import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const dock = (page: Page) => page.getByRole('navigation', { name: 'Sections' });
const capsule = (page: Page) => dock(page).locator('button[aria-expanded]');
const link = (page: Page, name: string) => dock(page).getByRole('link', { name, exact: true });

/**
 * Waits until the dock is hydrated, by opening it with keyboard focus and closing it with Escape.
 * Not with a click: the mouse moving onto the capsule can hover-open the dock first, and then focus
 * stays outside it, where Escape isn't heard.
 */
async function waitForDock(page: Page) {
  await expect(async () => {
    await capsule(page).blur();
    await capsule(page).focus({ timeout: 1000 });
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
  }).toPass();
  // Focus moves to the first link, or the last if it came from further down the page.
  await expect(dock(page).getByRole('link').and(page.locator(':focus'))).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
  // Move the mouse off the dock, so a later hover() is a fresh pointerenter.
  await page.mouse.move(10, 10);
}

/** Opens the dock with a tap, retrying until it is hydrated. */
async function tapOpen(page: Page) {
  await expect(async () => {
    if ((await capsule(page).getAttribute('aria-expanded')) !== 'true') {
      await capsule(page).tap({ timeout: 1000 });
    }
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
  }).toPass();
}

/** The open dock spans the phone's width and its six links sit on one line inside it. */
async function expectLinksFitOnOneLine(page: Page, width: number) {
  const nav = (await dock(page).boundingBox())!;
  expect(nav.x).toBeGreaterThanOrEqual(0);
  expect(nav.x + nav.width).toBeLessThanOrEqual(width);
  expect(nav.width).toBeGreaterThan(width - 20);
  const boxes = await dock(page)
    .getByRole('link')
    .evaluateAll((links) => links.map((a) => a.getBoundingClientRect()));
  expect(boxes).toHaveLength(6);
  for (const box of boxes) {
    expect(box.top).toBe(boxes[0].top);
    expect(box.left).toBeGreaterThanOrEqual(nav.x);
    expect(box.right).toBeLessThanOrEqual(nav.x + nav.width);
  }
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(width);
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
    // The page focuses its <h1> once it has hydrated; wait, so that does not pull focus out of the dock.
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await waitForDock(page);
    await expect(capsule(page)).toContainText('Case Study');

    await capsule(page).hover();
    await expect(dock(page).locator('[aria-current]')).toHaveCount(0);
    await link(page, 'Education').click();

    await expect(page).toHaveURL('/#education');
    await expect(page.getByRole('heading', { level: 2, name: 'Education' })).toBeFocused();
  });
});

for (const width of [375, 360]) {
  test.describe(`Dock on a ${width} px phone`, () => {
    test.use({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });

    test('when the capsule is tapped, then the six links open full width on one line and stay open until a tap outside', async ({
      page,
    }) => {
      await page.goto('/');
      await tapOpen(page);

      await expect(link(page, 'About')).toBeFocused();
      await expectLinksFitOnOneLine(page, width);

      await page.waitForTimeout(1000);
      await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true');

      await page.getByRole('heading', { level: 1 }).tap();
      await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
    });

    // The site uses the system font stack, so the labels' width depends on the phone's fonts
    // (Linux and Android fall back to wider fonts than Segoe UI). Letter spacing widens the
    // text the same way on every OS, so this goes red wherever the dock doesn't adapt.
    test('given a system font wider than Segoe UI, when the capsule is tapped, then the six links still fit on one line', async ({
      page,
    }) => {
      await page.goto('/');
      await page.addStyleTag({
        content: 'nav[aria-label="Sections"] a { letter-spacing: 0.15em !important; }',
      });
      await tapOpen(page);

      await expectLinksFitOnOneLine(page, width);
    });

    test('when a link is tapped, then its section heading is focused and the dock closes', async ({
      page,
    }) => {
      await page.goto('/');
      await tapOpen(page);

      await link(page, 'Contact').tap();

      await expect(page.getByRole('heading', { level: 2, name: 'Contact' })).toBeFocused();
      await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(capsule(page)).toContainText('Contact');
    });
  });
}
