import { expect, test } from './fixtures';

const caseStudies = [
  { slug: 'course-builder', title: 'Course Builder: Customisable Virtual Lab Training Platform' },
  { slug: 'approval-portal', title: 'Enterprise work approval portal' },
  { slug: 'safety', title: 'SAFETY platform: where I learned to structure a codebase' },
];

test.describe('Case Study pages', () => {
  for (const { slug, title } of caseStudies) {
    test(`given /case-studies/${slug}, then it is prerendered and served with status 200`, async ({
      page,
      request,
    }) => {
      const raw = await request.get(`/case-studies/${slug}`);
      expect(raw.status()).toBe(200);
      expect(raw.headers()['cache-control']).toBe('no-cache');
      // Prerendered: the heading is in the HTML before any script runs.
      expect(await raw.text()).toContain(`>${title}</h1>`);

      await page.goto(`/case-studies/${slug}`);
      await expect(page).toHaveTitle(`${title} · Ammaar Zaki`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    });
  }

  test('given an unknown slug, then the 404 page is served with status 404', async ({ page }) => {
    const response = await page.goto('/case-studies/nope');

    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle('Page not found · Ammaar Zaki');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page doesn't exist.");
  });

  test('when a Case Study card is clicked on home, then that Case Study opens with its heading focused', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('link', { name: 'Enterprise work approval portal' }).click();

    await expect(page).toHaveURL('/case-studies/approval-portal');
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toHaveText('Enterprise work approval portal');
    await expect(heading).toBeFocused();
    await expect(page.getByRole('banner').getByRole('link')).toHaveText('← Back to home');
  });

  test('when Previous is followed from the last Case Study, then the one before opens at the top with its heading focused', async ({
    page,
  }) => {
    await page.goto('/case-studies/safety');

    await page.getByRole('link', { name: `Previous case study: ${caseStudies[1].title}` }).click();

    await expect(page).toHaveURL('/case-studies/approval-portal');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  for (const { width, shown, hidden } of [
    { width: 1280, shown: 'wide', hidden: 'narrow' },
    { width: 500, shown: 'narrow', hidden: 'wide' },
    { width: 375, shown: 'narrow', hidden: 'wide' },
    { width: 360, shown: 'narrow', hidden: 'wide' },
  ]) {
    test(`given a ${width} px viewport, then the diagram shows only its ${shown} drawing, named by the alt text`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/case-studies/approval-portal');

      const figure = page.locator('[data-diagram] figure');
      await expect(figure.locator(`svg.${shown}`)).toBeVisible();
      await expect(figure.locator(`svg.${hidden}`)).toBeHidden();
      await expect(figure.getByRole('img')).toHaveAccessibleName(
        /^The Angular 16 frontend calls a .NET 9 API\./,
      );
      const box = await figure.locator(`svg.${shown}`).boundingBox();
      // Never scaled up past its natural width, and never wider than the page.
      expect(box!.width).toBeLessThanOrEqual(shown === 'wide' ? 600 : 330);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    });
  }
});
