import { expect, test } from './fixtures';

test.describe('Static hosting', () => {
  test('given the home page, when it is served, then the security headers are set', async ({
    request,
  }) => {
    const response = await request.get('/');
    const headers = response.headers();

    expect(headers['content-security-policy']).toBe(
      "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self' https://api.ammaarzaki.com; upgrade-insecure-requests",
    );
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toBe(
      'camera=(), microphone=(), geolocation=(), payment=()',
    );
    expect(headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');
  });
});

test.describe('Caching', () => {
  test('given a hashed script and stylesheet, then they are cached for a year as immutable', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    const script = await page.locator('script[src]').first().getAttribute('src');
    const stylesheet = await page.locator('link[rel="stylesheet"]').first().getAttribute('href');

    for (const asset of [script, stylesheet]) {
      const response = await request.get(`/${asset}`);
      expect(response.status()).toBe(200);
      expect(response.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
    }
  });

  test('given an HTML page, then it must be revalidated', async ({ request }) => {
    const response = await request.get('/');

    expect(response.headers()['cache-control']).toBe('no-cache');
  });

  test('given the Public CV, then it is served as a PDF that must be revalidated', async ({
    request,
  }) => {
    const response = await request.get('/Ammaar_Zaki_CV.pdf');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/pdf');
    expect(response.headers()['cache-control']).toBe('no-cache');
  });
});

test.describe('Script policy', () => {
  for (const path of ['/', '/no-such-page']) {
    test(`given ${path}, then the page carries a hash-based script CSP and runs without violations`, async ({
      page,
    }) => {
      await page.goto(path);

      const policy = await page
        .locator('meta[http-equiv="Content-Security-Policy"]')
        .getAttribute('content');
      expect(policy).toMatch(/script-src [^;]*'sha256-/);
      // Hydration has run: the theme button responds.
      await page.getByRole('button', { name: 'Dark theme' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });
  }

  test('given an inline script that is not hashed, when it runs, then the CSP guard fails the test', async ({
    page,
  }) => {
    // The automatic CSP guard (e2e/fixtures.ts) must fail this test.
    test.fail();
    await page.goto('/');

    await page.evaluate(() => {
      const script = document.createElement('script');
      script.textContent = 'window.__injected = true';
      document.body.append(script);
    });
    await page.waitForTimeout(200);
  });
});
