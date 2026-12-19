import { CanMatchFn, ResolveFn, Routes } from '@angular/router';
import {
  CASE_STUDY_LABELS,
  CaseStudySlug,
  getCaseStudySummary,
  isCaseStudySlug,
} from './content/case-studies';
import { NOT_FOUND } from './content/not-found';
import {
  PROJECT_LABELS,
  ProjectPageSlug,
  getProjectWithPage,
  isProjectPageSlug,
} from './content/projects';
import { HOME_META } from './content/site';

/**
 * Route data read by the shell: `dock: false` leaves the Dock out (spec §3.1);
 * `backToHome` swaps the top bar's name for "← Back to home" (spec §3.4).
 */
export interface ShellRouteData {
  readonly dock?: boolean;
  readonly backToHome?: boolean;
}

const notFound = {
  loadComponent: () => import('./not-found/not-found-page').then((m) => m.NotFoundPage),
  title: NOT_FOUND.title,
  data: { dock: false } satisfies ShellRouteData,
};

/** Unknown slugs don't match, so they fall through to `**` and the 404 page. */
const knownCaseStudy: CanMatchFn = (_route, segments) => isCaseStudySlug(segments[1]?.path);

const caseStudyTitle: ResolveFn<string> = (route) =>
  getCaseStudySummary(route.paramMap.get('slug') as CaseStudySlug).title +
  CASE_STUDY_LABELS.titleSuffix;

/** Unknown Project Page slugs fall through to the 404 page too. */
const knownProjectPage: CanMatchFn = (_route, segments) => isProjectPageSlug(segments[1]?.path);

const projectPageTitle: ResolveFn<string> = (route) =>
  getProjectWithPage(route.paramMap.get('slug') as ProjectPageSlug).name +
  PROJECT_LABELS.titleSuffix;

// Every page is lazy, to keep the initial bundle under budget; the prerendered HTML
// modulepreloads the current page's chunk, so there is no extra round trip.
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home-page').then((m) => m.HomePage),
    title: HOME_META.title,
  },
  {
    path: 'case-studies/:slug',
    canMatch: [knownCaseStudy],
    title: caseStudyTitle,
    data: { backToHome: true } satisfies ShellRouteData,
    loadComponent: () => import('./case-study/case-study-page').then((m) => m.CaseStudyPage),
  },
  {
    path: 'projects/:slug',
    canMatch: [knownProjectPage],
    title: projectPageTitle,
    data: { backToHome: true } satisfies ShellRouteData,
    loadComponent: () => import('./project-page/project-page').then((m) => m.ProjectPage),
  },
  { path: '404', ...notFound },
  // Unknown URLs render the 404 page in place, so the URL Static Web Apps served it at is kept.
  { path: '**', ...notFound },
];
