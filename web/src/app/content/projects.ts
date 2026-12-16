/**
 * Projects copy. Signed off in sections.md (2026-12-15). Five chips per card at most.
 */
import { ExternalLink } from './site';

export interface Project {
  readonly name: string;
  readonly blurb: string;
  readonly chips: readonly string[];
  readonly code: ExternalLink;
  /** Free-tier demos sleep, so they carry a wake-up note. */
  readonly demo?: ExternalLink & { readonly note: string };
}

export const PROJECTS_HEADING = 'Projects';
export const PROJECTS_INTRO = 'Things I build outside work to try other stacks.';

const VIEW_CODE = 'View code';
const LIVE_DEMO = 'Live demo ↗';
const WAKE_NOTE = 'Demo may take ~1 min to wake';

function repo(name: string): ExternalLink {
  return { label: VIEW_CODE, url: `https://github.com/AmmaarZaki/${name}` };
}

export const PROJECTS: readonly Project[] = [
  {
    name: 'Python Chat App',
    blurb:
      'Real-time group chat: messages reach everyone connected instantly, and each visitor picks a display name.',
    chips: ['Python', 'Flask', 'Socket.IO'],
    code: repo('python-chat-app'),
    demo: { label: LIVE_DEMO, url: 'https://python-chat-app-dlqp.onrender.com', note: WAKE_NOTE },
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
  },
  {
    name: 'MERN Authentication',
    blurb:
      'Sign-up with email verification, login, password reset and account deletion, each with its own transactional email, behind reCAPTCHA.',
    chips: ['React', 'Node', 'Express', 'MongoDB', 'Tailwind'],
    code: repo('mern-web-auth'),
  },
  {
    name: 'MERN Product Catalogue',
    blurb: 'Create, update and delete products, all listed on a single home page.',
    chips: ['React', 'Node', 'Express', 'MongoDB', 'Chakra UI'],
    code: repo('mern-prod-web'),
  },
];
