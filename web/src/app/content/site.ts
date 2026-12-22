/**
 * Hero, About and home-page meta copy. Signed off in "Hero and About copy" (2026-12-15).
 * Public copy: ADR 0003 (confidentiality) applies to every change.
 *
 * Dated edits, made by hand (spec §3.7):
 * - After the move (March 2027): badge → "Based in Kuala Lumpur · Open to new roles";
 *   ABOUT.closing → "After several years in the UK, I've moved home to Malaysia and am looking for my
 *   next role in Kuala Lumpur or the Klang Valley, hybrid or remote.";
 *   HOME_META.description: "Relocating to Malaysia, available from March 2027." → "Based in Kuala
 *   Lumpur and open to new roles."
 * - September 2027: "Five years" → "Six years" in the intro; "five years" → "six years" in
 *   HOME_META.description.
 */

/** Home page tab title and link-preview / meta description (spec §3.6). */
export const HOME_META = {
  title: 'Ammaar Zaki · Software Engineer · .NET · Angular · Azure',
  description:
    'Software engineer with five years building enterprise .NET and Angular web applications in the UK. Relocating to Malaysia, available from March 2027.',
} as const;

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
  /** The Public CV: a PDF served from web/public (README: Updating the Public CV). */
  readonly cv: ExternalLink;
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
  cv: { label: 'CV', url: '/Ammaar_Zaki_CV.pdf' },
};

export interface About {
  readonly heading: string;
  readonly paragraphs: readonly string[];
  /** Shown muted, after the paragraphs. */
  readonly closing: string;
}

export const ABOUT: About = {
  heading: 'About',
  paragraphs: [
    "I'm a software engineer who builds enterprise web applications in C#/.NET and Angular. At George Willcox Granite I helped deliver an enterprise work approval portal that cut approval times from weeks to days; at GoDeploy I'm building the Course Builder for a virtual lab training platform.",
    'I work across the stack, from Angular front ends to .NET APIs, microservices and Azure. I care about test-driven development, SOLID design and code that the next engineer can pick up easily.',
  ],
  closing:
    "After several years in the UK, I'm moving home to Malaysia in February 2027 and looking for my next role in Kuala Lumpur or the Klang Valley, hybrid or remote.",
};
