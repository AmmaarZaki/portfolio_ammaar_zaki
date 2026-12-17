import { prefersSmoothScroll } from './prefers-smooth-scroll';

/**
 * Scrolls a section heading into view and focuses it (headings carry tabindex="-1").
 * Smooth only when the visitor has not asked for reduced motion (spec §3.5).
 * Returns false if there is no such heading, so the caller can let the link behave normally.
 */
export function scrollToHeading(doc: Document, id: string): boolean {
  const heading = doc.getElementById(id);
  if (!heading) return false;

  const smooth = prefersSmoothScroll(doc.defaultView);
  heading.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  heading.focus({ preventScroll: true });
  return true;
}
