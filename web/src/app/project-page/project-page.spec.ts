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

  it('given the portfolio, then the header shows the title, summary, chips and GitHub button, with no Live Demo or fact strip', async () => {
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
    const repo = header.querySelector('app-github-link a')!;
    expect(repo.getAttribute('href')).toBe('https://github.com/AmmaarZaki/portfolio_ammaar_zaki');
    expect(repo.getAttribute('aria-label')).toBe('View code on GitHub');
    expect(repo.getAttribute('target')).toBe('_blank');
    expect(header.querySelectorAll('a')).toHaveLength(1);
    expect(header.querySelector('.note')).toBeNull();
    expect(page.querySelector('app-fact-strip')).toBeNull();
  });

  it('given the portfolio, then the sections come in order, with the diagram first in Architecture', async () => {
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
  });

  it('given the portfolio, then the top bar shows "Back to home" and the tab title names the Project', async () => {
    const page = await open('/projects/portfolio');

    expect(text(page.querySelector('header a.back'))).toBe('← Back to home');
    expect(document.title).toBe('Ammaar Zaki Portfolio · Ammaar Zaki');
  });

  it('given the Python Chat App, then the header has its GitHub button, Live Demo and wake note', async () => {
    const page = await open('/projects/chat-app');

    expect(text(page.querySelector('h1'))).toBe('Python Chat App');
    const header = page.querySelector('article header')!;
    expect([...header.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      'https://github.com/AmmaarZaki/python-chat-app',
      'https://python-chat-app-dlqp.onrender.com',
    ]);
    const demo = header.querySelector('a.btn')!;
    expect(text(demo)).toBe('Live demo ↗');
    expect(demo.getAttribute('target')).toBe('_blank');
    expect([...header.querySelectorAll('.note')].map(text)).toEqual([
      'Demo may take ~1 min to wake',
    ]);
    expect(page.querySelector('[data-diagram]')).toBeNull();
  });

  it('given MERN Authentication, then a second note under the Live Demo warns about real email and deletion', async () => {
    const page = await open('/projects/mern-auth');

    expect([...page.querySelectorAll('article header .note')].map(text)).toEqual([
      'Demo may take ~1 min to wake',
      'Sign-up emails your real address · accounts are deleted 13 to 26 minutes after you log in',
    ]);
  });

  it('given WhoOrderWhat, then it has its links, both demo notes, the diagram in Architecture and two lists', async () => {
    const page = await open('/projects/whoorderwhatdemo');

    expect(text(page.querySelector('h1'))).toBe('WhoOrderWhat');
    const header = page.querySelector('article header')!;
    expect([...header.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      'https://github.com/AmmaarZaki/WhoOrderWhatDemo',
      'https://whoorderwhatdemo.ammaarzaki.com',
    ]);
    expect([...header.querySelectorAll('.note')].map(text)).toEqual([
      'Demo may take ~1 min to wake',
      "10 AI extractions a day · don't paste real personal data · your data is deleted after 24 idle hours",
    ]);
    const headings = [...page.querySelectorAll('article h2')];
    expect(headings.map(text)).toEqual([
      'Why I built it',
      'What it does',
      'How it works',
      'Architecture',
      'Keeping a public AI demo safe',
      'Hosting',
      "What I'd do differently",
    ]);
    const architecture = headings.find((h) => text(h) === 'Architecture')!;
    expect(architecture.nextElementSibling?.querySelector('app-whoorderwhat-diagram')).toBeTruthy();
    expect(page.querySelectorAll('article ul.points')).toHaveLength(2);
  });

  for (const slug of ['chat-app', 'image-classifier', 'mern-auth', 'mern-product-catalogue']) {
    it(`given /projects/${slug}, then its sections run from "Why I built it" to "What I'd do differently", ending in a list`, async () => {
      const page = await open(`/projects/${slug}`);

      expect([...page.querySelectorAll('article h2')].map(text)).toEqual([
        'Why I built it',
        'What it does',
        'How it works',
        'Hosting',
        "What I'd do differently",
      ]);
      const points = page.querySelectorAll('article ul.points li');
      expect(points.length).toBeGreaterThan(0);
      expect(points[0].querySelector('strong')).not.toBeNull();
    });
  }

  it('given the portfolio, then the pager has Back to home on the left and Next to WhoOrderWhat', async () => {
    const page = await open('/projects/portfolio');

    const pager = page.querySelector('nav.pager')!;
    expect(pager.getAttribute('aria-label')).toBe('Projects');
    const links = [...pager.querySelectorAll('a')];
    expect(links.map(text)).toEqual(['← Back to home', 'Next →']);
    expect(links[0].getAttribute('href')).toBe('/#projects');
    expect(links[1].getAttribute('href')).toBe('/projects/whoorderwhatdemo');
    expect(links[1].getAttribute('aria-label')).toBe('Next project: WhoOrderWhat');
  });

  it('given a page in the middle, then the pager has Previous on the left and Next on the right, named for their pages', async () => {
    const page = await open('/projects/image-classifier');

    const links = [...page.querySelectorAll('nav.pager a')];
    expect(links.map(text)).toEqual(['← Previous', 'Next →']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/projects/chat-app',
      '/projects/mern-auth',
    ]);
    expect(links.map((a) => a.getAttribute('aria-label'))).toEqual([
      'Previous project: Python Chat App',
      'Next project: MERN Authentication',
    ]);
  });

  it('given the last page, then the pager has Previous on the left and Back to home on the right', async () => {
    const page = await open('/projects/mern-product-catalogue');

    const links = [...page.querySelectorAll('nav.pager a')];
    expect(links.map(text)).toEqual(['← Previous', 'Back to home →']);
    expect(links[1].getAttribute('href')).toBe('/#projects');
    expect(links[0].getAttribute('aria-label')).toBe('Previous project: MERN Authentication');
  });

  it('when Next is followed, then the next Project Page opens with its heading focused', async () => {
    const page = await open('/projects/portfolio');

    page
      .querySelector<HTMLAnchorElement>('nav.pager a[href="/projects/whoorderwhatdemo"]')!
      .click();
    await fixture.whenStable();

    expect(text(page.querySelector('h1'))).toBe('WhoOrderWhat');
    expect(document.activeElement).toBe(page.querySelector('h1'));
    expect(document.title).toBe('WhoOrderWhat · Ammaar Zaki');
  });

  it('given an unknown Project Page, then the 404 page shows', async () => {
    const page = await open('/projects/nope');

    expect(text(page.querySelector('h1'))).toBe("This page doesn't exist.");
  });
});
