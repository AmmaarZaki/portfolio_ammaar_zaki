/**
 * Education copy. Signed off in sections.md (2026-12-15). Newest first; no modules.
 */

export interface Qualification {
  readonly title: string;
  /** Institution · year · result. */
  readonly details: string;
}

export const EDUCATION_HEADING = 'Education';

export const QUALIFICATIONS: readonly Qualification[] = [
  {
    title: 'BSc (Hons) Computer Science',
    details: 'Coventry University, UK · 2021 · Upper Second Class (2:1)',
  },
  {
    title: 'Higher National Diploma (HND) in Computing and System Development',
    details: 'MARA Professional College Beranang, Malaysia · 2019 · CGPA 3.97 / 4.00',
  },
];
