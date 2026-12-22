import { expect, test } from './fixtures';

test.describe('Back navigation', () => {
  // Scenario 3 (spec §5).
  test('given home scrolled to Experience, when a Case Study is opened and the top-left Back followed, then home is back at the same scroll position with the card focused', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('#experience').scrollIntoViewIfNeeded();
    const card = page.getByRole('link', { name: 'Enterprise work approval portal' });
    await card.scrollIntoViewIfNeeded();
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBeGreaterThan(0);

    await card.click();
    await expect(page).toHaveURL('/case-studies/approval-portal');
    await page.getByRole('banner').getByRole('link', { name: '← Back to home' }).click();

    await expect(page).toHaveURL('/');
    await expect(card).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollY);
  });

  test('given a Case Study opened from home and a Next followed, when the top-left Back is followed, then home is back at the same scroll position', async ({
    page,
  }) => {
    await page.goto('/');
    const card = page.getByRole('link', { name: 'Enterprise work approval portal' });
    await card.scrollIntoViewIfNeeded();
    const scrollY = await page.evaluate(() => window.scrollY);

    await card.click();
    await page.getByRole('link', { name: /^Next case study: SAFETY platform/ }).click();
    await expect(page).toHaveURL('/case-studies/safety');
    await page.getByRole('banner').getByRole('link', { name: '← Back to home' }).click();

    await expect(page).toHaveURL('/');
    await expect(card).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollY);
  });

  test('given a walk from the first Case Study to the last, when Back to home on the right of the pager is followed, then home is back at the same scroll position with the card focused', async ({
    page,
  }) => {
    await page.goto('/');
    const card = page.getByRole('link', { name: /^Course Builder/ });
    await card.scrollIntoViewIfNeeded();
    const scrollY = await page.evaluate(() => window.scrollY);

    await card.click();
    const pager = page.getByRole('navigation', { name: 'Case Studies' });
    await pager.getByRole('link', { name: /^Next case study: Enterprise/ }).click();
    await pager.getByRole('link', { name: /^Next case study: SAFETY platform/ }).click();
    await expect(page).toHaveURL('/case-studies/safety');
    await pager.getByRole('link', { name: 'Back to home →' }).click();

    await expect(page).toHaveURL('/');
    await expect(card).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollY);
  });

  test('given a Next was followed, when browser Back is pressed, then focus is on the Next link the visitor used, on screen', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Enterprise work approval portal' }).click();
    const pager = page.getByRole('navigation', { name: 'Case Studies' });
    const next = pager.getByRole('link', { name: /^Next case study: SAFETY platform/ });
    await next.click();
    await expect(page).toHaveURL('/case-studies/safety');

    await page.goBack();

    await expect(page).toHaveURL('/case-studies/approval-portal');
    await expect(next).toBeFocused();
    await expect(next).toBeInViewport();
  });

  test('given a direct arrival at a Case Study, when Back to home in the pager is followed, then home opens at Experience', async ({
    page,
  }) => {
    await page.goto('/case-studies/safety');
    await expect(page.getByRole('banner').getByRole('link')).toHaveAttribute(
      'href',
      '/#experience',
    );

    await page
      .getByRole('navigation', { name: 'Case Studies' })
      .getByRole('link', { name: 'Back to home →' })
      .click();

    await expect(page).toHaveURL('/#experience');
    await expect(page.locator('#experience')).toBeInViewport();
  });
});
