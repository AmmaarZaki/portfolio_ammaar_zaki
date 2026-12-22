/**
 * Case Study page copy, the rest of each CaseStudy (see case-studies.ts). Only the lazy
 * Case Study page imports this file, so it stays out of the initial bundle.
 * Signed off in .scratch/portfolio/case-studies/*.md (2026-12-14).
 * Public copy: ADR 0003 (confidentiality) and team-honest wording apply to every word.
 */
import type { PagerLink } from '../shared/pager/pager';
import {
  CASE_STUDY_SLUGS,
  CaseStudy,
  CaseStudyBody,
  CaseStudyFacts,
  CaseStudySections,
  CaseStudySlug,
  getCaseStudySummary,
} from './case-studies';
import { EMPLOYERS } from './experience';

/** Body sections in page order, with their headings. */
export const CASE_STUDY_SECTION_HEADINGS: readonly [keyof CaseStudySections, string][] = [
  ['problem', 'Problem'],
  ['whatIDid', 'What I did'],
  ['architecture', 'Architecture'],
  ['whatWasHard', 'What was hard'],
  ['outcome', 'Outcome'],
];

const CASE_STUDY_BODIES: Record<CaseStudySlug, CaseStudyBody> = {
  'course-builder': {
    previewDescription:
      "Training providers needed a way to build complete hands-on lab courses (virtual machines, step-by-step guides and quizzes) without help from GoDeploy's lab specialists.",
    facts: {
      team: 'Team of 6: lead, 2 senior engineers, 2 engineers, UI/UX designer',
    },
    chips: ['.NET 10', 'EF Core', 'Angular 21', 'MySQL'],
    sections: {
      problem: [
        "GoDeploy provides hands-on virtual labs for training. Building a course used to depend on GoDeploy's lab specialists, who created the courses and labs for each customer. Training providers needed a way to build complete hands-on lab courses (virtual machines, step-by-step guides and quizzes) themselves, and to publish them when they were ready.",
      ],
      whatIDid: [
        'I was involved from planning through development and bug fixing. Much of the planning happened in Jira tickets with the team, and I designed the database tables for the course hierarchy, making sure the relationships between them were right. I built backend features end to end in .NET 10, from controller through service to repository, such as the `PublishCourse` endpoint, and covered them with unit tests. On the frontend, I built Angular 21 screens and connected them to the API.',
        'I tested the whole flow locally, from the UI down to the database, and again in QA: I spun up real virtual labs to check they ran, and answered their quizzes as a learner would. When lab specialists found bugs while trying the Course Builder in QA, I reproduced them locally and fixed them.',
      ],
      architecture: [
        'A course is built as a hierarchy. A course has labs. Each lab defines its virtual machine (VM type, CPU, RAM and storage), has one or more quizzes, and has lab guides, only one of which is active at a time. Each lab guide is made up of pages.',
      ],
      whatWasHard: [
        'Planning so many moving parts. Courses, labs, lab guides, pages and quizzes all depend on each other, and the hierarchy had to work alongside role-based permissions: a business unit admin and a content admin see different things, and content admins can grant or remove access to individual labs and quizzes.',
        "Testing labs locally was hard too. Labs run on real virtual machines, which don't exist on a developer's laptop, so we used RabbitMQ to pass lab requests to a local copy of a VM. That way a lab could be spun up and tested end to end.",
      ],
      outcome: [
        "The Course Builder became the centrepiece of GoDeploy's pitch to training providers and is now in a pilot with early partners.",
      ],
    },
    diagramAlt:
      "A course contains labs. Each lab sets its virtual machine's type, CPU, RAM and storage, has one or more quizzes, and has lab guides, one active at a time, each made up of pages.",
  },
  'approval-portal': {
    previewDescription:
      'Approving a piece of work meant weeks of back-and-forth between several organisations, with records kept on paper or scattered across emails and spreadsheets.',
    facts: {
      team: 'Team of 3: lead, senior engineer, me',
    },
    chips: [
      'Angular 16',
      'Bootstrap',
      'Kendo UI',
      '.NET 9',
      'SQL Server',
      'SSMS',
      'MongoDB',
      'APIM',
      'Azure Service Bus',
      'Azure Functions',
    ],
    sections: {
      problem: [
        'Approving a piece of work meant weeks of back-and-forth between the client and several partner organisations, with key records kept on paper or scattered across emails and spreadsheets.',
      ],
      whatIDid: [
        'I was involved from planning through development and bug fixing. On the frontend, I built Angular pages with Bootstrap and Kendo UI that raised client satisfaction. On the backend, I built the MongoDB microservice that the main API reaches through Azure API Management, and the Azure Functions that email stakeholders when a document is edited or approved, triggered by messages on Azure Service Bus. I also helped bring TDD and BDD practices into the team, which reduced defects.',
      ],
      architecture: [
        'The portal is an Angular 16 frontend over a .NET 9 API. The API keeps its relational data in SQL Server, and reaches a separate MongoDB microservice through Azure API Management. When a document is edited or approved, the API puts a message on Azure Service Bus, and an Azure Function picks it up and emails the stakeholders, so the API never waits on email.',
      ],
      whatWasHard: [
        'Some of the records went back many years, and each organisation had kept them its own way, so there was no single format to design a schema around. Rather than force them into SQL Server, we kept that data in a MongoDB microservice behind Azure API Management, and the main .NET 9 API kept its relational data in SQL Server.',
      ],
      outcome: [
        'The portal brought those records into a single source of truth with role-based access: some stakeholders can only view documents, others can edit them, and a separate approving organisation signs them off. Approval times dropped from weeks to days.',
      ],
    },
    diagramAlt:
      'The Angular 16 frontend calls a .NET 9 API. The API stores relational data in SQL Server and reaches a MongoDB microservice through Azure API Management. When a document is edited or approved, the API sends a message to Azure Service Bus, and Azure Functions email the stakeholders.',
  },
  safety: {
    previewDescription:
      'Staff struggled to find company information that was spread across different places and had to be handled in line with GDPR.',
    facts: {
      team: 'Team of 3: lead, senior engineer, me',
    },
    chips: ['.NET 6', 'Angular 12', 'Kendo UI', 'SQL Server'],
    sections: {
      problem: [
        'Company information such as staff records, policies and company documents was spread across different places, so staff struggled to find what they needed. Much of it was personal data, so it also had to be handled in line with GDPR. We set out to bring it together in one internal system.',
      ],
      whatIDid: [
        "SAFETY was my first project as a junior developer. I built the backend in .NET 6 under my lead's supervision, and made small UI changes in the Angular frontend. I worked test-first: for each feature I wrote the unit tests, then built the controller, service and repository until they passed. Each layer sat behind an interface, so with xUnit and Moq I could test a controller or service against a mock of the layer below, without touching the database. I also tuned slow SQL Server queries to cut their execution time. It's where OOP, SOLID and DRY stopped being theory for me.",
      ],
      architecture: [
        'Requests pass through three layers, each depending only on the interface of the one below.',
      ],
      outcome: [
        "Staff reported finding company information faster and more easily. For me, the layered, test-first way of working I learned on SAFETY has shaped every backend I've built since.",
      ],
    },
    diagramAlt:
      "Requests flow from the Angular frontend through controllers, services and repositories to SQL Server. Each layer depends on an interface, not on the layer's concrete class.",
  },
};

