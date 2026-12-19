import { expect, test } from './fixtures';

const TITLE = 'Ammaar Zaki Portfolio';

test.describe('Project Page', () => {
  test('given /projects/portfolio, then it is prerendered and served with status 200', async ({
    page,
    request,
  }) => {
    const raw = await request.get('/projects/portfolio');
    expect(raw.status()).toBe(200);
    expect(raw.headers()['cache-control']).toBe('no-cache');
    // Prerendered: the heading is in the HTML before any script runs.
    expect(await raw.text()).toContain(`>${TITLE}</h1>`);

    await page.goto('/projects/portfolio');
    await expect(page).toHaveTitle(`${TITLE} · Ammaar Zaki`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
  });

  test('given an unknown Project Page, then the 404 page is served with status 404', async ({
    page,
  }) => {
    const response = await page.goto('/projects/nope');

    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page doesn't exist.");
  });

  test('when the portfolio card is clicked on home, then its Project Page opens with its heading focused', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('link', { name: TITLE }).click();

    await expect(page).toHaveURL('/projects/portfolio');
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toBeFocused();
    await expect(page.getByRole('banner').getByRole('link')).toHaveText('← Back to home');
  });

  test('when the card is clicked away from its name, then the Project Page opens too', async ({
    page,
  }) => {
    await page.goto('/');
    const card = page.locator('app-project-card').first();

    // The card link's overlay sits over the blurb, so a click there lands on the link. force skips
    // Playwright's check that the blurb itself receives the click; the mouse still hits the overlay.
    await card.getByText('This site:').click({ force: true });

    await expect(page).toHaveURL('/projects/portfolio');
  });

  test("when the card's GitHub button is clicked, then the repo opens in a new tab and home stays", async ({
    page,
    context,
  }) => {
    // Stop the new tab from reaching GitHub.
    await context.route('https://github.com/**', (route) => route.fulfill({ body: 'repo' }));
    await page.goto('/');
    const card = page.locator('app-project-card').first();

    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      card.getByRole('link', { name: 'View code on GitHub' }).click(),
    ]);

    expect(popup.url()).toBe('https://github.com/AmmaarZaki/portfolio_ammaar_zaki');
    await expect(page).toHaveURL('/');
  });

  test('given home scrolled to Projects, when the Project Page is opened and the top-left Back followed, then home is back at the same scroll position with the card focused', async ({
    page,
  }) => {
    await page.goto('/');
    const card = page.getByRole('link', { name: TITLE });
    await card.scrollIntoViewIfNeeded();
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBeGreaterThan(0);

    await card.click();
    await expect(page).toHaveURL('/projects/portfolio');
    await page.getByRole('banner').getByRole('link', { name: '← Back to home' }).click();

    await expect(page).toHaveURL('/');
    await expect(card).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollY);
  });

  for (const { width, shown, hidden } of [
    { width: 1280, shown: 'wide', hidden: 'narrow' },
    { width: 375, shown: 'narrow', hidden: 'wide' },
  ]) {
    test(`given a ${width} px viewport, then the diagram shows only its ${shown} drawing, named by the alt text`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/projects/portfolio');

      const figure = page.locator('[data-diagram] figure');
      await expect(figure.locator(`svg.${shown}`)).toBeVisible();
      await expect(figure.locator(`svg.${hidden}`)).toBeHidden();
      await expect(figure.getByRole('img')).toHaveAccessibleName(
        /^Visitors reach the site through Azure DNS/,
      );
      const box = await figure.locator(`svg.${shown}`).boundingBox();
      expect(box!.width).toBeLessThanOrEqual(shown === 'wide' ? 600 : 330);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    });
  }
});
