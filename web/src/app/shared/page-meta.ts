import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';

/** Canonical links and `og:url` always use the apex, so PR previews point there too (spec §3.6). */
export const SITE_ORIGIN = 'https://ammaarzaki.com';
export const PREVIEW_IMAGE = `${SITE_ORIGIN}/og-image.png`;

export interface PageMetaInfo {
  /** Path on the site, starting with "/". */
  readonly path: string;
  /** The page's `<title>` (the router sets the tab title; this goes in the preview card). */
  readonly title: string;
  readonly description: string;
}

const NAMED = [
  'description',
  'twitter:card',
  'twitter:title',
  'twitter:description',
  'twitter:image',
];
const PROPERTIES = ['og:type', 'og:url', 'og:title', 'og:description', 'og:image'];

/**
 * Description, Open Graph and Twitter card tags and the canonical link for an indexable page.
 * Pages call `set` while they render, so prerender writes the tags into the HTML, and `clear`
 * when they are destroyed. The 404 page calls neither (spec §3.6).
 */
@Injectable({ providedIn: 'root' })
export class PageMeta {
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  set({ path, title, description }: PageMetaInfo): void {
    const url = SITE_ORIGIN + path;
    const named: Record<string, string> = {
      description,
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': PREVIEW_IMAGE,
    };
    const properties: Record<string, string> = {
      'og:type': 'website',
      'og:url': url,
      'og:title': title,
      'og:description': description,
      'og:image': PREVIEW_IMAGE,
    };
    for (const name of NAMED) this.meta.updateTag({ name, content: named[name] });
    for (const property of PROPERTIES) {
      this.meta.updateTag({ property, content: properties[property] });
    }

    let canonical = this.canonical();
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      // appendChild, not append(): the prerender DOM (Domino) lacks append().
      this.document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', url);
  }

  clear(): void {
    for (const name of NAMED) this.meta.removeTag(`name="${name}"`);
    for (const property of PROPERTIES) this.meta.removeTag(`property="${property}"`);
    this.canonical()?.remove();
  }

  private canonical(): HTMLLinkElement | null {
    return this.document.head.querySelector('link[rel="canonical"]');
  }
}
