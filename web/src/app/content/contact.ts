/**
 * Contact section copy. Signed off in sections.md (2026-12-15).
 * Never the CV's phone number or email (spec §1). The form's labels and messages come with the form.
 */
import { HERO } from './site';

export interface ContactCopy {
  readonly heading: string;
  /** The intro is split around the LinkedIn link. */
  readonly introBefore: string;
  readonly introLink: { readonly label: string; readonly url: string };
  readonly introAfter: string;
  /** One line under the form. */
  readonly privacy: string;
}

export const CONTACT: ContactCopy = {
  heading: 'Contact',
  introBefore: 'Hiring in Malaysia or across APAC? Send me a message below, or find me on ',
  introLink: { label: 'LinkedIn', url: HERO.linkedIn.url },
  introAfter: '.',
  privacy: "Your message is emailed straight to me. This site doesn't store it.",
};
