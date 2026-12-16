import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** The production build posts to the real API host; every call is intercepted, so no email is sent. */
const CONTACT_API = 'https://api.ammaarzaki.com/api/contact';

async function answerContactCalls(page: Page, status: number) {
  const bodies: unknown[] = [];
  await page.route(CONTACT_API, async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': new URL(page.url()).origin,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ status, headers });
  });
  return bodies;
}

async function fillAndSend(page: Page) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Get in touch' }).click();
  await expect(page.getByRole('heading', { name: 'Contact' })).toBeFocused();

  await page.getByLabel('Name').fill('Jane Tan');
  await page.getByLabel('Email').fill('jane@example.com');
  await page.getByLabel('Message').fill('Hello from the browser test');
  await page.getByRole('button', { name: 'Send message' }).click();
}

test.describe('Contact form', () => {
  test('given the API accepts the message, when the form is sent, then the confirmation appears', async ({
    page,
  }) => {
    const bodies = await answerContactCalls(page, 200);

    await fillAndSend(page);

    await expect(page.getByRole('status')).toHaveText(
      "Thanks, your message has been sent. I'll reply by email soon.",
    );
    expect(bodies).toEqual([
      {
        name: 'Jane Tan',
        email: 'jane@example.com',
        company: '',
        message: 'Hello from the browser test',
        website: '',
      },
    ]);
  });

  test('given the API fails with 500, when the form is sent, then the error appears and the typed text is kept', async ({
    page,
  }) => {
    await answerContactCalls(page, 500);

    await fillAndSend(page);

    await expect(page.getByRole('status')).toHaveText(
      "Sorry, your message couldn't be sent. Please try again, or message me on LinkedIn.",
    );
    await expect(page.getByLabel('Name')).toHaveValue('Jane Tan');
    await expect(page.getByLabel('Email')).toHaveValue('jane@example.com');
    await expect(page.getByLabel('Message')).toHaveValue('Hello from the browser test');
    await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`given the form with its error messages in the ${theme} theme, then axe finds no violations`, async ({
      page,
    }) => {
      await page.goto('/');
      if (theme === 'light') await page.getByRole('button', { name: 'Dark theme' }).click();
      await page.getByRole('button', { name: 'Send message' }).click();
      await expect(page.getByText('Please enter your name.')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .include('app-contact')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }
});
