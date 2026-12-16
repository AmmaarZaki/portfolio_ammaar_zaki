import { expect, test } from './fixtures';

test.describe('Not found page', () => {
  test('given an unknown URL, when it is requested, then the 404 page is served with status 404', async ({
    page,
  }) => {
    const response = await page.goto('/no-such-page');

    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle('Page not found · Ammaar Zaki');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page doesn't exist.");
  });

  test('given the 404 page, then it offers a 44 px "Back to home" link to the top of home', async ({
    page,
  }) => {
    await page.goto('/no-such-page');

    const back = page.getByRole('link', { name: '← Back to home' });
    await expect(back).toHaveAttribute('href', '/');
    const box = await back.boundingBox();
    expect(box?.height).toBe(44);

    await back.click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ammaar Zaki');
  });

  test('given the 404 page, then it is kept out of search and has no link preview or canonical', async ({
    page,
  }) => {
    await page.goto('/no-such-page');

    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('meta[property^="og:"]')).toHaveCount(0);
    await expect(page.locator('meta[name^="twitter:"]')).toHaveCount(0);
  });

  test('given the 404 page, then it shows the top bar and no dock', async ({ page }) => {
    await page.goto('/no-such-page');

    await expect(page.getByRole('banner')).toContainText('Ammaar Zaki');
    await expect(page.getByRole('button', { name: 'Dark theme' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Sections' })).toHaveCount(0);
  });

  test('given a URL with a trailing slash, then it redirects to the URL without one', async ({
    request,
  }) => {
    const response = await request.get('/404/', { maxRedirects: 0 });

    expect(response.status()).toBe(301);
    expect(response.headers()['location']).toMatch(/\/404$/);
  });
});
