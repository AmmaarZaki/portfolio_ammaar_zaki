import { Browser, Page } from '@playwright/test';
import { expect, test } from './fixtures';

const IMAGE = 'https://ammaarzaki.com/og-image.png';

const pages = [
  {
    path: '/',
    url: 'https://ammaarzaki.com/',
    title: 'Ammaar Zaki · Software Engineer',
    description:
      'Software engineer with five years building enterprise .NET and Angular web applications in the UK. Relocating to Malaysia, available from March 2027.',
  },
  {
    path: '/case-studies/course-builder',
    url: 'https://ammaarzaki.com/case-studies/course-builder',
    title: 'Course Builder: Customisable Virtual Lab Training Platform · Ammaar Zaki',
    description:
      "Training providers needed a way to build complete hands-on lab courses (virtual machines, step-by-step guides and quizzes) without help from GoDeploy's lab specialists.",
  },
  {
    path: '/case-studies/approval-portal',
    url: 'https://ammaarzaki.com/case-studies/approval-portal',
    title: 'Enterprise work approval portal · Ammaar Zaki',
    description:
      'Approving a piece of work meant weeks of back-and-forth between several organisations, with records kept on paper or scattered across emails and spreadsheets.',
  },
  {
    path: '/case-studies/safety',
    url: 'https://ammaarzaki.com/case-studies/safety',
    title: 'SAFETY platform: where I learned to structure a codebase · Ammaar Zaki',
    description:
      'Staff struggled to find company information that was spread across different places and had to be handled in line with GDPR.',
  },
  {
    path: '/projects/portfolio',
    url: 'https://ammaarzaki.com/projects/portfolio',
    title: 'Ammaar Zaki Portfolio · Ammaar Zaki',
    description:
      'How ammaarzaki.com is built: Angular 21 on Azure Static Web Apps, a .NET 10 API in Docker on Azure Container Apps, email through Azure Communication Services, and GitHub Actions deploys signed in with OIDC.',
  },
];

/** Link-preview crawlers don't run scripts, so the tags must be in the prerendered HTML. */
async function openWithoutScripts(browser: Browser, path: string): Promise<Page> {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(path);
  return page;
}

function meta(page: Page, attribute: 'name' | 'property', key: string) {
  return page.locator(`meta[${attribute}="${key}"]`);
}

test.describe('Link previews and SEO', () => {
  for (const { path, url, title, description } of pages) {
    test(`given ${path}, then the prerendered HTML has its description, preview card and apex canonical`, async ({
      browser,
    }) => {
      const page = await openWithoutScripts(browser, path);

      await expect(page).toHaveTitle(title);
      await expect(meta(page, 'name', 'description')).toHaveAttribute('content', description);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
      await expect(meta(page, 'property', 'og:type')).toHaveAttribute('content', 'website');
      await expect(meta(page, 'property', 'og:url')).toHaveAttribute('content', url);
      await expect(meta(page, 'property', 'og:title')).toHaveAttribute('content', title);
      await expect(meta(page, 'property', 'og:description')).toHaveAttribute(
        'content',
        description,
      );
      await expect(meta(page, 'property', 'og:image')).toHaveAttribute('content', IMAGE);
      await expect(meta(page, 'name', 'twitter:card')).toHaveAttribute(
        'content',
        'summary_large_image',
      );
      await expect(meta(page, 'name', 'twitter:title')).toHaveAttribute('content', title);
      await expect(meta(page, 'name', 'twitter:description')).toHaveAttribute(
        'content',
        description,
      );
      await expect(meta(page, 'name', 'twitter:image')).toHaveAttribute('content', IMAGE);
      await expect(meta(page, 'name', 'robots')).toHaveCount(0);
      await page.context().close();
    });
  }

  test('given the prerendered 404 page, then it has noindex and no description, preview or canonical', async ({
    browser,
  }) => {
    const page = await openWithoutScripts(browser, '/no-such-page');

    await expect(meta(page, 'name', 'robots')).toHaveAttribute('content', 'noindex');
    await expect(meta(page, 'name', 'description')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('meta[property^="og:"]')).toHaveCount(0);
    await expect(page.locator('meta[name^="twitter:"]')).toHaveCount(0);
    await page.context().close();
  });

  test('given a visitor moves from a Case Study to the next one, then the tags follow the page', async ({
    page,
  }) => {
    await page.goto('/case-studies/safety');
    await page.getByRole('link', { name: /^Next:/ }).click();

    await expect(page).toHaveURL('/case-studies/course-builder');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', pages[1].url);
    await expect(meta(page, 'name', 'description')).toHaveAttribute(
      'content',
      pages[1].description,
    );
  });

  test('given a visitor goes from home to a Case Study and back, then each page has one canonical, its own', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: pages[1].title.replace(' · Ammaar Zaki', '') }).click();

    await expect(page).toHaveURL('/case-studies/course-builder');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', pages[1].url);

    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', pages[0].url);
  });

  test('given robots.txt, then it allows everything and points to the sitemap', async ({
    request,
  }) => {
    const response = await request.get('/robots.txt');

    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toMatch(/^User-agent: \*$/m);
    expect(body).toMatch(/^Allow: \/$/m);
    expect(body).toMatch(/^Sitemap: https:\/\/ammaarzaki\.com\/sitemap\.xml$/m);
  });

  test('given sitemap.xml, then it is served as XML', async ({ request }) => {
    const response = await request.get('/sitemap.xml');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/xml/);
  });

  test('given any page, then the tab shows the AZ favicon with PNG fallbacks', async ({
    page,
    request,
  }) => {
    await page.goto('/');

    const icons = [
      { selector: 'link[rel="icon"][type="image/svg+xml"]', href: '/favicon.svg' },
      { selector: 'link[rel="icon"][type="image/png"]', href: '/favicon.png' },
      { selector: 'link[rel="apple-touch-icon"]', href: '/apple-touch-icon.png' },
    ];
    for (const { selector, href } of icons) {
      await expect(page.locator(selector)).toHaveAttribute('href', href);
      expect((await request.get(href)).status()).toBe(200);
    }
    expect((await request.get('/og-image.png')).status()).toBe(200);
    expect((await request.get('/favicon.ico')).status()).toBe(404);
  });
});
