/**
 * Hero, About and home-page meta copy. Signed off in "Hero and About copy" (2026-12-15).
 * Public copy: ADR 0003 (confidentiality) applies to every change.
 *
 * Dated edits, made by hand (spec §3.7):
 * - After the move (March 2027): badge → "Based in Kuala Lumpur · Open to new roles".
 * - September 2027: "Five years" → "Six years" in the intro.
 */

export interface ExternalLink {
  readonly label: string;
  readonly url: string;
}

export interface Hero {
  readonly name: string;
  /** Title case in source; shown in capitals by CSS. */
  readonly titleLine: string;
  readonly badge: string;
  readonly intro: string;
  readonly photo: { readonly src: string; readonly alt: string };
  readonly getInTouch: string;
  readonly linkedIn: ExternalLink;
  readonly gitHub: ExternalLink;
}

export const HERO: Hero = {
  name: 'Ammaar Zaki',
  titleLine: 'Software Engineer · .NET · Angular · Azure',
  badge: 'Relocating to Malaysia · Available from March 2027',
  intro:
    'Five years building enterprise web applications in .NET and Angular for UK companies, involved in every stage from planning through to release.',
  photo: { src: '/profile.jpg', alt: 'Headshot of Ammaar Zaki' },
  getInTouch: 'Get in touch',
  linkedIn: { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ammaar-zaki/' },
  gitHub: { label: 'GitHub', url: 'https://github.com/AmmaarZaki' },
};
