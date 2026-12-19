import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppShell } from './app';
import { routes } from './app.routes';

describe('AppShell on the home page', () => {
  async function render() {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(AppShell);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('given the home page, then the first focusable element is the skip link', async () => {
    const page = await render();

    const firstFocusable = page.querySelector('a[href], button');
    expect(firstFocusable?.textContent?.trim()).toBe('Skip to content');
  });

  it('when the skip link is followed, then focus moves to the page heading', async () => {
    const page = await render();
    document.body.appendChild(page);
    // jsdom has no layout, so no scrollIntoView.
    HTMLElement.prototype.scrollIntoView = vi.fn();

    page.querySelector<HTMLAnchorElement>('a')!.click();

    expect(document.activeElement?.tagName).toBe('H1');
    page.remove();
  });

  it('given the home page, then the top bar shows the name and the theme button', async () => {
    const page = await render();

    const topBar = page.querySelector('header')!;
    expect(topBar.textContent).toContain('Ammaar Zaki');
    expect(topBar.querySelector('button[aria-pressed]')).not.toBeNull();
  });

  it('given the home page, then the hero shows the signed-off copy', async () => {
    const page = await render();

    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Ammaar Zaki');
    expect(page.querySelector('img')?.getAttribute('alt')).toBe('Headshot of Ammaar Zaki');
    expect(page.textContent).toContain('Software Engineer · .NET · Angular · Azure');
    expect(page.textContent).toContain('Relocating to Malaysia · Available from March 2027');
    expect(page.textContent).toContain(
      'Five years building enterprise web applications in .NET and Angular for UK companies, involved in every stage from planning through to release.',
    );
  });

  it('given the hero, then LinkedIn and GitHub are named icon-only links', async () => {
    const page = await render();

    const linkedIn = page.querySelector('a[href="https://www.linkedin.com/in/ammaar-zaki/"]');
    const gitHub = page.querySelector('a[href="https://github.com/AmmaarZaki"]');
    expect(linkedIn?.getAttribute('aria-label')).toBe('LinkedIn');
    expect(gitHub?.getAttribute('aria-label')).toBe('GitHub');
    expect(linkedIn?.textContent?.trim()).toBe('');
  });

  it('given the hero, then the CV link opens the Public CV PDF in a new tab', async () => {
    const page = await render();

    const cv = page.querySelector('a[href="/Ammaar_Zaki_CV.pdf"]');
    expect(cv?.textContent?.trim()).toBe('CV');
    expect(cv?.getAttribute('target')).toBe('_blank');
    expect(cv?.getAttribute('rel')).toBe('noopener');
  });

  it('given the hero, then LinkedIn, GitHub and CV come first and Get in touch comes after them', async () => {
    const page = await render();

    const names = [...page.querySelectorAll('app-hero .actions a')].map(
      (a) => a.getAttribute('aria-label') ?? a.textContent?.trim(),
    );
    expect(names).toEqual(['LinkedIn', 'GitHub', 'CV', 'Get in touch']);
  });
});
