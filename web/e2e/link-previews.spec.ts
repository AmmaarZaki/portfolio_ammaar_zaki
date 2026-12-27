import { Browser, Page } from '@playwright/test';
import { expect, test } from './fixtures';

const pages = [
  {
    path: '/',
    url: 'https://ammaarzaki.com/',
    title: 'Ammaar Zaki · Software Engineer · .NET · Angular · Azure',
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
  {
    path: '/projects/whoorderwhatdemo',
    url: 'https://ammaarzaki.com/projects/whoorderwhatdemo',
    title: 'WhoOrderWhat · Ammaar Zaki',
    description:
      'How WhoOrderWhat turns direct messages into orders: Angular 21, .NET 10 and PostgreSQL, with Qwen3 reading each message, and how a public AI demo is kept private and affordable.',
  },
  {
    path: '/projects/chat-app',
    url: 'https://ammaarzaki.com/projects/chat-app',
    title: 'Python Chat App · Ammaar Zaki',
    description:
      'A real-time group chat built with Python, Flask and Socket.IO: every visitor gets a name and an avatar, and messages, joins and name changes reach everyone at once.',
  },
  {
    path: '/projects/image-classifier',
    url: 'https://ammaarzaki.com/projects/image-classifier',
    title: 'CNN Image Classifier · Ammaar Zaki',
    description:
      'A small convolutional neural network trained from scratch on CIFAR-10 with PyTorch, served as a Streamlit app: upload a photo and see how confident it is in each of ten classes.',
  },
  {
    path: '/projects/mern-auth',
    url: 'https://ammaarzaki.com/projects/mern-auth',
    title: 'MERN Authentication · Ammaar Zaki',
    description:
      'Authentication built on MongoDB, Express, React and Node: email verification, login with a JWT cookie, password reset, account deletion, reCAPTCHA and six transactional emails.',
  },
  {
    path: '/projects/mern-product-catalogue',
    url: 'https://ammaarzaki.com/projects/mern-product-catalogue',
    title: 'MERN Product Catalogue · Ammaar Zaki',
    description:
      'A create, read, update and delete app built on MongoDB, Express, React and Node: a REST API for products, with a Chakra UI front end that updates as you add, edit and delete them.',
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
    test(`given ${path}, then the prerendered HTML has its description, text-only preview card and apex canonical`, async ({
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
      await expect(meta(page, 'property', 'og:image')).toHaveCount(0);
      await expect(meta(page, 'name', 'twitter:card')).toHaveAttribute('content', 'summary');
      await expect(meta(page, 'name', 'twitter:title')).toHaveAttribute('content', title);
      await expect(meta(page, 'name', 'twitter:description')).toHaveAttribute(
        'content',
        description,
      );
      await expect(meta(page, 'name', 'twitter:image')).toHaveCount(0);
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

  test('given a visitor moves from a Case Study to the previous one, then the tags follow the page', async ({
    page,
  }) => {
    await page.goto('/case-studies/approval-portal');
    await page.getByRole('link', { name: /^Previous case study:/ }).click();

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

  test('given any page, then the tab shows the SVG favicon and no PNG icon a chat app could use as a preview', async ({
    page,
    request,
  }) => {
    await page.goto('/');

    await expect(page.locator('link[rel~="icon"]')).toHaveCount(1);
    await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
      'href',
      '/favicon.svg',
    );
    expect((await request.get('/favicon.svg')).status()).toBe(200);
    await expect(page.locator('link[rel^="apple-touch-icon"]')).toHaveCount(0);
    for (const path of [
      '/favicon.png',
      '/apple-touch-icon.png',
      '/preview-logo.png',
      '/favicon.ico',
    ]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
});
