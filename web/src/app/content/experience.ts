/**
 * Experience copy. Signed off in sections.md (2026-12-15).
 * Public copy: ADR 0003 (confidentiality) and team-honest wording apply to every change.
 * Dates: short months, an en dash and lower-case "present".
 */

import { CaseStudySlug } from './case-studies';

export interface Role {
  readonly title: string;
  readonly dates: string;
  readonly highlights: readonly string[];
  /** The Case Study card shown under this Role. */
  readonly caseStudy?: CaseStudySlug;
}

export interface Employer {
  readonly name: string;
  readonly location: string;
  /** Newest first. */
  readonly roles: readonly Role[];
}

export const EXPERIENCE_HEADING = 'Experience';

export const EMPLOYERS: readonly Employer[] = [
  {
    name: 'GoDeploy Ltd',
    location: 'Milton Keynes, UK',
    roles: [
      {
        title: 'Software Engineer',
        dates: 'Nov 2025 – present',
        caseStudy: 'course-builder',
        highlights: [
          "Building a virtual lab and user training platform in .NET 10 and Angular 21, giving users lab environments on GoDeploy's own virtual machines.",
          'Maintaining and extending the legacy ASP.NET MVC platform alongside it.',
          'Using Docker for local development, Postman for API testing and Jira for sprint planning.',
        ],
      },
    ],
  },
  {
    name: 'George Willcox Granite Ltd',
    location: 'Evesham, UK',
    roles: [
      {
        title: 'Full Stack Software Developer',
        dates: 'May 2023 – Nov 2025',
        caseStudy: 'approval-portal',
        highlights: [
          'Helped deliver a .NET 9 enterprise work approval portal that cut approval times from weeks to days.',
          'Built Angular pages with Bootstrap and Kendo UI that raised client satisfaction.',
          'Built a MongoDB microservice behind Azure API Management, and Azure Functions that email stakeholders when documents change.',
          'Helped bring TDD and BDD practices into the team, which reduced defects.',
        ],
      },
      {
        title: 'Junior Software Developer',
        dates: 'Sep 2021 – May 2023',
        caseStudy: 'safety',
        highlights: [
          'Built the .NET 6 backend of SAFETY, an internal system for company information handled in line with GDPR. Staff reported finding information faster and more easily.',
          'Worked test-first with xUnit and Moq, with each controller, service and repository behind an interface.',
          'Tuned slow SQL Server queries to cut their execution time.',
        ],
      },
    ],
  },
];
