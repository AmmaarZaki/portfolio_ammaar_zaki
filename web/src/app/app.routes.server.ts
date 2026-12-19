import { RenderMode, ServerRoute } from '@angular/ssr';
import { CASE_STUDY_SLUGS } from './content/case-studies';
import { PROJECT_PAGE_SLUGS } from './content/projects';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  {
    path: 'case-studies/:slug',
    renderMode: RenderMode.Prerender,
    // The same list the content and the Next order use (spec §3.1).
    getPrerenderParams: async () => CASE_STUDY_SLUGS.map((slug) => ({ slug })),
  },
  {
    path: 'projects/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => PROJECT_PAGE_SLUGS.map((slug) => ({ slug })),
  },
  { path: '404', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
