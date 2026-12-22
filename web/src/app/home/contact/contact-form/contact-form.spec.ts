import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../shared/api-base-url';
import { ContactForm } from './contact-form';

describe('ContactForm', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    TestBed.configureTestingModule({
      providers: [{ provide: API_BASE_URL, useValue: 'https://api.example.test' }],
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  async function render() {
    const fixture = TestBed.createComponent(ContactForm);
    await fixture.whenStable();
    const form = fixture.nativeElement as HTMLElement;
    const field = <T extends HTMLElement = HTMLInputElement>(label: string) => {
      const match = [...form.querySelectorAll('label')].find((l) =>
        l.textContent?.trim().startsWith(label),
      );
      return document.getElementById(match!.htmlFor) as unknown as T;
    };
    const type = (label: string, value: string) => {
      const input = field(label);
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
    };
    const button = () => form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const send = async () => {
      form.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    const text = () => form.textContent ?? '';
    const status = () => form.querySelector('[role="status"]')?.textContent?.trim() ?? '';
    return { fixture, form, field, type, button, send, text, status };
  }

  async function fillValid(view: Awaited<ReturnType<typeof render>>) {
    view.type('Name', 'Jane Tan');
    view.type('Email', 'jane@example.com');
    view.type('Message', 'Hello there');
    await view.fixture.whenStable();
  }

  function respondWith(status: number) {
    fetchMock.mockResolvedValue(new Response(null, { status }));
  }

  it('given the form, then it has the four labelled fields with their length limits', async () => {
    const { field, button } = await render();

    expect(field('Name').maxLength).toBe(100);
    expect(field('Email').maxLength).toBe(254);
    expect(field('Email').type).toBe('email');
    expect(field('Company').maxLength).toBe(100);
    expect(field<HTMLTextAreaElement>('Message').maxLength).toBe(2000);
    expect(field<HTMLTextAreaElement>('Message').tagName).toBe('TEXTAREA');
    expect(button().textContent?.trim()).toBe('Send message');
  });

  it('given the honeypot, then it is a tab-skipped "website" input in an aria-hidden wrapper', async () => {
    const { form } = await render();

    const honeypot = form.querySelector<HTMLInputElement>('input[name="website"]')!;
    expect(honeypot.tabIndex).toBe(-1);
    expect(honeypot.getAttribute('autocomplete')).toBe('off');
    expect(honeypot.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('given an empty form, when Send is pressed, then each required field shows its message and nothing is sent', async () => {
    const view = await render();

    await view.send();

    expect(view.text()).toContain('Please enter your name.');
    expect(view.text()).toContain('Please enter a valid email address.');
    expect(view.text()).toContain('Please write a message.');
    expect(view.field('Name').getAttribute('aria-invalid')).toBe('true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('given an empty form, when Send is pressed, then focus moves to Name so a screen reader reads its error', async () => {
    const view = await render();

    await view.send();

    expect(document.activeElement).toBe(view.field('Name'));
    expect(view.field('Name').getAttribute('aria-describedby')).toBe('contact-name-error');
  });

  it('given only Name filled in, when Send is pressed, then focus moves to Email, the first field in error', async () => {
    const view = await render();
    view.type('Name', 'Jane Tan');
    await view.fixture.whenStable();

    await view.send();

    expect(document.activeElement).toBe(view.field('Email'));
  });

  it('given the form, then Name, Email and Message are marked required for screen readers and Company is not', async () => {
    const { field } = await render();

    expect(field('Name').getAttribute('aria-required')).toBe('true');
    expect(field('Email').getAttribute('aria-required')).toBe('true');
    expect(field('Message').getAttribute('aria-required')).toBe('true');
    expect(field('Company').getAttribute('aria-required')).toBeNull();
  });

  it('given a field left empty, when focus leaves it, then only its message appears', async () => {
    const view = await render();

    view.type('Name', '');
    await view.fixture.whenStable();

    expect(view.text()).toContain('Please enter your name.');
    expect(view.text()).not.toContain('Please write a message.');
  });

  it('given an invalid email, when focus leaves it, then the email message appears', async () => {
    const view = await render();

    view.type('Email', 'not-an-email');
    await view.fixture.whenStable();

    expect(view.text()).toContain('Please enter a valid email address.');
  });

  it('given a valid form, when Send is pressed, then it posts camelCase JSON to the contact endpoint', async () => {
    respondWith(200);
    const view = await render();
    await fillValid(view);
    view.type('Company', 'Acme');

    await view.send();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.example.test/api/contact');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual({
      name: 'Jane Tan',
      email: 'jane@example.com',
      company: 'Acme',
      message: 'Hello there',
      website: '',
    });
  });

  it('given a request in flight, then the button reads "Sending…" and is disabled', async () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    const view = await render();
    await fillValid(view);

    await view.send();

    expect(view.button().textContent?.trim()).toBe('Sending…');
    expect(view.button().disabled).toBe(true);
  });

  it('given the API answers 200, then the confirmation appears and the form is cleared', async () => {
    respondWith(200);
    const view = await render();
    await fillValid(view);

    await view.send();

    expect(view.status()).toBe("Thanks, your message has been sent. I'll reply by email soon.");
    expect(view.field('Name').value).toBe('');
    expect(view.button().disabled).toBe(false);
    expect(view.text()).not.toContain('Please enter your name.');
  });

  it('given the API answers 500, then the failure message appears and the typed text stays', async () => {
    respondWith(500);
    const view = await render();
    await fillValid(view);

    await view.send();

    expect(view.status()).toBe(
      "Sorry, your message couldn't be sent. Please try again, or message me on LinkedIn.",
    );
    expect(view.field('Name').value).toBe('Jane Tan');
    expect(view.field<HTMLTextAreaElement>('Message').value).toBe('Hello there');
    expect(view.button().disabled).toBe(false);
  });

  it('given the network fails, then the failure message appears and the typed text stays', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const view = await render();
    await fillValid(view);

    await view.send();

    expect(view.status()).toContain("Sorry, your message couldn't be sent.");
    expect(view.field('Email').value).toBe('jane@example.com');
  });

  it('given the API answers 429, then the rate-limited message appears and the typed text stays', async () => {
    respondWith(429);
    const view = await render();
    await fillValid(view);

    await view.send();

    expect(view.status()).toBe(
      "You've sent a few messages in a short time. Please try again later, or message me on LinkedIn.",
    );
    expect(view.field('Name').value).toBe('Jane Tan');
  });
});
