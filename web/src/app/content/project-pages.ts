/**
 * Project Page copy. Only the lazy Project Page imports this file, so it stays out of the
 * initial bundle. Signed off in .scratch/portfolio/projects/*.md (2026-12-19 and 2026-12-21);
 * WhoOrderWhat on 2026-12-27.
 * Every claim must match its repo: for the portfolio, the README, the ADRs, infra/ or the workflows.
 */
import type { PagerLink } from '../shared/pager/pager';
import { PROJECT_PAGE_SLUGS, ProjectPageSlug, getProjectWithPage } from './projects';

/** One section of a Project Page. Paragraphs are plain text; a run between backticks is code. */
export interface ProjectPageSection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
  /** A list after the paragraphs: each point is a bold lead sentence, then the rest. */
  readonly points?: readonly (readonly [lead: string, text: string])[];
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
  /** Only for a page with a diagram section. */
  readonly diagramAlt?: string;
  /** A second line under the Live Demo button, for what a visitor should know before trying it. */
  readonly demoWarning?: string;
}

export type ProjectPage = ProjectPageBody & {
  readonly slug: ProjectPageSlug;
  /** The Project's name. */
  readonly title: string;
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
  whoorderwhatdemo: {
    summary:
      'An order tool for small businesses that sell through direct messages: AI reads the message, you check the result, and it becomes an order you can track and invoice.',
    previewDescription:
      'How WhoOrderWhat turns direct messages into orders: Angular 21, .NET 10 and PostgreSQL, with Qwen3 reading each message, and how a public AI demo is kept private and affordable.',
    chips: [
      '.NET 10',
      'Angular 21',
      'PostgreSQL',
      'Qwen3',
      'Azure',
      'EF Core',
      'Docker',
      'GitHub Actions',
    ],
    demoWarning:
      "10 AI extractions a day · don't paste real personal data · your data is deleted after 24 idle hours",
    sections: [
      {
        heading: 'Why I built it',
        paragraphs: [
          'Small businesses that take orders through messaging apps keep hitting the same problem: someone has to copy each order by hand into a place where it can be seen and managed. I started WhoOrderWhat to remove that step. I also wanted to learn how to build AI into software, and how to get a model to do one specific job reliably.',
          'This is a public demo version, made so that anyone can try the idea without an account.',
        ],
      },
      {
        heading: 'What it does',
        paragraphs: [
          "You paste a customer's message, or pick an example, and the AI pulls out the customer, products, services, dates and any notes, such as an allergy. Nothing is saved until you've checked it. If the message mentions something that isn't in the catalogue, you match it to an existing entry or add it as a new one. Saved orders can be tracked, edited and downloaded as PDF invoices.",
          'Each visitor gets a private copy of a fictional bakery, with its own customers, catalogue and orders.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          "The front end is Angular with Angular Material, and the back end is a .NET API with a PostgreSQL database through EF Core. The API sends the message to Qwen3, an open-weight language model, along with the names of the bakery's customers, products and services, so it can correct misspellings.",
          'I didn\'t train the model. Its instructions include worked examples, and its reply must fit a fixed JSON format. It copies dates as the customer wrote them, and ordinary code turns "friday" into a real date. Twenty tests run realistic messages through the model, covering typos, missing names and messages that try to give the AI instructions.',
        ],
      },
      {
        heading: 'Architecture',
        diagram: true,
        paragraphs: [
          'The browser talks to one container on Azure Container Apps, which serves both the Angular app and the .NET API. The API stores data in PostgreSQL on Neon, checks for bots with Cloudflare Turnstile, and sends messages to Qwen3 14B through OpenRouter. During development, the same code uses the smaller Qwen3 8B, running on my laptop with Ollama.',
        ],
      },
      {
        heading: 'Keeping a public AI demo safe',
        paragraphs: [],
        points: [
          [
            'Private data.',
            'An anonymous cookie links each visitor to their own copy, and database query filters keep the copies apart. A copy expires after 24 hours without use.',
          ],
          [
            'Limited cost.',
            "AI use is capped each day per visitor, per network and across the whole site. The AI credit is prepaid with no automatic top-up, so there's a hard limit on what abuse can cost.",
          ],
          [
            "Messages aren't kept.",
            "The app doesn't store or log pasted messages, though they do go to a third-party AI provider.",
          ],
        ],
      },
      {
        heading: 'Hosting',
        paragraphs: [
          "The container scales to zero when nobody is using it, so the first visit takes longer while it wakes. The database is on Neon's free tier in Singapore, close to the app in Azure's Southeast Asia region. GitHub Actions tests every change and deploys each merge to `main`, signing in to Azure with OIDC, so no Azure password is stored.",
        ],
      },
      {
        heading: "What I'd do differently",
        paragraphs: [],
        points: [
          [
            'Connect to messaging apps.',
            'You still have to paste each message in. Receiving messages directly would remove the last manual step.',
          ],
          [
            'Understand more dates.',
            'Phrases such as "next week" or "by Monday" are left blank for a person to fill in.',
          ],
          [
            'Run the AI tests automatically.',
            'I run them by hand, because they need a local model or a paid key. A scheduled run against the live model would catch changes sooner.',
          ],
        ],
      },
    ],
    diagramAlt:
      "The visitor's browser talks to one container on Azure Container Apps, which serves the Angular 21 app and the .NET 10 API. The API stores data in PostgreSQL on Neon, sends messages to Qwen3 14B through OpenRouter, and checks for bots with Cloudflare Turnstile. GitHub Actions deploys the container image, signing in to Azure with OIDC.",
  },
  'chat-app': {
    summary:
      "A real-time group chat in Python: everyone connected sees each message the moment it's sent.",
    previewDescription:
      'A real-time group chat built with Python, Flask and Socket.IO: every visitor gets a name and an avatar, and messages, joins and name changes reach everyone at once.',
    chips: ['Python', 'Flask', 'Socket.IO', 'JavaScript', 'Render'],
    sections: [
      {
        heading: 'Why I built it',
        paragraphs: [
          'I built this to learn Python. A chat app seemed like a good first project, because it needs a server, a browser client and messages going both ways between them in real time.',
        ],
      },
      {
        heading: 'What it does',
        paragraphs: [
          "When you open the page, you join one shared chat room and get a random name such as `User_4821`, along with a cartoon avatar. Everyone in the room sees a message when someone joins or leaves. You can change your name, or switch your avatar between the two styles, and everyone sees that too. Messages appear for everyone connected the moment they're sent, with your own on the other side of the screen.",
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'The server is a small Flask app with Flask-SocketIO. Instead of the browser asking the server for new messages, each browser keeps a Socket.IO connection open. When one visitor sends a message, the server broadcasts it to everyone else at once. The server keeps track of who is connected, with their name and avatar, in memory only.',
          "The front end is a single HTML page with plain JavaScript and the Socket.IO client. It adds every message to the page as plain text, never as HTML, so nobody can inject markup or scripts into another visitor's chat. Avatars come from a free avatar service, chosen by name and style.",
        ],
      },
      {
        heading: 'Hosting',
        paragraphs: [
          "The app runs on Render's free tier. Free services go to sleep when nobody is using them, so the first visit can take about a minute while it wakes. Gunicorn serves the app with an eventlet worker, which can keep many Socket.IO connections open at once.",
        ],
      },
      {
        heading: "What I'd do differently",
        paragraphs: [],
        points: [
          [
            'Keep message history.',
            'Nothing is saved, so a new visitor sees an empty room and a restart wipes everything. A small database, or Redis, would keep recent messages.',
          ],
          [
            'Make names unique.',
            "Two people can choose the same name. The page marks a message as yours by comparing names, so both would see each other's messages as their own.",
          ],
          [
            'Allow more than one server.',
            "Connected users live in one process's memory, so the app can't run on more than one instance. A Redis message queue would fix that.",
          ],
        ],
      },
    ],
  },
  'image-classifier': {
    summary:
      'A convolutional neural network I trained on CIFAR-10 with PyTorch. Upload a photo and it guesses which of ten classes it shows.',
    previewDescription:
      'A small convolutional neural network trained from scratch on CIFAR-10 with PyTorch, served as a Streamlit app: upload a photo and see how confident it is in each of ten classes.',
    chips: ['Python', 'PyTorch', 'Streamlit', 'CIFAR-10', 'Render'],
    sections: [
      {
        heading: 'Why I built it',
        paragraphs: [
          'I built this to learn how neural networks work. Rather than call a ready-made model, I wanted to define one myself, train it and then put it in front of people.',
        ],
      },
      {
        heading: 'What it does',
        paragraphs: [
          "You upload a JPG or PNG, and the app shows it back to you with a bar chart of the network's score for each of the ten CIFAR-10 classes: aeroplane, car, bird, cat, deer, dog, frog, horse, ship and truck. Under the chart it names the class with the highest score and how confident it is, as a percentage.",
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          "The network is a small convolutional neural network written in PyTorch: two convolution layers, each followed by pooling, then three fully connected layers. I trained it in a Jupyter notebook on CIFAR-10's 50,000 training images for 50 epochs. On the 10,000 test images it hadn't seen, it gets 66.8% right.",
          "The app is a Streamlit page. It loads the saved weights, shrinks the uploaded photo to 32 × 32 pixels (the size CIFAR-10 images are) and runs it through the network on the CPU. A softmax turns the network's ten outputs into the confidence percentage.",
        ],
      },
      {
        heading: 'Hosting',
        paragraphs: [
          "The app runs on Render's free tier, with the trained weights (about 360 KB) committed to the repo next to it. Free services go to sleep when nobody is using them, so the first visit can take about a minute while it wakes.",
        ],
      },
      {
        heading: "What I'd do differently",
        paragraphs: [],
        points: [
          [
            'Fight overfitting.',
            'By the last epoch the training loss was 0.20, but the network only gets 66.8% of unseen test images right: it learned the training set better than the task. Data augmentation (random flips and crops) and dropout would help.',
          ],
          [
            'Accept any image.',
            "The app doesn't convert uploads to RGB first, so a PNG with a transparent background, or a greyscale photo, fails instead of giving a guess.",
          ],
          [
            'Chart the confidence, not the raw scores.',
            "The bar chart plots the network's raw outputs, which are hard to read. Plotting the softmax percentages would match the confidence line underneath.",
          ],
        ],
      },
    ],
  },
  'mern-auth': {
    summary:
      'A complete sign-up and login system on the MERN stack, with email verification, password reset and account deletion, each backed by a real email.',
    previewDescription:
      'Authentication built on MongoDB, Express, React and Node: email verification, login with a JWT cookie, password reset, account deletion, reCAPTCHA and six transactional emails.',
    chips: ['React', 'Node', 'Express', 'MongoDB', 'Tailwind', 'JWT', 'reCAPTCHA'],
    demoWarning:
      'Sign-up emails your real address · accounts are deleted 13 to 26 minutes after you log in',
    sections: [
      {
        heading: 'Why I built it',
        paragraphs: [
          'I built this to learn the MERN stack: MongoDB, Express and Node for the back end, and React for the front end. Authentication touches every part of it, from the database and password hashing to cookies, protected pages and email, so it was a good way to learn all of them at once.',
        ],
      },
      {
        heading: 'What it does',
        paragraphs: [
          "You sign up with your name, email and a password, with a meter showing how strong your password is, and a reCAPTCHA check. The app emails you a 7-digit code, and you can't reach the home page until you enter it. From there you can log out, or delete your account after confirming your password. If you forget your password, the app emails you a reset link that works for one hour.",
          'Each of these sends a real email: the verification code, a welcome message, the reset link, confirmation that the password changed, and confirmation that the account was deleted.',
          "To keep the demo's database small, a scheduled job runs every 13 minutes and deletes any account whose last login was more than 13 minutes ago, emailing the owner when it does. So try it with an address you can check, and expect your account to disappear within half an hour.",
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          "The back end is an Express API on Node with a MongoDB database through Mongoose. Passwords are hashed with bcrypt before they're saved. Logging in sets a JSON Web Token in an HTTP-only cookie, so scripts on the page can't read it, and protected routes check it on every request. Password-reset links use a random 64-character token that expires after an hour. Before sign-up and forgot-password requests go any further, the server checks the reCAPTCHA token with Google. Emails go out through Mailtrap's sending API, each with its own HTML template. `node-cron` runs the clean-up job.",
          "The front end is React, built with Vite and styled with Tailwind CSS. Zustand holds whether you're logged in and verified, and React Router sends you to the right page: to login if you aren't signed in, to verification if you haven't entered your code yet.",
        ],
      },
      {
        heading: 'Hosting',
        paragraphs: [
          "The whole app is one Render web service on the free tier. Express serves the API and, in production, the built React app from the same address, so the browser never makes a cross-site request. The database is on MongoDB Atlas's free tier. Free services go to sleep when nobody is using them, so the first visit can take about a minute while it wakes.",
        ],
      },
      {
        heading: "What I'd do differently",
        paragraphs: [],
        points: [
          [
            'Delete idle accounts, not recently logged-in ones.',
            'The clean-up job goes by last login, not activity, so someone mid-session can be deleted. It should track the last request instead.',
          ],
        ],
      },
    ],
  },
  'mern-product-catalogue': {
    summary:
      'A product catalogue on the MERN stack where anyone can add, edit and delete products, all shown on one page.',
    previewDescription:
      'A create, read, update and delete app built on MongoDB, Express, React and Node: a REST API for products, with a Chakra UI front end that updates as you add, edit and delete them.',
    chips: ['React', 'Node', 'Express', 'MongoDB', 'Chakra UI', 'Zustand'],
    sections: [
      {
        heading: 'Why I built it',
        paragraphs: [
          'I built this to practise CRUD (create, read, update and delete) on the MERN stack. It came right after my MERN Authentication project, and its job was to get the basics solid: a REST API, a database model, and a React front end that stays in step with both.',
        ],
      },
      {
        heading: 'What it does',
        paragraphs: [
          "The home page shows every product as a card with its name, price and image. You can add a product on the Create page by giving it a name, a price and an image URL. Each card has buttons to edit it in a pop-up or delete it, and a message confirms each change. There's also a light and dark theme.",
          'There are no accounts, so everyone shares the same list: anything you add, edit or delete, every other visitor sees too.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          "The back end is an Express API on Node with four routes: list all products, create one, update one and delete one. Mongoose defines the product's shape (name, price and image URL, with created and updated times) and saves it to MongoDB. The API checks that all three fields are present before creating a product.",
          'The front end is React, built with Vite and styled with Chakra UI. A Zustand store holds the product list and makes the API calls, then updates the list right away, so the page changes without a reload.',
        ],
      },
      {
        heading: 'Hosting',
        paragraphs: [
          "The whole app is one Render web service on the free tier. Express serves the API and, in production, the built React app from the same address. The database is on MongoDB Atlas's free tier. Free services go to sleep when nobody is using them, so the first visit can take about a minute while it wakes.",
        ],
      },
      {
        heading: "What I'd do differently",
        paragraphs: [],
        points: [
          [
            'Add accounts.',
            "Anyone can edit or delete any product. Each product should belong to the person who created it, and that's now something my MERN Authentication project could provide.",
          ],
          [
            'Validate more.',
            "The API only checks that the fields aren't empty. It should reject a negative price or an image link that isn't a URL.",
          ],
          [
            'Upload images.',
            'Products take an image URL, so a broken link shows a broken card. Uploading the image to storage would be more reliable.',
          ],
        ],
      },
    ],
  },
};

/** The pager's links to the Project Pages before and after this one; none past either end. */
export function projectPageNeighbours(slug: ProjectPageSlug): {
  readonly previous?: PagerLink;
  readonly next?: PagerLink;
} {
  const i = PROJECT_PAGE_SLUGS.indexOf(slug);
  const link = (direction: string, to: ProjectPageSlug | undefined): PagerLink | undefined =>
    to && {
      path: `/projects/${to}`,
      label: `${direction} project: ${getProjectWithPage(to).name}`,
    };
  return {
    previous: link('Previous', PROJECT_PAGE_SLUGS[i - 1]),
    next: link('Next', PROJECT_PAGE_SLUGS[i + 1]),
  };
}

export function getProjectPage(slug: ProjectPageSlug): ProjectPage {
  return { ...PROJECT_PAGE_BODIES[slug], slug, title: getProjectWithPage(slug).name };
}
