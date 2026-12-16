import { RenderMode } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';

describe('Server routes', () => {
  it('given the Case Study route, then every slug is prerendered, in Next order', async () => {
    const route = serverRoutes.find((r) => r.path === 'case-studies/:slug');

    expect(route?.renderMode).toBe(RenderMode.Prerender);
    const params =
      route && 'getPrerenderParams' in route ? await route.getPrerenderParams() : undefined;
    expect(params).toEqual([
      { slug: 'course-builder' },
      { slug: 'approval-portal' },
      { slug: 'safety' },
    ]);
  });
});
