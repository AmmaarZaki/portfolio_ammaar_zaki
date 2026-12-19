import { Page } from '@playwright/test';
import { capsule, dock, openDock, waitForEventReplay, waitForHeadingFocus } from './dock-helpers';
import { expect, test } from './fixtures';

/** How far ahead of the page's time to pause its clock: any small jump will do. */
const PAUSE_AHEAD_MS = 1000;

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
    // The page's timers run on a clock the test controls, so "0.3 s later" means 0.3 s of page
    // time however slowly the machine runs the test.
    await page.clock.install();
    await page.goto('/');
    await waitForDock(page);

    await capsule(page).hover();
    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(link(page, 'Experience')).toBeVisible();

    // pauseAt only moves the clock forward, so pause a little ahead of the page's time. The jump
    // fires nothing that matters: the close timer only starts when the mouse leaves, below.
    await page.clock.pauseAt(await page.evaluate((ahead) => Date.now() + ahead, PAUSE_AHEAD_MS));
    await page.mouse.move(10, 10);
    await page.clock.runFor(300);
    await expect(link(page, 'Experience')).toBeVisible();
    await page.clock.runFor(500);
    await expect(link(page, 'Experience')).toBeHidden();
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

  test('given the capsule was focused and then blurred before the page hydrated, then the dock stays closed once it hydrates', async ({
    page,
  }) => {
    let releaseScripts!: () => void;
    const scriptsReleased = new Promise<void>((resolve) => (releaseScripts = resolve));
    await page.route('**/*.js', async (route) => {
      await scriptsReleased;
      await route.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });

    // Angular's event replay queues these and replays them once the app is stable, by which time
    // focus has long left the capsule.
    await capsule(page).focus();
    await capsule(page).blur();
    releaseScripts();
    await waitForEventReplay(page);

    await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('body')).toBeFocused();
  });

  test('given a Case Study page, when a dock link is chosen, then the home page opens at that section with its heading focused', async ({
    page,
  }) => {
    await page.goto('/case-studies/approval-portal');
    await waitForHeadingFocus(page);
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
      // Page time the test controls, so "1 s later" doesn't wait a real second.
      await page.clock.install();
      await page.goto('/');
      await openDock(page, 'tap');

      await expect(link(page, 'About')).toBeFocused();
      await expectLinksFitOnOneLine(page, width);

      // The clock isn't paused, so real time passes too; that only makes this stricter.
      await page.clock.runFor(1000);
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
      await openDock(page, 'tap');

      await expectLinksFitOnOneLine(page, width);
    });

    test('when a link is tapped, then its section heading is focused and the dock closes', async ({
      page,
    }) => {
      await page.goto('/');
      await openDock(page, 'tap');

      await link(page, 'Contact').tap();

      await expect(page.getByRole('heading', { level: 2, name: 'Contact' })).toBeFocused();
      await expect(capsule(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(capsule(page)).toContainText('Contact');
    });
  });
}