/** The pager's links to the Case Studies before and after this one; none past either end. */
export function caseStudyNeighbours(slug: CaseStudySlug): {
  readonly previous?: PagerLink;
  readonly next?: PagerLink;
} {
  const i = CASE_STUDY_SLUGS.indexOf(slug);
  const link = (direction: string, to: CaseStudySlug | undefined): PagerLink | undefined =>
    to && {
      path: `/case-studies/${to}`,
      label: `${direction} case study: ${getCaseStudySummary(to).title}`,
    };
  return {
    previous: link('Previous', CASE_STUDY_SLUGS[i - 1]),
    next: link('Next', CASE_STUDY_SLUGS[i + 1]),
  };
}

export function getCaseStudy(slug: CaseStudySlug): CaseStudy {
  const body = CASE_STUDY_BODIES[slug];
  return { ...getCaseStudySummary(slug), ...body, facts: { ...roleFacts(slug), ...body.facts } };
}

/** Employer, role and dates from the Role in experience.ts that links this Case Study. */
function roleFacts(slug: CaseStudySlug): Omit<CaseStudyFacts, 'team'> {
  for (const employer of EMPLOYERS) {
    const role = employer.roles.find((r) => r.caseStudy === slug);
    if (role) return { employer: employer.name, role: role.title, dates: role.dates };
  }
  throw new Error(`No Role links the Case Study "${slug}"`);
}
