import { DOCUMENT, Location } from '@angular/common';
import { Injectable, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { NavigationEnd, NavigationStart, Router, UrlTree } from '@angular/router';
import {
  CASE_STUDY_LABELS,
  CaseStudySlug,
  getCaseStudySummary,
  isCaseStudySlug,
} from '../content/case-studies';
import { ProjectPageSlug, isProjectPageSlug } from '../content/projects';

/** Where a Back link goes: `historySteps` back in history if set, otherwise to `href`. */
export interface BackLink {
  readonly label: string;
  readonly href: string;
  readonly historySteps?: number;
}

/** Where the visitor is, and the Case Studies or Project Pages they walked through to get here. */
interface Place {
  readonly page: 'home' | 'case-study' | 'project' | 'other';
  /** Case Studies opened in a row, oldest first; the last is the current page. */
  readonly trail: readonly CaseStudySlug[];
  /** Project Pages opened in a row through the pager, oldest first; the last is the current page. */
  readonly projects: readonly ProjectPageSlug[];
  /** The first page in the trail was opened from home. */
  readonly fromHome: boolean;
}

const ELSEWHERE: Place = { page: 'other', trail: [], projects: [], fromHome: false };
const HOME_AT_EXPERIENCE: BackLink = { label: CASE_STUDY_LABELS.backToHome, href: '/#experience' };
const HOME_AT_PROJECTS: BackLink = { label: CASE_STUDY_LABELS.backToHome, href: '/#projects' };

/**
 * Owns the Case Study and Project Page Back links (spec §3.4). It remembers, per history entry (the
 * router's navigation id), the trail of Case Studies or Project Pages since home, so browser Back and Forward
 * restore the right labels. Going back through history lets the router's in-memory scrolling
 * put home back where the visitor left it.
 */
@Injectable({ providedIn: 'root' })
export class BackNavigation {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  private readonly place = signal<Place>(ELSEWHERE);
  private readonly placesByNavigationId = new Map<number, Place>();

  /** Top left: home, where the visitor left it; home at Experience after a direct arrival. */
  readonly top = computed<BackLink>(() => {
    const { page, trail, projects, fromHome } = this.place();
    if (page === 'project') {
      return fromHome
        ? { label: CASE_STUDY_LABELS.backToHome, href: '/', historySteps: projects.length }
        : HOME_AT_PROJECTS;
    }
    return fromHome
      ? { label: CASE_STUDY_LABELS.backToHome, href: '/', historySteps: trail.length }
      : HOME_AT_EXPERIENCE;
  });

  /** Bottom left: one step back, to the previous Case Study or home. */
  readonly bottom = computed<BackLink>(() => {
    const { trail, fromHome } = this.place();
    if (trail.length >= 2) {
      const previous = trail[trail.length - 2];
      return {
        label: CASE_STUDY_LABELS.back(getCaseStudySummary(previous).title),
        href: `/case-studies/${previous}`,
        historySteps: 1,
      };
    }
    return fromHome ? this.top() : HOME_AT_EXPERIENCE;
  });

  constructor() {
    let restoredId: number | undefined;
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        restoredId =
          event.navigationTrigger === 'popstate'
            ? (event.restoredState?.navigationId ?? -1)
            : undefined;
      } else if (event instanceof NavigationEnd) {
        const target = pageAt(this.router.parseUrl(event.urlAfterRedirects));
        const place =
          restoredId === undefined
            ? placeAfterNavigating(this.place(), target)
            : // Back or Forward: the place remembered for that entry, else a fresh arrival.
              (this.placesByNavigationId.get(restoredId) ??
              placeAfterNavigating(ELSEWHERE, target));
        const left = this.place();
        this.placesByNavigationId.set(event.id, place);
        this.place.set(place);
        if (place.page === 'home' && left.fromHome) {
          if (left.page === 'project' && left.projects.length)
            this.focusProjectCard(left.projects[0]);
          else if (left.trail.length) this.focusCard(left.trail[0]);
        }
        this.cameBackFrom = restoredId === undefined ? undefined : pathLeftFor(left, place);
      }
    });
  }

  /** Set when browser history (Back or Forward) moved between two Case Studies or two Project Pages. */
  private cameBackFrom: string | undefined;

  /**
   * The path of the Case Study or Project Page the visitor just left through history, if it was
   * the same kind of page as this one. History restores the scroll to the pager they left from, so
   * the page focuses the pager link back to where they were instead of its off-screen <h1>.
   */
  historyReturnFrom(): string | undefined {
    return this.cameBackFrom;
  }

  /** Returning home focuses the card that was opened (spec §3.4), without moving the scroll. */
  private focusCard(slug: CaseStudySlug): void {
    afterNextRender(
      () =>
        this.document
          .querySelector<HTMLElement>(`app-case-study-card a[href="/case-studies/${slug}"]`)
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }

  /** Returning home from a Project Page focuses its card, without moving the scroll. */
  private focusProjectCard(slug: ProjectPageSlug): void {
    afterNextRender(
      () =>
        this.document
          .querySelector<HTMLElement>(`app-project-card a[href="/projects/${slug}"]`)
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }

  /** Follows a Back link; modified clicks (new tab and so on) are left to the browser. */
  follow(link: BackLink, event: MouseEvent): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (link.historySteps) this.location.historyGo(-link.historySteps);
    else void this.router.navigateByUrl(link.href);
  }
}

type Page =
  | { kind: 'home' }
  | { kind: 'case-study'; slug: CaseStudySlug }
  | { kind: 'project'; slug: ProjectPageSlug }
  | { kind: 'other' };

function pageAt(url: UrlTree): Page {
  const paths = url.root.children['primary']?.segments.map((s) => s.path) ?? [];
  if (paths.length === 0) return { kind: 'home' };
  if (paths.length === 2 && paths[0] === 'case-studies' && isCaseStudySlug(paths[1])) {
    return { kind: 'case-study', slug: paths[1] };
  }
  if (paths.length === 2 && paths[0] === 'projects' && isProjectPageSlug(paths[1])) {
    return { kind: 'project', slug: paths[1] };
  }
  return { kind: 'other' };
}

/** The page left, when history moved between two pages of the same kind that have a pager. */
function pathLeftFor(left: Place, now: Place): string | undefined {
  if (left.page === 'case-study' && now.page === 'case-study') {
    const slug = left.trail.at(-1);
    return slug && `/case-studies/${slug}`;
  }
  if (left.page === 'project' && now.page === 'project') {
    const slug = left.projects.at(-1);
    return slug && `/projects/${slug}`;
  }
  return undefined;
}

/** The place reached by following a link from `from` to `to`. */
function placeAfterNavigating(from: Place, to: Page): Place {
  if (to.kind === 'home') return { ...ELSEWHERE, page: 'home' };
  if (to.kind === 'other') return ELSEWHERE;
  if (to.kind === 'project') {
    if (from.page === 'project') {
      return { ...from, projects: [...from.projects, to.slug] };
    }
    return { ...ELSEWHERE, page: 'project', projects: [to.slug], fromHome: from.page === 'home' };
  }
  if (from.page === 'home')
    return { ...ELSEWHERE, page: 'case-study', trail: [to.slug], fromHome: true };
  if (from.page === 'case-study') {
    return { ...from, trail: [...from.trail, to.slug] };
  }
  return { ...ELSEWHERE, page: 'case-study', trail: [to.slug] };
}
