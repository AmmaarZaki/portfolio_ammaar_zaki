/**
 * Whether script-driven scrolling should be smooth: only when the visitor has not asked for
 * reduced motion (spec §3.5). False without a window or matchMedia (server, jsdom).
 */
export function prefersSmoothScroll(view: Window | null | undefined): boolean {
  return view?.matchMedia?.('(prefers-reduced-motion: no-preference)').matches ?? false;
}
