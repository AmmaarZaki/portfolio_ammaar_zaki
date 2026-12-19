/**
 * Project Page copy. Only the lazy Project Page imports this file, so it stays out of the
 * initial bundle. Signed off in .scratch/portfolio/projects/*.md (2026-12-19).
 * Every claim must match the README, the ADRs, infra/ or the workflows.
 */
import { Project, ProjectPageSlug, getProjectWithPage } from './projects';

/** One section of a Project Page. Paragraphs are plain text; a run between backticks is code. */
export interface ProjectPageSection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
  /** The architecture diagram goes above this section's paragraphs. */
  readonly diagram?: true;
}

export interface ProjectPageBody {
  /** Page header, under the title. */
  readonly summary: string;
  /** Link-preview description (meta description, Open Graph, Twitter). */
  readonly previewDescription: string;
  readonly chips: readonly string[];
  /** In page order. */
  readonly sections: readonly ProjectPageSection[];
  readonly diagramAlt: string;
}

export type ProjectPage = ProjectPageBody & {
  readonly slug: ProjectPageSlug;
  /** The Project's name. */
  readonly title: string;
  readonly code: Project['code'];
};

const PROJECT_PAGE_BODIES: Record<ProjectPageSlug, ProjectPageBody> = {
  portfolio: {
    summary:
      "The site you're reading: a prerendered Angular 21 front end and a .NET 10 contact API, hosted on Azure and deployed from GitHub.",
    previewDescription:
      'How ammaarzaki.com is built: Angular 21 on Azure Static Web Apps, a .NET 10 API in Docker on Azure Container Apps, email through Azure Communication Services, and GitHub Actions deploys signed in with OIDC.',
    chips: ['.NET 10', 'Angular 21', 'Docker', 'Azure', 'Bicep', 'GitHub Actions'],
    sections: [
      {
        heading: 'Why I built it',
        paragraphs: [
          "I build enterprise web applications in .NET and Angular, and I wanted my portfolio to show that stack, not just describe it. A static site would have been cheaper and simpler. I chose an Angular front end with a small ASP.NET Core API behind it on purpose, so the site itself shows both halves of what I'm hired for, along with how I host and ship them on Azure.",
        ],
      },
      {
        heading: 'Frontend',
        paragraphs: [
          'The site is Angular 21, prerendered to static HTML at build time, so each page arrives ready to read and works before any JavaScript runs. Hydration then takes over, replaying any clicks made while it was loading. Every page is lazy-loaded to keep the first download small, and the build fails if the initial bundle goes over budget.',
          'All the copy lives in the app itself: there is no content API and no database. There are no analytics or cookies either. Playwright tests run against the prerendered build, including axe accessibility checks in light and dark themes, and Lighthouse must score 100 for accessibility, best practices and SEO on a throttled phone.',
        ],
      },
      {
        heading: 'Backend',
        paragraphs: [
          'The API is a .NET 10 minimal API with one job: the contact form. It validates each message, rate-limits requests, ignores bots that fill in a hidden honeypot field, and only accepts calls from ammaarzaki.com. It sends each message as an email through Azure Communication Services and stores nothing.',
          'The API signs in to Azure Communication Services with its managed identity, so there is no connection string or key anywhere in the code or its settings. It ships as a small Docker image built on a chiseled .NET base image, with no shell, running as a non-root user.',
        ],
      },
      {
        heading: 'Architecture',
        diagram: true,
        paragraphs: [
          'Visitors reach ammaarzaki.com through Azure DNS. Azure Static Web Apps serves the prerendered pages. When someone sends a message, the contact form posts it across origins to the API on api.ammaarzaki.com, which runs on Azure Container Apps. The API hands the email to Azure Communication Services, which delivers it to my inbox.',
        ],
      },
      {
        heading: 'Hosting & delivery',
        paragraphs: [
          'The front end is on Azure Static Web Apps (Free). The API runs on Azure Container Apps in Southeast Asia and scales to zero when nobody is using it. The domain is registered at Porkbun, with its DNS in Azure DNS, so the records live next to the apps and Azure creates the custom-domain records itself. All the Azure resources are defined in Bicep.',
          "GitHub Actions tests both halves on every pull request, and each pull request gets its own preview site. Every merge to `main` deploys to production. The API workflow builds the Docker image, pushes it to GitHub's container registry and moves the Container App onto it. It signs in to Azure with OIDC: GitHub issues a short-lived token that Azure trusts only for this repository's production environment, so no Azure password is stored anywhere, and the pipeline's identity can change the Container App and nothing else.",
        ],
      },
      {
        heading: 'Trade-offs',
        paragraphs: [
          "Two Azure services instead of one keeps both on free allowances, and keeps the API as plain ASP.NET Core in Docker rather than Azure Functions. The price is two deployments, a cross-origin call from the site to the API, and a cold start of a few seconds on the first message after a quiet spell. Keeping one replica always running would remove the cold start, but at a monthly cost that isn't worth it for a contact form.",
          "Registering the domain at Porkbun rather than in Azure means a second account to look after, because Azure wouldn't sell a domain to a new subscription. In total the site costs about US$5 a month, plus about US$11 a year for the domain.",
        ],
      },
    ],
    diagramAlt:
      "Visitors reach the site through Azure DNS, and Azure Static Web Apps serves the prerendered Angular pages. The contact form posts to a .NET 10 API on Azure Container Apps, which signs in with its managed identity and sends the email through Azure Communication Services. GitHub Actions deploys the site build to Static Web Apps, and pushes the API image to GitHub's container registry before moving the Container App onto it.",
  },
};

export function getProjectPage(slug: ProjectPageSlug): ProjectPage {
  const project = getProjectWithPage(slug);
  return { ...PROJECT_PAGE_BODIES[slug], slug, title: project.name, code: project.code };
}
