/** Dock copy (spec §3.4 "Dock"). Section ids match the home page's `<h2>` ids. */

export type SectionId = 'about' | 'experience' | 'projects' | 'skills' | 'education' | 'contact';

export interface DockSection {
  readonly id: SectionId;
  readonly label: string;
}

export const DOCK = {
  navLabel: 'Sections',
  /** Capsule label on Case Study pages, where no section is current. */
  caseStudyLabel: 'Case Study',
  /** Capsule label on Project Pages. */
  projectLabel: 'Project',
  /** Read after the capsule's visible label by screen readers. */
  openHint: ': show all sections',
  sections: [
    { id: 'about', label: 'About' },
    { id: 'experience', label: 'Experience' },
    { id: 'projects', label: 'Projects' },
    { id: 'skills', label: 'Skills' },
    { id: 'education', label: 'Education' },
    { id: 'contact', label: 'Contact' },
  ] as readonly DockSection[],
};
