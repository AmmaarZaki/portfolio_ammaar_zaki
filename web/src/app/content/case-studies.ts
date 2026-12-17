/**
 * Case Study copy. Signed off in .scratch/portfolio/case-studies/*.md (2026-12-14).
 * Public copy: ADR 0003 (confidentiality) and team-honest wording apply to every word.
 * No Client name or sector, no partner names, types or numbers, no commercial model.
 */

/** Array order is the Next order, wrapping round (spec §3.1). Prerender reads this list too. */
export const CASE_STUDY_SLUGS = ['course-builder', 'approval-portal', 'safety'] as const;

export type CaseStudySlug = (typeof CASE_STUDY_SLUGS)[number];

/**
 * What the home-page card, the page title and the Next link need. Loaded with the home page,
 * so it stays small; the page copy (CaseStudyBody) is in case-study-bodies.ts, which only the
 * lazy Case Study page imports, to keep it out of the initial bundle.
 */
export interface CaseStudySummary {
  readonly slug: CaseStudySlug;
  readonly title: string;
  /** Card and page header. */
  readonly summary: string;
  /** Three or four, shown on the home-page card. */
  readonly cardChips: readonly string[];
}

/** Paragraphs are plain text; a run between backticks is shown as inline code. */
export interface CaseStudySections {
  readonly problem?: readonly string[];
  readonly whatIDid?: readonly string[];
  /** The diagram goes above these paragraphs. */
  readonly architecture?: readonly string[];
  readonly whatWasHard?: readonly string[];
  readonly outcome?: readonly string[];
}

/** The fact strip: employer, role and dates come from the Role that links this Case Study. */
export interface CaseStudyFacts {
  readonly employer: string;
  readonly role: string;
  readonly dates: string;
  readonly team: string;
}

/** The page copy; `facts` holds only the team, the rest is read from experience.ts. */
export interface CaseStudyBody {
  /** Link-preview description (meta description, Open Graph, Twitter). */
  readonly previewDescription: string;
  readonly facts: Pick<CaseStudyFacts, 'team'>;
  readonly chips: readonly string[];
  readonly sections: CaseStudySections;
  readonly diagramAlt: string;
}

export type CaseStudy = CaseStudySummary &
  Omit<CaseStudyBody, 'facts'> & { readonly facts: CaseStudyFacts };

export const CASE_STUDY_LABELS = {
  card: 'Case Study',
  read: 'Read case study →',
  backToHome: '← Back to home',
  back: (title: string) => `← Back: ${title}`,
  next: (title: string) => `Next: ${title} →`,
  titleSuffix: ' · Ammaar Zaki',
  /** The pager under a Case Study (Back and Next). */
  pager: 'Case Studies',
} as const;

const CASE_STUDY_SUMMARIES: Record<CaseStudySlug, CaseStudySummary> = {
  'course-builder': {
    slug: 'course-builder',
    title: 'Course Builder: Customisable Virtual Lab Training Platform',
    summary:
      'A builder that lets training providers create their own customisable virtual lab courses, from labs and lab guides to quizzes, and publish them.',
    cardChips: ['.NET 10', 'Angular 21', 'EF Core', 'MySQL'],
  },
  'approval-portal': {
    slug: 'approval-portal',
    title: 'Enterprise work approval portal',
    summary:
      'A role-based portal that replaced paper and scattered records, cutting approval times from weeks to days.',
    cardChips: ['.NET 9', 'Angular 16', 'MongoDB', 'Azure Functions'],
  },
  safety: {
    slug: 'safety',
    title: 'SAFETY platform: where I learned to structure a codebase',
    summary:
      'A small internal GDPR data system, where I learned to structure a .NET backend and saw a project through from start to finish.',
    cardChips: ['.NET 6', 'Angular 12', 'SQL Server'],
  },
};

export function isCaseStudySlug(value: string | undefined): value is CaseStudySlug {
  return (CASE_STUDY_SLUGS as readonly (string | undefined)[]).includes(value);
}

export function getCaseStudySummary(slug: CaseStudySlug): CaseStudySummary {
  return CASE_STUDY_SUMMARIES[slug];
}

/** The Case Study after this one, wrapping round to the first. */
export function nextCaseStudy(slug: CaseStudySlug): CaseStudySummary {
  const i = CASE_STUDY_SLUGS.indexOf(slug);
  return CASE_STUDY_SUMMARIES[CASE_STUDY_SLUGS[(i + 1) % CASE_STUDY_SLUGS.length]];
}
