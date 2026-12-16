/** Contact form labels and messages. Signed off in sections.md (2026-12-15). No placeholders. */
export const CONTACT_FORM = {
  labels: {
    name: 'Name',
    email: 'Email',
    company: 'Company',
    companyHint: '(optional)',
    message: 'Message',
  },
  send: 'Send message',
  sending: 'Sending…',
  errors: {
    name: 'Please enter your name.',
    email: 'Please enter a valid email address.',
    message: 'Please write a message.',
  },
  sent: "Thanks, your message has been sent. I'll reply by email soon.",
  failed: "Sorry, your message couldn't be sent. Please try again, or message me on LinkedIn.",
  rateLimited:
    "You've sent a few messages in a short time. Please try again later, or message me on LinkedIn.",
} as const;

/** Length limits, matching the API's (spec §3.4, Contact API design). */
export const CONTACT_LIMITS = { name: 100, email: 254, company: 100, message: 2000 } as const;
