import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppShell } from '../../app';
import { routes } from '../../app.routes';

describe('Dock', () => {
  let page: HTMLElement;

  async function render(url: string) {
    // jsdom has no layout, so no scrollIntoView / scrollTo.
    HTMLElement.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn() as typeof window.scrollTo;
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(AppShell);
    page = fixture.nativeElement as HTMLElement;
    document.body.appendChild(page);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return fixture;
  }

  afterEach(() => page?.remove());

  const nav = () => page.querySelector<HTMLElement>('nav[aria-label="Sections"]');

  it('given the home page, then the Sections nav comes straight after the top bar', async () => {
    await render('/');

    expect(nav()).not.toBeNull();
    expect(page.querySelector('app-top-bar')?.nextElementSibling?.contains(nav())).toBe(true);
  });

  it('given a Case Study page, then the dock is shown', async () => {
    await render('/case-studies/approval-portal');

    expect(nav()).not.toBeNull();
  });

  it('given the 404 page, then there is no dock', async () => {
    await render('/no-such-page');

    expect(nav()).toBeNull();
  });

  const capsule = () => nav()!.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
  const links = () => [...nav()!.querySelectorAll<HTMLAnchorElement>('a')];

  it('given the home page, then the closed capsule names the current section and controls the six links', async () => {
    await render('/');

    expect(capsule().getAttribute('aria-expanded')).toBe('false');
    expect(capsule().textContent).toContain('About');
    const controlled = document.getElementById(capsule().getAttribute('aria-controls')!)!;
    expect([...controlled.querySelectorAll('a')].map((a) => a.textContent?.trim())).toEqual([
      'About',
      'Experience',
      'Projects',
      'Skills',
      'Education',
      'Contact',
    ]);
  });

  it('given the home page, then the links point at the sections and About is current', async () => {
    await render('/');

    expect(links().map((a) => a.getAttribute('href'))).toEqual([
      '#main-heading',
      '#experience',
      '#projects',
      '#skills',
      '#education',
      '#contact',
    ]);
    expect(
      links()
        .filter((a) => a.getAttribute('aria-current') === 'location')
        .map((a) => a.textContent?.trim()),
    ).toEqual(['About']);
  });

  it('given a Project Page, then the capsule reads "Project" and links go to the home page', async () => {
    await render('/projects/portfolio');

    expect(capsule().textContent).toContain('Project');
    expect(capsule().textContent).not.toContain('Case Study');
    expect(links()[2].getAttribute('href')).toBe('/#projects');
  });

  it('given a Case Study page, then the capsule reads "Case Study", links go to the home page and none is current', async () => {
    await render('/case-studies/approval-portal');

    expect(capsule().textContent).toContain('Case Study');
    expect(links().map((a) => a.getAttribute('href'))).toEqual([
      '/',
      '/#experience',
      '/#projects',
      '/#skills',
      '/#education',
      '/#contact',
    ]);
    expect(nav()!.querySelector('[aria-current]')).toBeNull();
  });

  const link = (label: string) => links().find((a) => a.textContent?.trim() === label)!;
  const isOpen = () => capsule().getAttribute('aria-expanded') === 'true';

  async function openByClick(fixture: Awaited<ReturnType<typeof render>>) {
    capsule().click();
    await fixture.whenStable();
  }

  it('when the capsule is clicked, then the dock opens and focuses the current link', async () => {
    const fixture = await render('/');

    await openByClick(fixture);

    expect(isOpen()).toBe(true);
    expect(document.activeElement).toBe(link('About'));
  });

  it('given the dock opened by a click, when Escape is pressed, then it closes and focus returns to the capsule', async () => {
    const fixture = await render('/');
    await openByClick(fixture);

    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(capsule());
  });

  it('given the dock opened by a click, when the visitor clicks outside it, then it closes', async () => {
    const fixture = await render('/');
    await openByClick(fixture);

    page.querySelector('main')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();

    expect(isOpen()).toBe(false);
  });

  it('given the dock opened by a click, when a click lands inside it, then it stays open', async () => {
    const fixture = await render('/');
    await openByClick(fixture);

    nav()!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();

    expect(isOpen()).toBe(true);
  });

  it('given the open dock, when focus tabs out of it, then it closes', async () => {
    const fixture = await render('/');
    await openByClick(fixture);

    const outside = page.querySelector<HTMLElement>('#main-heading')!;
    link('Contact').dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }),
    );
    await fixture.whenStable();

    expect(isOpen()).toBe(false);
  });

  it('given the home page, when a link is chosen, then its section heading is focused, the dock closes and the link is current', async () => {
    const fixture = await render('/');
    await openByClick(fixture);

    link('Projects').click();
    await fixture.whenStable();

    expect(document.activeElement?.id).toBe('projects');
    expect(isOpen()).toBe(false);
    expect(capsule().textContent).toContain('Projects');
    expect(link('Projects').getAttribute('aria-current')).toBe('location');
  });

  it('given the home page, when About is chosen, then the page goes to the top and the hero heading is focused', async () => {
    const fixture = await render('/');
    link('Skills').click();
    await fixture.whenStable();

    link('About').click();
    await fixture.whenStable();

    expect(window.scrollTo).toHaveBeenCalled();
    expect(document.activeElement?.tagName).toBe('H1');
    expect(capsule().textContent).toContain('About');
  });

  it('given a Case Study page, when a link is chosen, then the home page opens with that section heading focused', async () => {
    const fixture = await render('/case-studies/approval-portal');
    await openByClick(fixture);

    link('Education').click();
    await fixture.whenStable();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/#education');
    expect(document.activeElement?.id).toBe('education');
    expect(isOpen()).toBe(false);
  });

  it('given a Case Study page, when About is chosen, then the home page opens with the hero heading focused', async () => {
    const fixture = await render('/case-studies/approval-portal');

    link('About').click();
    await fixture.whenStable();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/');
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it('when keyboard focus reaches the closed capsule, then the dock opens and focus moves to the first link', async () => {
    const fixture = await render('/');

    capsule().focus();
    await fixture.whenStable();

    expect(isOpen()).toBe(true);
    expect(document.activeElement).toBe(link('About'));
  });
});
