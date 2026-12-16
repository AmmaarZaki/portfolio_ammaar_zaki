import { CanMatchFn, ResolveFn, Routes } from '@angular/router';
import {
  CASE_STUDY_LABELS,
  CaseStudySlug,
  getCaseStudySummary,
  isCaseStudySlug,
} from './content/case-studies';
import { HomePage } from './home/home-page';
import { NOT_FOUND } from './content/not-found';
import { NotFoundPage } from './not-found/not-found-page';

/**
 * Route data read by the shell: `dock: false` leaves the Dock out (spec §3.1);
 * `backToHome` swaps the top bar's name for "← Back to home" (spec §3.4).
 */
export interface ShellRouteData {
  readonly dock?: boolean;
  readonly backToHome?: boolean;
}

const notFound = {
  component: NotFoundPage,
  title: NOT_FOUND.title,
  data: { dock: false } satisfies ShellRouteData,
};

/** Unknown slugs don't match, so they fall through to `**` and the 404 page. */
const knownCaseStudy: CanMatchFn = (_route, segments) => isCaseStudySlug(segments[1]?.path);

const caseStudyTitle: ResolveFn<string> = (route) =>
  getCaseStudySummary(route.paramMap.get('slug') as CaseStudySlug).title +
  CASE_STUDY_LABELS.titleSuffix;

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Ammaar Zaki · Software Engineer' },
  {
    path: 'case-studies/:slug',
    canMatch: [knownCaseStudy],
    title: caseStudyTitle,
    data: { backToHome: true } satisfies ShellRouteData,
    loadComponent: () => import('./case-study/case-study-page').then((m) => m.CaseStudyPage),
  },
  { path: '404', ...notFound },
  // Unknown URLs render the 404 page in place, so the URL Static Web Apps served it at is kept.
  { path: '**', ...notFound },
];
