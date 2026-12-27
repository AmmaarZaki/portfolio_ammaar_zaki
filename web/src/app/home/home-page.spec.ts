import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home-page';

describe('HomePage', () => {
  async function render() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  function section(page: HTMLElement, id: string) {
    return page.querySelector<HTMLElement>(`#${id}`)!.closest('section')!;
  }

  it('given the home page, then the sections appear in order with focusable headings', async () => {
    const page = await render();

    const headings = [...page.querySelectorAll('h2')];
    expect(headings.map((h) => [h.id, h.textContent?.trim()])).toEqual([
      ['about', 'About'],
      ['experience', 'Experience'],
      ['projects', 'Projects'],
      ['skills', 'Skills'],
      ['education', 'Education'],
      ['contact', 'Contact'],
    ]);
    for (const h of headings) expect(h.getAttribute('tabindex')).toBe('-1');
    expect(page.querySelector('footer')).toBeNull();
  });

  it('given Experience, then each Role is listed under its Employer, newest first', async () => {
    const page = await render();

    const employers = [...section(page, 'experience').querySelectorAll('.employer')].map((e) => ({
      name: e.querySelector('h3')?.textContent?.trim(),
      roles: [...e.querySelectorAll('app-role-entry .title')].map((t) => t.textContent?.trim()),
    }));
    expect(employers).toEqual([
      { name: 'GoDeploy Ltd', roles: ['Software Engineer'] },
      {
        name: 'George Willcox Granite Ltd',
        roles: ['Full Stack Software Developer', 'Junior Software Developer'],
      },
    ]);
    const text = section(page, 'experience').textContent;
    expect(text).toContain('Nov 2025 – present');
    expect(text).toContain(
      'Helped deliver a .NET 9 enterprise work approval portal that cut approval times from weeks to days.',
    );
  });

  it('given Experience, then each Role with a Case Study shows a card whose one link is named by its title', async () => {
    const page = await render();

    const cards = [...section(page, 'experience').querySelectorAll<HTMLAnchorElement>('a')];
    const described = (a: HTMLAnchorElement, attr: string) =>
      a
        .getAttribute(attr)!
        .split(' ')
        .map((id) => page.querySelector(`#${id}`)?.textContent?.replace(/\s+/g, ' ').trim())
        .join(' ');
    expect(
      cards.map((a) => ({
        href: a.getAttribute('href'),
        name: described(a, 'aria-labelledby'),
        description: described(a, 'aria-describedby'),
      })),
    ).toEqual([
      {
        href: '/case-studies/course-builder',
        name: 'Course Builder: Customisable Virtual Lab Training Platform',
        description:
          'A builder that lets training providers create their own customisable virtual lab courses, from labs and lab guides to quizzes, and publish them. .NET 10 · Angular 21 · EF Core · MySQL · Read case study →',
      },
      {
        href: '/case-studies/approval-portal',
        name: 'Enterprise work approval portal',
        description:
          'A role-based portal that replaced paper and scattered records, cutting approval times from weeks to days. .NET 9 · Angular 16 · MongoDB · Azure Functions · Read case study →',
      },
      {
        href: '/case-studies/safety',
        name: 'SAFETY platform: where I learned to structure a codebase',
        description:
          'A small internal GDPR data system, where I learned to structure a .NET backend and saw a project through from start to finish. .NET 6 · Angular 12 · SQL Server · Read case study →',
      },
    ]);
    for (const link of cards) {
      // The link holds only the title (WCAG 2.5.3); a stretched overlay makes the whole card clickable.
      expect(link.textContent?.trim()).toBe(described(link, 'aria-labelledby'));
      expect(link.closest('app-case-study-card')?.textContent).toContain('Case Study');
    }
  });

  it('given Projects, then each card opens its Project Page and links its repo, and every Project but the portfolio has a Live Demo', async () => {
    const page = await render();

    const projects = section(page, 'projects');
    const hrefs = [...projects.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/projects/portfolio',
      'https://github.com/AmmaarZaki/portfolio_ammaar_zaki',
      '/projects/whoorderwhatdemo',
      'https://github.com/AmmaarZaki/WhoOrderWhatDemo',
      'https://whoorderwhatdemo.ammaarzaki.com',
      '/projects/chat-app',
      'https://github.com/AmmaarZaki/python-chat-app',
      'https://python-chat-app-dlqp.onrender.com',
      '/projects/image-classifier',
      'https://github.com/AmmaarZaki/cnn-image-classification',
      'https://cnn-image-classification-xgnk.onrender.com/',
      '/projects/mern-auth',
      'https://github.com/AmmaarZaki/mern-web-auth',
      'https://mern-web-auth.onrender.com',
      '/projects/mern-product-catalogue',
      'https://github.com/AmmaarZaki/mern-prod-web',
      'https://mern-prod-web.onrender.com/',
    ]);
    expect(projects.querySelectorAll('.wake')).toHaveLength(5);
    // Every repo link is the GitHub-logo button, named for screen readers.
    const repoLinks = [...projects.querySelectorAll('app-github-link a')];
    expect(repoLinks).toHaveLength(6);
    for (const link of repoLinks) {
      expect(link.getAttribute('aria-label')).toBe('View code on GitHub');
      expect(link.getAttribute('target')).toBe('_blank');
    }
  });

  it('given the portfolio Project, then it comes first and its card opens its Project Page', async () => {
    const page = await render();

    const first = section(page, 'projects').querySelector('app-project-card')!;
    const link = first.querySelector<HTMLAnchorElement>('a.card-title')!;
    const described = (a: HTMLAnchorElement, attr: string) =>
      page.querySelector(`#${a.getAttribute(attr)}`)?.textContent?.trim();
    expect(link.getAttribute('href')).toBe('/projects/portfolio');
    // The link holds only the name (WCAG 2.5.3); a stretched overlay makes the whole card clickable.
    expect(link.textContent?.trim()).toBe('Ammaar Zaki Portfolio');
    expect(described(link, 'aria-labelledby')).toBe('Ammaar Zaki Portfolio');
    expect(described(link, 'aria-describedby')).toContain('This site:');
    expect(first.textContent).toContain('Read more →');
    // Every card has a Project Page.
    expect(section(page, 'projects').querySelectorAll('a.card-title')).toHaveLength(6);
    expect(section(page, 'projects').querySelectorAll('.read-more')).toHaveLength(6);
  });

  it('given Skills, then there are three groups', async () => {
    const page = await render();

    const groups = [...section(page, 'skills').querySelectorAll('h3')].map((h) =>
      h.textContent?.trim(),
    );
    expect(groups).toEqual(['Languages & frameworks', 'Cloud & data', 'Practices & tools']);
  });

  it('given Education and Contact, then they show the signed-off copy and no contact details', async () => {
    const page = await render();

    expect(section(page, 'education').textContent).toContain(
      'MARA Professional College Beranang, Malaysia · 2019 · CGPA 3.97 / 4.00',
    );
    const contact = section(page, 'contact');
    expect(contact.textContent?.replace(/\s+/g, ' ')).toContain(
      'Hiring in Malaysia or across APAC? Send me a message below, or find me on LinkedIn.',
    );
    expect(contact.querySelector('a')?.getAttribute('href')).toBe(
      'https://www.linkedin.com/in/ammaar-zaki/',
    );
    expect(contact.textContent).toContain(
      "Your message is emailed straight to me. This site doesn't store it.",
    );
    expect(page.textContent).not.toMatch(/@|mailto:|tel:/);
  });

  describe('when "Get in touch" is clicked', () => {
    function stubReducedMotion(reduce: boolean) {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === '(prefers-reduced-motion: no-preference)' ? !reduce : false,
      }));
    }

    async function clickGetInTouch() {
      const page = await render();
      document.body.appendChild(page);
      const scrollIntoView = vi.fn();
      // jsdom has no layout, so no scrollIntoView.
      HTMLElement.prototype.scrollIntoView = scrollIntoView;

      const link = [...page.querySelectorAll('a')].find((a) =>
        a.textContent?.includes('Get in touch'),
      )!;
      const notCancelled = link.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true }),
      );
      const focused = document.activeElement;
      page.remove();
      return { scrollIntoView, notCancelled, focused };
    }

    afterEach(() => vi.unstubAllGlobals());

    it('then focus moves to the Contact heading, scrolling smoothly', async () => {
      stubReducedMotion(false);

      const { scrollIntoView, notCancelled, focused } = await clickGetInTouch();

      expect(focused?.id).toBe('contact');
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
      expect(notCancelled).toBe(false);
    });

    it('given reduced motion, then it jumps without smooth scrolling', async () => {
      stubReducedMotion(true);

      const { scrollIntoView } = await clickGetInTouch();

      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto' });
    });
  });
});
