import { prefersSmoothScroll } from './prefers-smooth-scroll';

describe('prefersSmoothScroll', () => {
  const viewMatching = (matches: boolean) =>
    ({
      matchMedia: (query: string) => ({
        matches: query === '(prefers-reduced-motion: no-preference)' && matches,
      }),
    }) as unknown as Window;

  it('given a visitor with no motion preference, then scrolling is smooth', () => {
    expect(prefersSmoothScroll(viewMatching(true))).toBe(true);
  });

  it('given a visitor who asked for reduced motion, then scrolling is instant', () => {
    expect(prefersSmoothScroll(viewMatching(false))).toBe(false);
  });

  it('given no window or no matchMedia (server, jsdom), then scrolling is instant', () => {
    expect(prefersSmoothScroll(null)).toBe(false);
    expect(prefersSmoothScroll({} as Window)).toBe(false);
  });
});
