/**
 * Projects copy. Signed off in sections.md (2026-12-15). Five chips per card at most.
 * Cards with a Project Page: signed off in .scratch/portfolio/projects/*.md (2026-12-19 and 2026-12-21).
 * WhoOrderWhat, and dropping the section's intro line: signed off 2026-12-27.
 */
import { ExternalLink } from './site';

/** Projects that have a Project Page, in card order: the pager follows it. Prerender reads it too. */
export const PROJECT_PAGE_SLUGS = [
  'portfolio',
  'whoorderwhatdemo',
  'chat-app',
  'image-classifier',
  'mern-auth',
  'mern-product-catalogue',
] as const;

export type ProjectPageSlug = (typeof PROJECT_PAGE_SLUGS)[number];

export interface Project {
  readonly name: string;
  readonly blurb: string;
  readonly chips: readonly string[];
  /** The repo. Its label is the GitHub button's accessible name. */
  readonly code: ExternalLink;
  /** Free-tier demos sleep, so they carry a wake-up note. */
  readonly demo?: ExternalLink & { readonly note: string };
  /** Set when the Project has a Project Page: the whole card then opens it. */
  readonly page?: ProjectPageSlug;
}

export const PROJECTS_HEADING = 'Projects';

export const PROJECT_LABELS = {
  readMore: 'Read more →',
  titleSuffix: ' · Ammaar Zaki',
} as const;

const VIEW_CODE = 'View code on GitHub';
const LIVE_DEMO = 'Live demo ↗';
const WAKE_NOTE = 'Demo may take ~1 min to wake';

function repo(name: string): ExternalLink {
  return { label: VIEW_CODE, url: `https://github.com/AmmaarZaki/${name}` };
}

export const PROJECTS: readonly Project[] = [
  {
    name: 'Ammaar Zaki Portfolio',
    blurb:
      'This site: a prerendered Angular front end and a .NET contact API, hosted on Azure free tiers and deployed from GitHub, signed in with OIDC.',
    chips: ['.NET 10', 'Angular 21', 'Azure', 'Docker', 'Bicep'],
    code: repo('portfolio_ammaar_zaki'),
    page: 'portfolio',
  },
  {
    name: 'WhoOrderWhat',
    blurb:
      "Turns a customer's direct message into an order. Paste the message, and AI picks out the customer, items, dates and notes for you to check, save and invoice.",
    chips: ['.NET 10', 'Angular 21', 'PostgreSQL', 'Qwen3', 'Azure'],
    code: repo('WhoOrderWhatDemo'),
    demo: { label: LIVE_DEMO, url: 'https://whoorderwhatdemo.ammaarzaki.com', note: WAKE_NOTE },
    page: 'whoorderwhatdemo',
  },
  {
    name: 'Python Chat App',
    blurb:
      'Real-time group chat: messages reach everyone connected instantly, and each visitor gets a name they can change.',
    chips: ['Python', 'Flask', 'Socket.IO'],
    code: repo('python-chat-app'),
    demo: { label: LIVE_DEMO, url: 'https://python-chat-app-dlqp.onrender.com', note: WAKE_NOTE },
    page: 'chat-app',
  },
  {
    name: 'CNN Image Classifier',
    blurb:
      "Upload a photo and a convolutional neural network trained on CIFAR-10 names what's in it: aeroplane, cat, ship and seven more classes.",
    chips: ['Python', 'PyTorch', 'Streamlit'],
    code: repo('cnn-image-classification'),
    demo: {
      label: LIVE_DEMO,
      url: 'https://cnn-image-classification-xgnk.onrender.com/',
      note: WAKE_NOTE,
    },
    page: 'image-classifier',
  },
  {
    name: 'MERN Authentication',
    blurb:
      'Sign-up with email verification, login, password reset and account deletion, each with its own transactional email, behind reCAPTCHA.',
    chips: ['React', 'Node', 'Express', 'MongoDB', 'Tailwind'],
    code: repo('mern-web-auth'),
    demo: { label: LIVE_DEMO, url: 'https://mern-web-auth.onrender.com', note: WAKE_NOTE },
    page: 'mern-auth',
  },
  {
    name: 'MERN Product Catalogue',
    blurb: 'Create, update and delete products, all listed on a single home page.',
    chips: ['React', 'Node', 'Express', 'MongoDB', 'Chakra UI'],
    code: repo('mern-prod-web'),
    demo: { label: LIVE_DEMO, url: 'https://mern-prod-web.onrender.com/', note: WAKE_NOTE },
    page: 'mern-product-catalogue',
  },
];

export function isProjectPageSlug(value: string | undefined): value is ProjectPageSlug {
  return (PROJECT_PAGE_SLUGS as readonly (string | undefined)[]).includes(value);
}

/** The Project that owns a Project Page. */
export function getProjectWithPage(slug: ProjectPageSlug): Project & { page: ProjectPageSlug } {
  return PROJECTS.find((p): p is Project & { page: ProjectPageSlug } => p.page === slug)!;
}
