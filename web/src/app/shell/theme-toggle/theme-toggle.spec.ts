import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ThemeToggle } from './theme-toggle';

/** An in-memory Storage, so the test can see any write (Node 25+ leaves the real ones undefined). */
function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

describe('ThemeToggle', () => {
  let local: Storage;
  let session: Storage;

  beforeEach(() => {
    local = fakeStorage();
    session = fakeStorage();
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('data-theme');
  });

  async function render() {
    const fixture = TestBed.createComponent(ThemeToggle);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    return { fixture, button };
  }

  async function click(fixture: ComponentFixture<ThemeToggle>, button: HTMLElement) {
    button.click();
    await fixture.whenStable();
  }

  it('given a fresh visit, then the page is dark and the button is a pressed "Dark theme" toggle', async () => {
    const { button } = await render();

    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.textContent?.trim()).toBe('Dark theme');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });

  it('given dark, when the button is clicked, then the page turns light and the button is not pressed', async () => {
    const { fixture, button } = await render();

    await click(fixture, button);

    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('given light, when the button is clicked again, then the page is dark again', async () => {
    const { fixture, button } = await render();

    await click(fixture, button);
    await click(fixture, button);

    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });

  it('when the theme is toggled, then nothing is saved to storage or cookies', async () => {
    const { fixture, button } = await render();

    await click(fixture, button);

    expect(local.length).toBe(0);
    expect(session.length).toBe(0);
    expect(document.cookie).toBe('');
  });

  it('given the page was switched to light, when a second toggle appears (another page), then it shows light too', async () => {
    const first = await render();
    await click(first.fixture, first.button);

    const second = await render();

    expect(second.button.getAttribute('aria-pressed')).toBe('false');
  });
});
