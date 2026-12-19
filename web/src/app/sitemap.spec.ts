import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CASE_STUDY_SLUGS } from './content/case-studies';
import { PROJECT_PAGE_SLUGS } from './content/projects';

/** public/sitemap.xml is hand-written (spec §3.6), so this keeps it in step with the copy. */
describe('Sitemap', () => {
  const sitemap = readFileSync(resolve(process.cwd(), 'public/sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  it('given the sitemap, then it lists the home page and every Case Study and Project Page on the apex, and nothing else', () => {
    expect(urls).toEqual([
      'https://ammaarzaki.com/',
      ...CASE_STUDY_SLUGS.map((slug) => `https://ammaarzaki.com/case-studies/${slug}`),
      ...PROJECT_PAGE_SLUGS.map((slug) => `https://ammaarzaki.com/projects/${slug}`),
    ]);
  });
});
