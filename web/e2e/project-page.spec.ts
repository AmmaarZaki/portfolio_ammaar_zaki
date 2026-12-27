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

  for (const [slug, title] of [
    ['whoorderwhatdemo', 'WhoOrderWhat'],
    ['chat-app', 'Python Chat App'],
    ['image-classifier', 'CNN Image Classifier'],
    ['mern-auth', 'MERN Authentication'],
    ['mern-product-catalogue', 'MERN Product Catalogue'],
  ]) {
    test(`given /projects/${slug}, then it is prerendered and served with status 200`, async ({
      request,
    }) => {
      const raw = await request.get(`/projects/${slug}`);
      expect(raw.status()).toBe(200);
      expect(raw.headers()['cache-control']).toBe('no-cache');
      expect(await raw.text()).toContain(`>${title}</h1>`);
    });
  }

  test('when a MERN card is clicked on home, then its Project Page opens with its Live Demo in the header', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('link', { name: 'MERN Authentication' }).click();

    await expect(page).toHaveURL('/projects/mern-auth');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    const header = page.locator('article header');
    await expect(header.getByRole('link', { name: 'View code on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/AmmaarZaki/mern-web-auth',
    );
    await expect(header.getByRole('link', { name: 'Live demo ↗' })).toHaveAttribute(
      'href',
      'https://mern-web-auth.onrender.com',
    );
  });

  test('given a Project Page reached through Next, when browser Back is pressed, then the previous page has its Next link focused', async ({
    page,
  }) => {
    await page.goto('/projects/portfolio');
    const pager = page.getByRole('navigation', { name: 'Projects' });

    await pager.getByRole('link', { name: 'Next project: WhoOrderWhat' }).click();
    await expect(page).toHaveURL('/projects/whoorderwhatdemo');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await page.goBack();

    await expect(page).toHaveURL('/projects/portfolio');
    await expect(pager.getByRole('link', { name: 'Next project: WhoOrderWhat' })).toBeFocused();
  });

  test('given a Project Page opened from home and two more through the pager, when the top-left Back is followed, then home is back with the first card focused', async ({
    page,
  }) => {
    await page.goto('/');
    const card = page.getByRole('link', { name: TITLE });
    await card.scrollIntoViewIfNeeded();
    const scrollY = await page.evaluate(() => window.scrollY);

    await card.click();
    const pager = page.getByRole('navigation', { name: 'Projects' });
    await pager.getByRole('link', { name: 'Next project: WhoOrderWhat' }).click();
    await pager.getByRole('link', { name: 'Next project: Python Chat App' }).click();
    await expect(page).toHaveURL('/projects/chat-app');
    await page.getByRole('banner').getByRole('link', { name: '← Back to home' }).click();

    await expect(page).toHaveURL('/');
    await expect(card).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollY);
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

  for (const { slug, alt, width, shown, hidden } of [
    { slug: 'portfolio', alt: /^Visitors reach the site through Azure DNS/ },
    { slug: 'whoorderwhatdemo', alt: /^The visitor's browser talks to one container/ },
  ].flatMap((page) => [
    { ...page, width: 1280, shown: 'wide', hidden: 'narrow' },
    { ...page, width: 375, shown: 'narrow', hidden: 'wide' },
  ])) {
    test(`given /projects/${slug} in a ${width} px viewport, then the diagram shows only its ${shown} drawing, named by the alt text`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/projects/${slug}`);

      const figure = page.locator('[data-diagram] figure');
      await expect(figure.locator(`svg.${shown}`)).toBeVisible();
      await expect(figure.locator(`svg.${hidden}`)).toBeHidden();
      await expect(figure.getByRole('img')).toHaveAccessibleName(alt);
      const box = await figure.locator(`svg.${shown}`).boundingBox();
      expect(box!.width).toBeLessThanOrEqual(shown === 'wide' ? 600 : 330);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    });
  }
});
