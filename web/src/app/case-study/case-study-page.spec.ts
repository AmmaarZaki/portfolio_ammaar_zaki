import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppShell } from '../app';
import { routes } from '../app.routes';
import { CaseStudySlug } from '../content/case-studies';
import { getCaseStudy } from '../content/case-study-bodies';
import { EMPLOYERS } from '../content/experience';

describe('Case Study page', () => {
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

  it('given the approval portal, then the header shows the title, summary, fact strip and chips', async () => {
    const page = await open('/case-studies/approval-portal');

    expect(text(page.querySelector('h1'))).toBe('Enterprise work approval portal');
    const header = page.querySelector('article header')!;
    expect(header.textContent).toContain(
      'A role-based portal that replaced paper and scattered records, cutting approval times from weeks to days.',
    );
    expect([...header.querySelectorAll('.facts > *')].map(text)).toEqual([
      'George Willcox Granite Ltd',
      'Full Stack Software Developer',
      'May 2023 – Nov 2025',
      'Team of 3: lead, senior engineer, me',
    ]);
    expect([...header.querySelectorAll('.chip')].map(text)).toEqual([
      'Angular 16',
      'Bootstrap',
      'Kendo UI',
      '.NET 9',
      'SQL Server',
      'SSMS',
      'MongoDB',
      'APIM',
      'Azure Service Bus',
      'Azure Functions',
    ]);
  });

  it('given the approval portal, then the body sections come in order, with the diagram slot first in Architecture', async () => {
    const page = await open('/case-studies/approval-portal');

    expect([...page.querySelectorAll('article h2')].map(text)).toEqual([
      'Problem',
      'What I did',
      'Architecture',
      'What was hard',
      'Outcome',
    ]);
    const architecture = [...page.querySelectorAll('article h2')].find(
      (h) => text(h) === 'Architecture',
    )!;
    expect(architecture.nextElementSibling?.matches('[data-diagram]')).toBe(true);
    expect(text(page.querySelector('article'))).toContain(
      'Approval times dropped from weeks to days.',
    );
  });

  it.each(
    EMPLOYERS.flatMap((employer) =>
      employer.roles.flatMap((role) => (role.caseStudy ? [{ employer, role }] : [])),
    ),
  )(
    "given the Role $role.title, then its Case Study fact strip starts with that Role's employer, title and dates",
    async ({ employer, role }) => {
      const page = await open(`/case-studies/${role.caseStudy}`);

      const facts = [...page.querySelectorAll('article header .facts > *')].map(text);
      expect(facts.slice(0, 3)).toEqual([employer.name, role.title, role.dates]);
    },
  );

  it.each([
    {
      position: 'first',
      slug: 'course-builder',
      links: [
        ['← Back to home', '/#experience', null],
        [
          'Next →',
          '/case-studies/approval-portal',
          'Next case study: Enterprise work approval portal',
        ],
      ],
    },
    {
      position: 'middle',
      slug: 'approval-portal',
      links: [
        [
          '← Previous',
          '/case-studies/course-builder',
          'Previous case study: Course Builder: Customisable Virtual Lab Training Platform',
        ],
        [
          'Next →',
          '/case-studies/safety',
          'Next case study: SAFETY platform: where I learned to structure a codebase',
        ],
      ],
    },
    {
      position: 'last',
      slug: 'safety',
      links: [
        [
          '← Previous',
          '/case-studies/approval-portal',
          'Previous case study: Enterprise work approval portal',
        ],
        ['Back to home →', '/#experience', null],
      ],
    },
  ])(
    'given the $position Case Study, then the pager has the links for that position',
    async ({ slug, links }) => {
      const page = await open(`/case-studies/${slug}`);

      const pager = page.querySelector('nav.pager')!;
      expect(pager.getAttribute('aria-label')).toBe('Case Studies');
      expect(
        [...pager.querySelectorAll('a')].map((a) => [
          text(a),
          a.getAttribute('href'),
          a.getAttribute('aria-label'),
        ]),
      ).toEqual(links);
    },
  );

  it('given the Course Builder, then PublishCourse in "What I did" is shown as code', async () => {
    const page = await open('/case-studies/course-builder');

    const code = [...page.querySelectorAll('article p code')];
    expect(code.map(text)).toEqual(['PublishCourse']);
    expect(text(code[0].parentElement)).toContain(
      'from controller through service to repository, such as the PublishCourse endpoint, and covered them with unit tests.',
    );
  });

  it('given SAFETY, which has no "What was hard", then that section is left out', async () => {
    const page = await open('/case-studies/safety');

    expect([...page.querySelectorAll('article h2')].map(text)).toEqual([
      'Problem',
      'What I did',
      'Architecture',
      'Outcome',
    ]);
  });

  it('given an unknown slug, then the 404 page is shown', async () => {
    const page = await open('/case-studies/nope');

    expect(text(page.querySelector('h1'))).toBe("This page doesn't exist.");
    expect(page.querySelector('app-case-study-page')).toBeNull();
  });

  it('given a Case Study, then the page title is "<title> · Ammaar Zaki"', async () => {
    await open('/case-studies/course-builder');

    expect(document.title).toBe(
      'Course Builder: Customisable Virtual Lab Training Platform · Ammaar Zaki',
    );
  });

  it('given a Case Study, then the top bar shows "Back to home" and the theme button, not the name', async () => {
    const page = await open('/case-studies/safety');

    const topBar = page.querySelector('header.top-bar')!;
    const back = topBar.querySelector('a');
    expect(text(back)).toBe('← Back to home');
    // A direct arrival: Back goes to home at Experience (spec §3.4).
    expect(back?.getAttribute('href')).toBe('/#experience');
    expect(topBar.querySelector('button[aria-pressed]')).not.toBeNull();
    expect(topBar.textContent).not.toContain('Ammaar Zaki');
  });

  it('given the home page, then the top bar still shows the name', async () => {
    const page = await open('/');

    const topBar = page.querySelector('header.top-bar')!;
    expect(topBar.textContent).toContain('Ammaar Zaki');
    expect(topBar.querySelector('a')).toBeNull();
  });

  it('when "Next" is followed, then the next Case Study opens with its heading focused', async () => {
    const page = await open('/case-studies/course-builder');
    HTMLElement.prototype.scrollIntoView = vi.fn();

    [...page.querySelectorAll('a')].find((a) => text(a) === 'Next →')!.click();
    await fixture.whenStable();

    expect(text(page.querySelector('h1'))).toBe('Enterprise work approval portal');
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });
  it.each([
    [
      'course-builder',
      [
        'Course',
        'Lab',
        'VM type · CPU · RAM · storage',
        'Lab guide',
        'one active at a time',
        'Lab guide pages',
        'Quiz',
        'one or more',
      ],
    ],
    [
      'approval-portal',
      [
        'Angular 16 frontend',
        '.NET 9 API',
        'SQL Server',
        'Azure API Management',
        'MongoDB microservice',
        'Azure Service Bus',
        'document edited or approved',
        'Azure Functions',
        'Email to stakeholders',
      ],
    ],
    [
      'safety',
      [
        'Angular frontend',
        'Controllers',
        'HTTP',
        'Services',
        'business rules',
        'Repositories',
        'data access',
        'SQL Server',
      ],
    ],
  ])(
    'given %s, then Architecture shows a wide and a narrow drawing of its boxes, labelled by the alt text',
    async (slug, labels) => {
      const page = await open(`/case-studies/${slug}`);

      const architecture = [...page.querySelectorAll('article h2')].find(
        (h) => text(h) === 'Architecture',
      )!;
      const figure = architecture.nextElementSibling?.querySelector('figure');
      expect(figure).toBeTruthy();
      const caption = figure!.querySelector('figcaption')!;
      expect(caption.classList).toContain('visually-hidden');
      expect(text(caption)).toBe(getCaseStudy(slug as CaseStudySlug).diagramAlt);
      expect(caption.id).toBeTruthy();

      const drawings = [...figure!.querySelectorAll('svg[role="img"]')];
      expect(drawings.map((svg) => svg.getAttribute('viewBox')?.split(' ')[2])).toEqual([
        '600',
        '330',
      ]);
      for (const svg of drawings) {
        expect(svg.getAttribute('aria-labelledby')).toBe(caption.id);
        const words = [...svg.querySelectorAll('text')].map(text).join(' ');
        for (const label of labels) expect(words).toContain(label);
      }
      // The arrowhead lives in one zero-size, hidden SVG shared by both drawings.
      expect(figure!.querySelectorAll('svg[aria-hidden="true"] marker')).toHaveLength(1);
    },
  );
});
