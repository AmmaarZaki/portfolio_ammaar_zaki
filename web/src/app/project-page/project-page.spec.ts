import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppShell } from '../app';
import { routes } from '../app.routes';

describe('Project Page', () => {
  let fixture: ComponentFixture<AppShell>;

  async function open(url: string) {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    fixture = TestBed.createComponent(AppShell);
    const page = fixture.nativeElement as HTMLElement;
    document.body.appendChild(page);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return page;
  }

  const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

  afterEach(() => document.body.replaceChildren());

  it('given the portfolio, then the header shows the title, summary, chips and GitHub button, and no fact strip', async () => {
    const page = await open('/projects/portfolio');

    expect(text(page.querySelector('h1'))).toBe('Ammaar Zaki Portfolio');
    const header = page.querySelector('article header')!;
    expect(header.textContent).toContain("The site you're reading:");
    expect([...header.querySelectorAll('.chip')].map(text)).toEqual([
      '.NET 10',
      'Angular 21',
      'Docker',
      'Azure',
      'Bicep',
      'GitHub Actions',
    ]);
    const github = header.querySelector('app-github-link a')!;
    expect(github.getAttribute('href')).toBe('https://github.com/AmmaarZaki/portfolio_ammaar_zaki');
    expect(github.getAttribute('aria-label')).toBe('View code on GitHub');
    expect(github.getAttribute('target')).toBe('_blank');
    expect(github.getAttribute('rel')).toBe('noopener');
    expect(page.querySelector('app-fact-strip')).toBeNull();
  });

  it('given the portfolio, then the sections come in order, with the diagram first in Architecture, and no pager', async () => {
    const page = await open('/projects/portfolio');

    const headings = [...page.querySelectorAll('article h2')];
    expect(headings.map(text)).toEqual([
      'Why I built it',
      'Frontend',
      'Backend',
      'Architecture',
      'Hosting & delivery',
      'Trade-offs',
    ]);
    const architecture = headings.find((h) => text(h) === 'Architecture')!;
    expect(architecture.nextElementSibling?.matches('[data-diagram]')).toBe(true);
    expect(page.querySelectorAll('[data-diagram]')).toHaveLength(1);
    expect(text(page.querySelector('article code'))).toBe('main');
    expect(page.querySelector('.pager')).toBeNull();
  });

  it('given the portfolio, then the top bar shows "Back to home" and the tab title names the Project', async () => {
    const page = await open('/projects/portfolio');

    expect(text(page.querySelector('header a.back'))).toBe('← Back to home');
    expect(document.title).toBe('Ammaar Zaki Portfolio · Ammaar Zaki');
  });

  it('given an unknown Project Page, then the 404 page shows', async () => {
    const page = await open('/projects/nope');

    expect(text(page.querySelector('h1'))).toBe("This page doesn't exist.");
  });
});
